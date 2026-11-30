import { validMetricName, better, decide, shellExecutable, runScript, summarizeTiming } from './measurement.mjs';
import { Repository, digest, safePath, isAuto, logPath, workPaths } from './repository.mjs';

const maxText = 32_768;
const runStatuses = new Set(['keep', 'discard', 'checks_failed', 'crash']);
const lifecycle = new Set(['active', 'paused', 'finalized']);
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (object(value)) return '{' + Object.keys(value).sort().map((key) =>
    JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
}

function scopePath(file, scopes) {
  return scopes.some((scope) => file === scope || file.startsWith(scope + '/'));
}

function validateScopes(scopes) {
  if (!Array.isArray(scopes) || scopes.length > 128 || scopes.some((scope) =>
    !safePath(scope) || scope.toLowerCase() === '.auto' || isAuto(scope))) {
    throw Error('paths must contain up to 128 literal repo-relative code paths or directory prefixes; .auto is implicit');
  }
  return [...new Set(scopes)].sort();
}

function sessionLog(repo, head) {
  const raw = repo.blob(head, logPath)?.toString('utf8') ?? '';
  const entries = raw.split(/\r?\n/).filter((line) => line.trim()).map((line, index) => {
    try {
      const entry = JSON.parse(line);
      if (object(entry)) return entry;
    } catch { /* refuse to make decisions from damaged history */ }
    throw Error('Invalid JSONL record ' + (index + 1) + ' in committed ' + logPath);
  });
  let config;
  let segment = 0;
  let session;
  let phase;
  let lastAt;
  const runs = [];
  const receipts = new Map();
  for (const entry of entries) {
    if (entry.type === 'config') {
      if (config && runs.length) segment++;
      config = entry;
      if (entry.t3_session) {
        session = entry.t3_session;
        phase = 'active';
        lastAt = entry.t3_at;
      }
    } else if (entry.type === 't3_binding') {
      session = entry.t3_session;
      phase = entry.phase ?? 'active';
      lastAt = entry.timestamp;
    } else if (entry.type === 't3_phase') {
      if (!session || !lifecycle.has(entry.phase)) throw Error('Invalid session lifecycle record');
      phase = entry.phase;
      lastAt = entry.timestamp;
    } else if (typeof entry.run === 'number') {
      if (!config || entry.run !== runs.length + 1 || !runStatuses.has(entry.status) || !Number.isFinite(entry.metric)) {
        throw Error('Invalid run record in ' + logPath);
      }
      runs.push({ ...entry, segment, metricName: config.metricName, metricUnit: config.metricUnit ?? '',
        direction: config.bestDirection ?? 'lower' });
      lastAt = entry.timestamp;
      if (entry.t3_pause) phase = 'paused';
    }
    if (entry.t3_receipt) {
      if (receipts.has(entry.t3_receipt.id)) throw Error('Duplicate autoresearch receipt in ' + logPath);
      receipts.set(entry.t3_receipt.id, entry);
    }
  }
  if (session && (!Array.isArray(session.paths) || !session.ref || !session.base || !session.defaultBranch)) {
    throw Error('Invalid T3 session binding');
  }
  return { raw, config, segment, session, phase, lastAt, runs, receipts };
}

function receiptCommit(repo, head, pattern = '[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}') {
  return repo.text(['log', '-1', '--first-parent', '--format=%H', '--extended-regexp',
    '--grep=^T3-Autoresearch: ' + pattern + '$', head, '--', logPath]);
}

function commitHistory(repo) {
  const head = repo.head();
  const anchor = repo.text(['log', '-1', '--first-parent', '--format=%H', head, '--', logPath]) || null;
  const history = sessionLog(repo, anchor);
  if (history.session) {
    if (history.session.ref !== repo.ref()) throw Error('This session belongs to ' + history.session.ref);
    const receipt = [...history.receipts.keys()].at(-1);
    const marker = repo.text(['show', '-s', '--format=%B', anchor]).split(/\r?\n/).at(-1);
    if (!receipt || marker !== 'T3-Autoresearch: ' + receipt) {
      throw Error(logPath + ' is owned by the server; restore the committed session history');
    }
  } else if (anchor && receiptCommit(repo, anchor)) {
    throw Error('Checkpoint deleted or replaced managed ' + logPath + '; restore the committed session history');
  }
  return { ...history, head, anchor };
}

function comparable(history) {
  const { metricName, metricUnit = '', bestDirection = 'lower' } = history.config ?? {};
  const kept = history.runs.filter((run) => run.status === 'keep');
  const sameMetric = kept.filter((run) => run.metricName === metricName && run.metricUnit === metricUnit && run.direction === bestDirection);
  const current = kept.filter((run) => run.segment === history.segment);
  const best = current.reduce((best, run) => !best || better(run.metric, best.metric, bestDirection) ? run : best, null);
  return { baseline: current[0]?.metric ?? null, firstBaseline: sameMetric[0]?.metric ?? null, best };
}

function median(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function confidence(history, current) {
  const segment = [...history.runs, current].filter((run) => run.segment === current.segment);
  const observed = segment.filter((run) => (run.status === 'keep' || run.status === 'discard') && run.metric > 0);
  if (observed.length < 3) return null;
  const values = observed.map((run) => run.metric);
  let best;
  let previousBest;
  for (const { status, metric } of observed) {
    if (status === 'keep' && (best === undefined || better(metric, best, current.direction))) {
      previousBest = best;
      best = metric;
    }
  }
  const baseline = segment.find((run) => run.status === 'keep')?.metric;
  if (best === undefined || baseline === undefined || best === baseline) return null;
  const center = median(values);
  const mad = median(values.map((value) => Math.abs(value - center)));
  const deltas = values.slice(1).map((value, index) => Math.abs(value - values[index])).filter(Boolean);
  const step = deltas.length ? median(deltas) : 0;
  const floor = mad && step ? Math.min(mad, step) : mad || step;
  return floor ? Math.abs(best - (previousBest ?? baseline)) / floor : null;
}

function segmentCount(history) {
  return history.runs.filter((run) => run.segment === history.segment).length;
}

function limitReached(history, maxIterations, adding = 0) {
  return maxIterations !== undefined && segmentCount(history) + adding >= maxIterations;
}

function append(history, entry, previousLearning) {
  let raw = history.raw;
  if (previousLearning && history.runs.length) {
    const previous = history.runs.at(-1).run;
    raw = raw.split('\n').map((line) => {
      if (!line.trim()) return line;
      const record = JSON.parse(line);
      return record.run === previous ? JSON.stringify({
        ...record, asi: { ...record.asi, learning: previousLearning },
      }) : line;
    }).join('\n');
  }
  if (raw && !raw.endsWith('\n')) raw += '\n';
  return raw + JSON.stringify(entry) + '\n';
}

function textBlob(repo, head, file) {
  const data = repo.blob(head, file);
  if (!data) return null;
  return data.toString('utf8').slice(0, maxText);
}

function configAt(repo, head) {
  const data = repo.blob(head, workPaths.config);
  if (!data) return {};
  if (data.length > maxText) throw Error('.auto/config.json exceeds 32 KiB');
  const config = JSON.parse(data.toString('utf8'));
  if (!object(config) || own(config, 'workingDir')) throw Error('.auto/config.json must be an object without workingDir');
  if (own(config, 'maxIterations') && (!Number.isSafeInteger(config.maxIterations) || config.maxIterations < 1)) {
    throw Error('maxIterations must be a positive integer');
  }
  return config;
}

function scriptInfo(repo, head, checkWorktree = false) {
  const hash = (file) => {
    if (checkWorktree) return repo.script(head, file);
    const data = repo.blob(head, file);
    return data ? digest(data) : null;
  };
  const measure = hash(workPaths.measure);
  const checks = hash(workPaths.checks);
  return { measure, checks, digest: measure ? digest(measure + ':' + (checks ?? '-')) : null };
}

function publicRun(run) {
  const { t3_receipt, ...data } = run;
  return data;
}

function recordedResponse(repo, history, entry, head) {
  if (entry.run) return { ...publicRun(entry), acceptedHead: head, phase: entry.t3_pause ? 'paused' : 'active' };
  if (entry.type !== 't3_phase') return { head, phase: entry.phase ?? 'active',
    ...(entry.type === 't3_binding' ? { adopted: true } : {}) };
  return { phase: entry.phase, head, ...(entry.phase === 'finalized' ? {
    ...comparable(history), base: history.session.base, plan: reviewPlan(repo, history),
    branches: entry.reviewBranches ?? [], prePortRuns: history.session.prePortRuns,
  } : {}) };
}

function status(repo, args) {
  const history = commitHistory(repo);
  const { config, segment, session, phase, runs, head, anchor } = history;
  const transaction = repo.journal();
  const window = Math.min(args.limit ?? 8, 50);
  const selected = args.after_run === undefined ? runs.slice(-window) : runs.slice(args.after_run, args.after_run + window);
  const comparison = comparable(history);
  return {
    repo: repo.root, branch: repo.ref()?.slice('refs/heads/'.length) ?? null, head,
    phase: phase ?? (config ? 'importable' : 'uninitialized'),
    config: config && { name: config.name, metric: config.metricName, unit: config.metricUnit ?? '',
      direction: config.bestDirection ?? 'lower', segment, paths: session?.paths, default_branch: session?.defaultBranch },
    acceptedHead: session ? anchor : null,
    pendingCheckpoint: session && head !== anchor ? head : null,
    pendingOperation: transaction && { id: transaction.id, phase: transaction.phase, checkpoint: transaction.before },
    scripts: scriptInfo(repo, head),
    ...comparison, best: comparison.best ? publicRun(comparison.best) : null,
    totalRuns: runs.length, segmentRuns: segmentCount(history),
    runs: selected.map(publicRun),
    lastRequestId: [...history.receipts.keys()].at(-1),
    ...(args.include_playbook ? { playbook: textBlob(repo, head, workPaths.prompt), ideas: textBlob(repo, head, workPaths.ideas) } : {}),
  };
}

function exactCheckpoint(repo, history, candidate) {
  if (candidate && candidate !== history.head) throw Error('The supplied checkpoint is not the current HEAD');
  if (history.head === history.anchor) return [];
  const parents = repo.text(['show', '-s', '--format=%P', history.head]);
  if (parents !== history.anchor) throw Error('Expected exactly one single-parent checkpoint on the last accepted session commit');
  if (repo.text(['for-each-ref', '--contains', history.head, '--format=%(refname)', 'refs/remotes'])) {
    throw Error('The checkpoint is reachable from a remote-tracking branch; use a private checkpoint');
  }
  const changes = repo.changes(history.anchor, history.head);
  for (const { file } of changes) {
    if (file.toLowerCase() === logPath || (!isAuto(file) && !scopePath(file, history.session.paths))) {
      throw Error('Checkpoint touches a protected or out-of-scope path: ' + file);
    }
  }
  return changes;
}

function request(tool, args) {
  const { repo, request_id, record_interrupted_as_crash, ...payload } = args;
  return { id: request_id, digest: digest(canonical({ tool, payload })) };
}

function commitRecord(repo, history, entry, operation, { base = history.head, additions = [],
  previousLearning, creates, timestamp = Date.now() } = {}) {
  const log = repo.logChange(append(history, { ...entry, t3_receipt: operation }, previousLearning));
  const tree = repo.overlay(base, [...additions, log]);
  const after = repo.commit(tree, base, 'autoresearch: record ' + (entry.status ?? entry.phase ?? 'configuration') +
    '\n\nT3-Autoresearch: ' + operation.id, timestamp);
  const journal = { ...operation, before: history.head, after, ref: repo.ref(), phase: 'prepared', creates };
  repo.writeJournal(journal);
  repo.publish(journal);
  return after;
}

function init(repo, history, args, operation) {
  const { name, metric, unit = '', direction = 'lower', default_branch: defaultBranch } = args;
  const paths = validateScopes(args.paths);
  if (!validMetricName(metric)) throw Error('Use a metric name containing letters, digits, _, . or µ');
  const ref = repo.dedicatedRef();
  if (repo.maybe(['show-ref', '--verify', '--quiet', 'refs/heads/' + defaultBranch]) === null) {
    // A remote-tracking default need not have a local branch.
    const refs = repo.text(['for-each-ref', '--format=%(refname)', 'refs/remotes']).split('\n');
    if (!refs.some((name) => name.split('/').slice(3).join('/') === defaultBranch)) {
      throw Error('default_branch must name an existing local or remote-tracking branch');
    }
  }
  if (history.session && history.head !== history.anchor) throw Error('Resolve the pending checkpoint before initializing another segment');
  if (history.session && (history.session.defaultBranch !== defaultBranch ||
      canonical(history.session.paths) !== canonical(paths))) throw Error('Use a fresh dedicated branch to change session paths or the default branch');
  if (history.phase === 'finalized') throw Error('This session is finalized; use a fresh dedicated branch');
  if (history.session && !args.new_baseline) throw Error('Session already initialized; use status or pass new_baseline to reset the baseline');
  const destination = [{ file: logPath, mode: '100644' }];
  repo.checkCollisions(destination);
  repo.checkCheckoutFilters(destination);
  const timestamp = Date.now();
  const session = history.session ?? { paths, defaultBranch, ref, base: history.head, prePortRuns: history.runs.length };
  if (!history.session && history.config && !args.new_baseline) {
    if (history.config.metricName !== metric || (history.config.metricUnit ?? '') !== unit ||
        (history.config.bestDirection ?? 'lower') !== direction) {
      throw Error('Match the imported metric, unit and direction or pass new_baseline to start a new segment');
    }
    const capped = limitReached(history, configAt(repo, history.head).maxIterations);
    const entry = { type: 't3_binding', t3_session: session, timestamp, phase: capped ? 'paused' : 'active' };
    const after = commitRecord(repo, history, entry, operation, { timestamp });
    return recordedResponse(repo, history, entry, after);
  }
  const entry = { type: 'config', name, metricName: metric, metricUnit: unit, bestDirection: direction,
    t3_session: session, t3_at: timestamp };
  const after = commitRecord(repo, history, entry, operation, { timestamp });
  return recordedResponse(repo, history, entry, after);
}

function absentBenchmark(startedAt, reason) {
  return { name: 'run_experiment', startedAt, endedAt: Date.now(), code: null, metrics: new Map(),
    warnings: [], spans: [], tail: reason };
}

function assertSnapshot(repo, ref, head) {
  if (repo.ref() !== ref || repo.head() !== head) throw Error('The branch or HEAD changed during the experiment');
  repo.safety();
  repo.clean();
}

async function run(repo, history, args, operation, signal, pending) {
  const changes = exactCheckpoint(repo, history, args.checkpoint);
  if (history.phase !== 'active') throw Error('Session is ' + history.phase + '; inspect status before continuing');
  const { metricName, metricUnit = '', bestDirection = 'lower' } = history.config;
  const { best } = comparable(history);
  const { maxIterations } = configAt(repo, history.head);
  if (!pending && limitReached(history, maxIterations)) {
    throw Error('The current segment has reached maxIterations; initialize a new baseline to continue');
  }
  const scripts = scriptInfo(repo, history.head, true);
  if (!scripts.digest) throw Error('Commit .auto/measure.sh in the dedicated branch first');
  if (args.script_digest !== scripts.digest) throw Error('Review the exact committed scripts, then use the digest from experiment_status');
  const ref = repo.ref();
  const startedAt = pending?.startedAt ?? Date.now();
  let benchmark;
  let checks;
  if (pending) {
    if (!args.record_interrupted_as_crash) {
      throw Error('Previous execution is unconfirmed. Confirm all script processes stopped, then replay with record_interrupted_as_crash');
    }
    benchmark = absentBenchmark(startedAt, 'Previous execution interrupted; recorded without running scripts again');
    benchmark.aborted = true;
  } else {
    if (args.record_interrupted_as_crash) throw Error('There is no interrupted run to record');
    const bash = shellExecutable();
    repo.writeJournal({ ...operation, phase: 'running', ref, before: history.head, startedAt });
    const invoke = (name, script, seconds) => runScript({
      bash, cwd: repo.root, script, name, seconds, signal,
      env: { ...repo.env, GIT_TERMINAL_PROMPT: '0', TMPDIR: repo.privateDir, TMP: repo.privateDir, TEMP: repo.privateDir },
    });
    benchmark = await invoke('run_experiment', workPaths.measure, args.timeout_seconds ?? 600);
    assertSnapshot(repo, ref, history.head);
    if (benchmark.code === 0 && !benchmark.timedOut && !benchmark.aborted && scripts.checks && !signal?.aborted) {
      if (repo.script(history.head, workPaths.checks) !== scripts.checks) throw Error('The reviewed checks script changed during measurement');
      checks = await invoke('checks', workPaths.checks, args.checks_timeout_seconds ?? 300);
      assertSnapshot(repo, ref, history.head);
    }
  }
  const benchmarkPassed = benchmark.code === 0 && !benchmark.timedOut && !benchmark.aborted;
  const cancelled = Boolean(benchmark.aborted || checks?.aborted || signal?.aborted);
  const checksPassed = !cancelled && (!checks || (checks.code === 0 && !checks.timedOut));
  const primary = benchmark.metrics.get(metricName);
  const verdict = decide({ benchmarkPassed, checksPassed, primary, best: best?.metric ?? null,
    direction: bestDirection, keepOnTie: args.keep_on_tie });
  const timestamp = Math.max(Date.now(), startedAt, benchmark.endedAt, checks?.endedAt ?? 0);
  const timing = summarizeTiming(benchmark, checks, Math.min(startedAt, history.lastAt || startedAt), timestamp);
  const output = { benchmark: benchmark.tail, ...(checks ? { checks: checks.tail } : {}) };
  if (verdict === 'incompatible_output') {
    const rejected = { status: verdict, error: 'Benchmark must emit METRIC ' + metricName + '=<number>',
      checkpoint: history.head, timing, foundMetrics: [...benchmark.metrics.keys()] };
    repo.recordRejection(ref, operation, rejected);
    repo.clearJournal();
    return { ...rejected, output };
  }
  const code = changes.filter(({ file }) => !isAuto(file));
  const learnings = changes.filter(({ file }) => isAuto(file));
  const codeCommit = verdict === 'keep' && code.length ?
    repo.commit(repo.overlay(history.anchor, code), history.anchor, args.description, timestamp) : null;
  const asi = { ...args.asi };
  if (args.hypothesis && !asi.hypothesis) asi.hypothesis = args.hypothesis;
  if (args.revisits_run) asi.revisits_run = args.revisits_run;
  if (!asi.rollback_reason && (verdict === 'crash' || verdict === 'checks_failed')) {
    asi.rollback_reason = cancelled ? 'Experiment cancelled or interrupted' : verdict === 'crash' ?
      (benchmark.timedOut ? 'Benchmark timed out' : 'Benchmark failed (exit ' + benchmark.code + ')') :
      (checks?.timedOut ? 'Checks timed out' : 'Checks failed (exit ' + checks?.code + ')');
  }
  const runData = {
    run: history.runs.length + 1, commit: codeCommit ?? history.anchor, status: verdict,
    metric: verdict === 'crash' ? 0 : primary ?? 0,
    metrics: verdict === 'crash' ? {} : Object.fromEntries([...benchmark.metrics].filter(([name]) => name !== metricName)),
    description: args.description, timestamp, segment: history.segment, metricName, metricUnit, direction: bestDirection,
    timing, ...(Object.keys(asi).length ? { asi } : {}),
    t3_checkpoint: history.head, t3_code_commit: codeCommit, t3_scripts: scripts.digest,
    t3_pause: cancelled || limitReached(history, maxIterations, 1),
  };
  runData.confidence = confidence(history, runData);
  const acceptedHead = commitRecord(repo, history, runData, operation, {
    base: codeCommit ?? history.anchor, additions: learnings, previousLearning: args.prev_learning, timestamp,
  });
  return { ...recordedResponse(repo, history, runData, acceptedHead), output };
}

function reviewPlan(repo, history) {
  return history.runs.filter((run) => run.t3_code_commit).map((run) => ({
    run: run.run, commit: run.t3_code_commit, description: run.description, metric: run.metric,
    files: repo.changes(run.t3_code_commit + '^', run.t3_code_commit).map(({ file }) => file),
  }));
}

function reviewBranches(repo, history, groups, timestamp) {
  const plan = reviewPlan(repo, history);
  const byRun = new Map(plan.map((entry) => [entry.run, entry]));
  const seen = new Set();
  const fileGroups = new Map();
  const creates = [];
  const existing = repo.text(['for-each-ref', '--format=%(refname)', 'refs/heads/autoresearch-review']).split('\n').filter(Boolean);
  const collides = (left, right) => {
    if (process.platform === 'win32') { left = left.toLowerCase(); right = right.toLowerCase(); }
    return left === right || left.startsWith(right + '/') || right.startsWith(left + '/');
  };
  let previousFirst = 0;
  for (const group of groups) {
    const ref = 'refs/heads/autoresearch-review/' + group.slug;
    repo.command(['check-ref-format', ref]);
    repo.checkRefPaths(ref);
    repo.requireDirectRef(ref);
    repo.requireUnprotected(ref, history.session.defaultBranch);
    if (existing.some((name) => collides(name, ref)) || creates.some((entry) => collides(entry.ref, ref))) {
      throw Error('Review branch already exists or conflicts with another requested name: ' + ref);
    }
    if (group.runs[0] <= previousFirst) throw Error('Review groups must be ordered by their first experiment');
    previousFirst = group.runs[0];
    let tree = history.session.base;
    let previousNumber = 0;
    for (const number of group.runs) {
      const run = byRun.get(number);
      if (!run || seen.has(number) || number <= previousNumber) throw Error('Use each kept code run exactly once, in chronological order');
      previousNumber = number;
      seen.add(number);
      const changes = repo.changes(run.commit + '^', run.commit);
      for (const { file } of changes) {
        for (const [other, owner] of fileGroups) {
          if (owner !== ref && (file === other || file.startsWith(other + '/') || other.startsWith(file + '/'))) {
            throw Error('Review groups overlap at ' + file);
          }
        }
        fileGroups.set(file, ref);
      }
      tree = repo.overlay(tree, changes);
    }
    if (tree === repo.text(['rev-parse', history.session.base + '^{tree}'])) throw Error('Review group has no net change');
    const oid = repo.commit(tree, history.session.base, group.title + (group.body ? '\n\n' + group.body : ''), timestamp);
    creates.push({ ref, oid });
  }
  if (seen.size !== plan.length) throw Error('Include every kept code run in the review groups');
  const combined = creates.reduce((tree, { oid }) => repo.overlay(tree, repo.changes(history.session.base, oid)), history.session.base);
  const expected = repo.overlay(history.session.base,
    repo.changes(history.session.base, history.head).filter(({ file }) => !isAuto(file)));
  if (combined !== expected) throw Error('Review branches do not reproduce the accepted code tree');
  return creates;
}

function persistedLifecycle(repo, history, tool, args, operation) {
  if (history.head !== history.anchor) throw Error('Resolve the pending checkpoint before changing the session lifecycle');
  const phase = { pause_experiment: 'paused', resume_experiment: 'active', finalize_experiment: 'finalized' }[tool];
  const finalize = phase === 'finalized';
  if (history.phase === 'finalized' && !finalize) throw Error('This session is finalized');
  if (tool === 'resume_experiment') {
    if (history.phase !== 'paused') throw Error('The session is already active');
    if (limitReached(history, configAt(repo, history.head).maxIterations)) {
      throw Error('The current segment has reached maxIterations; initialize a new baseline to continue');
    }
  }
  if (finalize && !history.runs.length) throw Error('Log an experiment before finalizing');
  if (args.groups && history.phase !== 'finalized') throw Error('Call finalize_experiment without groups and review the plan before creating branches');
  const timestamp = Date.now();
  const creates = args.groups ? reviewBranches(repo, history, args.groups, timestamp) : [];
  const entry = { type: 't3_phase', phase, timestamp, ...(creates.length ? { reviewBranches: creates } : {}) };
  const head = commitRecord(repo, history, entry, operation, { timestamp, creates });
  return recordedResponse(repo, history, entry, head);
}

export function authorizeInterrupt(args) {
  const repo = new Repository(args.repo);
  const pending = repo.journal();
  if (pending?.phase !== 'running' || pending.id !== args.interrupt_request_id ||
      pending.ref !== repo.ref() || pending.before !== repo.head()) return false;
  const operation = request('pause_experiment', args);
  if (operation.id === pending.id) throw Error('request_id already belongs to the pending experiment');
  const existing = commitHistory(repo).receipts.get(operation.id);
  if (existing) {
    if (existing.t3_receipt.digest !== operation.digest) throw Error('request_id already belongs to different arguments or a different tool');
    return false;
  }
  return !repo.rejection(pending.ref, operation);
}

export async function callExperiment(tool, args, { signal, repository = (root) => new Repository(root) } = {}) {
  const repo = repository(args.repo);
  if (tool === 'experiment_status') return status(repo, args);
  const operation = request(tool, args);
  repo.dedicatedRef();
  return repo.lock(async () => {
    const journal = repo.journal();
    if (journal?.phase === 'prepared' || journal?.phase === 'applying') {
      if (journal.id !== operation.id || journal.digest !== operation.digest) {
        throw Error('Replay the original request ' + journal.id + ' to finish its pending publication');
      }
      const recorded = sessionLog(repo, journal.after);
      repo.safety(recorded.session?.defaultBranch);
      for (const { ref } of journal.creates ?? []) repo.requireUnprotected(ref, recorded.session?.defaultBranch);
      repo.publish(journal);
    }
    const history = commitHistory(repo);
    repo.safety(history.session?.defaultBranch ?? args.default_branch);
    repo.clean();
    repo.requireNoReferenceHook();
    const previous = history.receipts.get(operation.id);
    if (previous) {
      if (previous.t3_receipt.digest !== operation.digest) throw Error('request_id already belongs to different arguments or a different tool');
      const head = receiptCommit(repo, history.anchor, operation.id.replaceAll('.', '\\.'));
      if (!head) throw Error('Unable to locate the published receipt commit');
      const original = sessionLog(repo, head);
      return { replayed: true, ...recordedResponse(repo, original, original.receipts.get(operation.id), head) };
    }
    const rejection = repo.rejection(repo.ref(), operation);
    if (rejection) {
      if (journal?.phase === 'running' && journal.id === operation.id && journal.digest === operation.digest) repo.clearJournal();
      return { replayed: true, ...rejection };
    }
    if (journal?.phase === 'running' && (tool !== 'run_experiment' || journal.id !== operation.id ||
        journal.digest !== operation.digest || journal.before !== history.head || journal.ref !== repo.ref())) {
      throw Error('Resolve interrupted run ' + journal.id + ' at its original clean checkpoint before proceeding');
    }
    if (tool === 'init_experiment') return init(repo, history, args, operation);
    if (!history.session) throw Error('Call init_experiment on the dedicated branch before running or changing lifecycle');
    if (tool === 'run_experiment') {
      return run(repo, history, args, operation, signal, journal?.phase === 'running' ? journal : null);
    }
    return persistedLifecycle(repo, history, tool, args, operation);
  });
}
