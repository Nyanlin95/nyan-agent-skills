import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { decide, parseMetric, runScript, shellExecutable, summarizeTiming } from './measurement.mjs';
import { Repository } from './repository.mjs';
import { callExperiment, confidence } from './session.mjs';

const server = fileURLToPath(new URL('./server.mjs', import.meta.url));
const noGitEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_|^AUTORESEARCH_REPO$/i.test(key)));
const measure = [
  'set -eu', 'touch score.txt', 'IFS= read -r value < score.txt', 'TIMING_LINE=compile',
  'printf "TIMING start %s\n" "$TIMING_LINE"',
  'case "$value" in crash) exit 7;; timeout) sleep 30;; missing) echo "unstructured=0"; exit 0;; esac',
  'printf "METRIC score=%s\nMETRIC compile_ms=3.5\n" "$value"',
  'printf "TIMING end %s\n" "$TIMING_LINE"',
].join('\n') + '\n';
const checks = 'set -eu\nIFS= read -r value < score.txt\ncase "$value" in 13) exit 2;; 14) sleep 30;; esac\n';

function fixtureFolder(t) {
  const prefix = 't3 autoresearch fixture ';
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => {
    const parent = fs.realpathSync(os.tmpdir());
    assert.equal(path.dirname(fs.realpathSync(directory)), parent);
    assert.ok(path.basename(directory).startsWith(prefix));
    fs.rmSync(directory, { recursive: true, force: true });
  });
  return directory;
}

function linkDirectory(target, location) {
  fs.symlinkSync(target, location, process.platform === 'win32' ? 'junction' : 'dir');
}

function fixture(t, { refFormat } = {}) {
  const repo = fixtureFolder(t);
  const git = (...args) => execFileSync('git', args, {
    cwd: repo, env: noGitEnv, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  }).trimEnd();
  const write = (file, content) => fs.writeFileSync(path.join(repo, file), content);
  const gitCommit = (name, ...files) => {
    git('add', '--', ...files);
    git('commit', '--quiet', '-m', name);
    return git('rev-parse', 'HEAD');
  };
  git('init', '--quiet', '-b', 'main', ...(refFormat ? ['--ref-format=' + refFormat] : []));
  git('config', 'user.name', 'Autoresearch Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'core.autocrlf', 'true');
  write('.gitattributes', '.auto/*.sh text eol=lf\n');
  write('score.txt', '10\n');
  write('other.txt', 'original\n');
  const base = gitCommit('Fixture base', '.gitattributes', 'score.txt', 'other.txt');
  git('switch', '--quiet', '-c', 'autoresearch/fixture');
  const init = { repo, request_id: 'init', name: 'Fixture score', metric: 'score', unit: 'ms',
    direction: 'lower', default_branch: 'main', paths: ['score.txt', 'other.txt'] };
  const scripts = () => {
    fs.mkdirSync(path.join(repo, '.auto'), { recursive: true });
    write('.auto/measure.sh', measure);
    write('.auto/checks.sh', checks);
    write('.auto/prompt.md', '# Fixture playbook\n');
    return gitCommit('Benchmark checkpoint', '.auto/measure.sh', '.auto/checks.sh', '.auto/prompt.md');
  };
  return { repo, git, write, gitCommit, base, init, scripts };
}

function client(t) {
  const child = spawn(process.execPath, [server], { env: noGitEnv, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const waiting = new Map();
  let stderr = '';
  let number = 0;
  let exited = false;
  const closed = new Promise((resolve) => child.once('close', resolve));
  child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
  createInterface({ input: child.stdout }).on('line', (line) => {
    const message = JSON.parse(line);
    waiting.get(message.id)?.resolve(message);
    waiting.delete(message.id);
  });
  child.once('close', (code) => {
    exited = true;
    for (const { reject } of waiting.values()) reject(Error('MCP closed (' + code + ') ' + stderr));
  });
  const close = () => {
    if (!exited) child.stdin.end();
    return closed;
  };
  t.after(close);
  const rpc = (method, params) => {
    const id = ++number;
    const response = new Promise((resolve, reject) => waiting.set(id, { resolve, reject }));
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    return response;
  };
  const call = async (name, args, expectError = false) => {
    const response = await rpc('tools/call', { name, arguments: args });
    assert.ok(response.result, JSON.stringify(response));
    const data = JSON.parse(response.result.content[0].text);
    assert.equal(Boolean(response.result.isError), expectError, JSON.stringify(data).slice(0, 2000));
    return data;
  };
  const notify = (method, params) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  return { rpc, call, close, notify };
}

async function initialized(t, protocol = '2025-11-25') {
  const mcp = client(t);
  const response = await mcp.rpc('initialize', { protocolVersion: protocol, capabilities: {},
    clientInfo: { name: 'fixture', version: '1' } });
  assert.equal(response.result.protocolVersion, protocol);
  assert.equal((await mcp.rpc('tools/list')).error.code, -32002);
  mcp.notify('notifications/initialized');
  assert.equal((await mcp.rpc('initialize', { protocolVersion: protocol, capabilities: {},
    clientInfo: { name: 'fixture', version: '1' } })).error.code, -32600);
  return mcp;
}

function experiment(repo, git, scriptDigest, id, more = {}) {
  return { repo, request_id: id, checkpoint: git('rev-parse', 'HEAD'), script_digest: scriptDigest,
    description: id, ...more };
}

test('fixed decision precedence, first baseline, directions and exact ties', () => {
  const run = (overrides = {}) => decide({ benchmarkPassed: true, checksPassed: true,
    primary: 8, best: 10, direction: 'lower', keepOnTie: false, ...overrides });
  assert.equal(run(), 'keep');
  assert.equal(run({ best: null }), 'keep');
  assert.equal(run({ direction: 'higher' }), 'discard');
  assert.equal(run({ direction: 'higher', primary: 11 }), 'keep');
  assert.equal(run({ primary: 10 }), 'discard');
  assert.equal(run({ primary: 10, keepOnTie: true }), 'keep');
  assert.equal(run({ primary: 10.000001, keepOnTie: true }), 'discard');
  assert.equal(run({ checksPassed: false, primary: undefined }), 'checks_failed');
  assert.equal(run({ benchmarkPassed: false, checksPassed: false }), 'crash');
  assert.equal(run({ primary: undefined }), 'incompatible_output');
});

test('structured metrics and nonoverlapping timing costs', () => {
  assert.deepEqual(parseMetric('METRIC compile_µs=-1.5e+2\r'), ['compile_µs', -150]);
  assert.deepEqual(parseMetric('METRIC score2=+.25'), ['score2', 0.25]);
  for (const line of ['METRIC score=0xff', 'METRIC score=Infinity', 'METRIC score=1e999',
    'METRIC __proto__=1', 'METRIC bad-key=1', 'METRIC value=1 extra', 'metric value=1']) {
    assert.equal(parseMetric(line), null, line);
  }
  const span = (name, startedAt, endedAt) => ({ name, startedAt, endedAt, source: 'custom' });
  const timing = summarizeTiming({ name: 'run_experiment', startedAt: 1000, endedAt: 6000,
    spans: [span('build', 1200, 5400), span('load', 1400, 2100)], warnings: [] },
  { name: 'checks', startedAt: 6100, endedAt: 7100, spans: [], warnings: [] }, 500, 7500);
  assert.equal(timing.loopSeconds, 7);
  assert.equal(timing.runSeconds, 5);
  assert.equal(timing.checksSeconds, 1);
  assert.deepEqual(timing.longest, { name: 'build', seconds: 3.5 });
});

test('confidence retains the zero baseline fallback from Pi 2.0', () => {
  const run = (metric, status) => ({ metric, status, segment: 0, direction: 'higher' });
  const history = { runs: [run(0, 'keep'), run(10, 'keep'), run(5, 'discard')] };
  assert.equal(confidence(history, run(4, 'discard')), 10);
});

test('Windows/Linux stdio loop: checkpoint split, rollback, failure, ties, context resume and review branches', { timeout: 180_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, write, gitCommit, init } = f;
  git('config', 'trailer.separators', '=');
  git('config', 'grep.patternType', 'fixed');
  let mcp = await initialized(t);
  assert.equal((await mcp.rpc('tools/list')).result.tools.length, 6);
  assert.equal((await mcp.call('init_experiment', init)).phase, 'active');
  f.scripts();
  const state = () => mcp.call('experiment_status', { repo, include_playbook: true });
  const scriptDigest = (await state()).scripts.digest;
  const run = (id, more) => mcp.call('run_experiment', experiment(repo, git, scriptDigest, id, more));
  const code = () => git('show', 'HEAD:score.txt').trim();
  const baselineArgs = experiment(repo, git, scriptDigest, 'baseline');
  const baseline = await mcp.call('run_experiment', baselineArgs);
  assert.equal(baseline.status, 'keep');
  assert.equal(baseline.metric, 10);
  assert.equal(baseline.metrics.compile_ms, 3.5);
  assert.ok(baseline.timing.spans.some((span) => span.name === 'compile'));
  assert.equal((await mcp.call('run_experiment', baselineArgs)).acceptedHead, baseline.acceptedHead);
  assert.equal((await state()).totalRuns, 1);
  assert.equal(git('status', '--porcelain'), '');

  write('score.txt', '8\n');
  write('.auto/ideas.md', 'First useful result\n');
  gitCommit('Faster candidate checkpoint', 'score.txt', '.auto/ideas.md');
  const win = await run('speedup', { hypothesis: 'Smaller is faster', prev_learning: 'The baseline is stable' });
  assert.equal(win.status, 'keep');
  assert.equal(git('diff-tree', '--no-commit-id', '--name-only', '-r', win.commit), 'score.txt');
  assert.match(git('show', 'HEAD:.auto/ideas.md'), /First useful/);
  assert.equal((await state()).runs[0].asi.learning, 'The baseline is stable');

  write('score.txt', '11\n');
  write('.auto/ideas.md', 'Retain this rejected idea\n');
  gitCommit('Slower candidate checkpoint', 'score.txt', '.auto/ideas.md');
  assert.equal((await run('slow')).status, 'discard');
  assert.equal(code(), '8');
  assert.match(git('show', 'HEAD:.auto/ideas.md'), /rejected idea/);
  write('other.txt', 'simplification\n');
  gitCommit('Tied candidate checkpoint', 'other.txt');
  assert.equal((await run('tie-reject')).status, 'discard');
  write('other.txt', 'simplification\n');
  gitCommit('Tied candidate checkpoint again', 'other.txt');
  assert.equal((await run('tie-keep', { keep_on_tie: true })).status, 'keep');

  for (const [value, id, expected, options] of [
    ['crash', 'crash', 'crash'], ['13', 'checks-fail', 'checks_failed'],
    ['timeout', 'measure-timeout', 'crash', { timeout_seconds: 0.3 }],
    ['14', 'checks-timeout', 'checks_failed', { checks_timeout_seconds: 0.3 }],
  ]) {
    write('score.txt', value + '\n');
    gitCommit('Checkpoint ' + id, 'score.txt');
    const result = await run(id, options);
    assert.equal(result.status, expected);
    assert.equal(code(), '8');
    assert.equal(git('status', '--porcelain'), '');
    if (id.endsWith('timeout')) assert.match(result.asi.rollback_reason, /timed out/);
  }

  write('score.txt', 'missing\n');
  const bad = gitCommit('No primary metric checkpoint', 'score.txt');
  const formatArgs = experiment(repo, git, scriptDigest, 'format');
  const invalid = await mcp.call('run_experiment', formatArgs, true);
  assert.equal(invalid.status, 'incompatible_output');
  const sameError = await mcp.call('run_experiment', formatArgs, true);
  assert.equal(sameError.replayed, true);
  assert.deepEqual(sameError.timing, invalid.timing);
  assert.equal(git('rev-parse', 'HEAD'), bad);
  assert.equal((await state()).totalRuns, 9);
  git('reset', '--hard', 'HEAD^');

  await mcp.call('pause_experiment', { repo, request_id: 'pause' });
  await mcp.close();
  mcp = await initialized(t, '2024-11-05');
  assert.equal((await state()).phase, 'paused');
  assert.match((await state()).playbook, /Fixture playbook/);
  await mcp.call('resume_experiment', { repo, request_id: 'resume' });
  assert.equal((await state()).best.metric, 8);
  const same = await mcp.call('run_experiment', baselineArgs);
  assert.equal(same.replayed, true);
  assert.equal(same.acceptedHead, baseline.acceptedHead);
  assert.match((await mcp.call('run_experiment', { ...baselineArgs, description: 'changed' }, true)).error, /already belongs/);
  const final = await mcp.call('finalize_experiment', { repo, request_id: 'final-plan' });
  assert.equal(final.phase, 'finalized');
  assert.deepEqual(final.plan.map(({ run }) => run), [2, 5]);
  const publishArgs = { repo, request_id: 'final-groups', groups: [
    { slug: 'speed', title: 'Faster score', runs: [2] },
    { slug: 'simplify', title: 'Simplify other file', runs: [5] },
  ] };
  const reviewRef = 'refs/heads/autoresearch-review/speed';
  const outsideRef = 'refs/heads/outside-review';
  const branchStorage = path.join(repo, '.git/refs/heads/autoresearch-review');
  const adjacent = fixtureFolder(t);
  linkDirectory(adjacent, branchStorage);
  assert.match((await mcp.call('finalize_experiment', publishArgs, true)).error, /Redirected.*Git metadata/);
  assert.deepEqual(fs.readdirSync(adjacent), []);
  fs.unlinkSync(branchStorage);
  git('symbolic-ref', reviewRef, outsideRef);
  assert.match((await mcp.call('finalize_experiment', publishArgs, true)).error, /symbolic branch ref/);
  assert.equal(git('for-each-ref', '--format=%(refname)', outsideRef), '');
  git('symbolic-ref', '--delete', reviewRef);
  git('branch', 'autoresearch-review/speed');
  assert.match((await mcp.call('finalize_experiment', publishArgs, true)).error, /already exists/);
  assert.equal(git('rev-parse', 'HEAD'), final.head);
  git('branch', '-D', 'autoresearch-review/speed');
  git('update-ref', 'refs/remotes/origin/autoresearch-review/speed', f.base);
  git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/autoresearch-review/speed');
  assert.match((await mcp.call('finalize_experiment', publishArgs, true)).error, /protected or default/);
  git('symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
  const partial = new Repository(repo);
  partial.publish = ({ before, after, ref, creates }) => {
    partial.command(['read-tree', '-m', '-u', before, after]);
    partial.command(['update-ref', ref, after, before]);
    partial.command(['update-ref', creates[0].ref, creates[0].oid]);
    throw Error('Simulate files-backend interruption before all refs are updated');
  };
  await assert.rejects(callExperiment('finalize_experiment', publishArgs, { repository: () => partial }), /files-backend/);
  const pendingReviewRef = 'refs/heads/autoresearch-review/simplify';
  git('symbolic-ref', pendingReviewRef, outsideRef);
  assert.match((await mcp.call('finalize_experiment', publishArgs, true)).error, /symbolic branch ref/);
  assert.equal(git('for-each-ref', '--format=%(refname)', outsideRef), '');
  git('symbolic-ref', '--delete', pendingReviewRef);
  const grouped = await mcp.call('finalize_experiment', publishArgs);
  assert.equal(grouped.replayed, true);
  assert.equal(grouped.branches.length, 2);
  assert.equal((await mcp.call('finalize_experiment', publishArgs)).head, grouped.head);
  assert.equal(git('show', 'autoresearch-review/speed:score.txt').trim(), '8');
  assert.equal(git('show', 'autoresearch-review/simplify:other.txt').trim(), 'simplification');
  assert.equal(git('ls-tree', '-r', '--name-only', 'autoresearch-review/speed', '.auto'), '');
  assert.equal(git('branch', '--show-current'), 'autoresearch/fixture');
  assert.equal(git('status', '--porcelain'), '');
});

test('reject protected refs, dirty trees, wrong digest, path drift and more than one checkpoint', { timeout: 60_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, write, gitCommit, init } = f;
  const mcp = await initialized(t);
  git('switch', '--quiet', 'main');
  assert.match((await mcp.call('init_experiment', init, true)).error, /dedicated/);
  git('branch', 'autoresearch/default');
  git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/autoresearch/default');
  git('update-ref', 'refs/remotes/origin/autoresearch/default', 'HEAD');
  git('switch', '--quiet', 'autoresearch/default');
  assert.match((await mcp.call('init_experiment', init, true)).error, /protected or default/);
  git('switch', '--quiet', 'autoresearch/fixture');
  write('scratch.txt', 'keep my data');
  assert.match((await mcp.call('init_experiment', init, true)).error, /dirty/);
  fs.unlinkSync(path.join(repo, 'scratch.txt'));
  const start = await mcp.call('init_experiment', init);
  const checkpoint = f.scripts();
  const info = await mcp.call('experiment_status', { repo });
  const params = experiment(repo, git, info.scripts.digest, 'guarded');
  assert.match((await mcp.call('run_experiment', { ...params, script_digest: '0'.repeat(64) }, true)).error, /review/i);
  write('out.txt', 'out-of-scope');
  git('add', '--', 'out.txt');
  git('commit', '--amend', '--quiet', '--no-edit');
  assert.match((await mcp.call('run_experiment', { ...params, checkpoint: git('rev-parse', 'HEAD') }, true)).error, /out-of-scope/);
  git('reset', '--hard', checkpoint);
  write('score.txt', '4\n');
  gitCommit('Extra checkpoint', 'score.txt');
  assert.match((await mcp.call('run_experiment', { ...params, checkpoint: git('rev-parse', 'HEAD') }, true)).error, /exactly one/);
  git('reset', '--hard', start.head);
  assert.equal((await mcp.call('experiment_status', { repo })).totalRuns, 0);
});

test('recover a prepared publication without repeating scripts and reconstruct an imported upstream baseline', { timeout: 60_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, write, gitCommit, init } = f;
  f.scripts();
  write('.auto/log.jsonl', '{"type":"config","name":"Original","metricName":"score","metricUnit":"ms","bestDirection":"lower"}\n' +
    '{"run":1,"status":"keep","metric":10,"timestamp":100,"commit":"abc1234","description":"Original baseline"}\n');
  write('.auto/config.json', '{"maxIterations":2}\n');
  gitCommit('Existing Pi log', '.auto/log.jsonl', '.auto/config.json');
  const mcp = await initialized(t);
  assert.equal((await mcp.call('experiment_status', { repo })).phase, 'importable');
  assert.equal((await mcp.call('init_experiment', init)).adopted, true);
  write('score.txt', '7\n');
  gitCommit('Faster imported checkpoint', 'score.txt');
  const status = await mcp.call('experiment_status', { repo });
  const params = experiment(repo, git, status.scripts.digest, 'interrupted-publication');
  const fault = new Repository(repo);
  fault.publish = (journal) => {
    fault.writeJournal({ ...journal, phase: 'applying' });
    write('.auto/log.jsonl', git('show', journal.after + ':.auto/log.jsonl') + '\n');
    throw Error('Simulate interruption during checkout, with original index and mixed files');
  };
  await assert.rejects(callExperiment('run_experiment', params, { repository: () => fault }), /Simulate interruption/);
  const logFile = path.join(repo, '.auto/log.jsonl');
  const partlyWrittenLog = fs.readFileSync(logFile);
  fs.unlinkSync(logFile);
  assert.match((await mcp.call('run_experiment', params, true)).error, /Missing tracked file/);
  assert.equal(fs.existsSync(logFile), false);
  write('.auto/log.jsonl', partlyWrittenLog);
  const recovery = await mcp.call('run_experiment', params);
  assert.equal(recovery.status, 'keep');
  assert.equal(recovery.replayed, true);
  assert.equal(git('status', '--porcelain'), '');
  const latest = await mcp.call('experiment_status', { repo });
  assert.equal(latest.baseline, 10);
  assert.equal(latest.best.metric, 7);
  assert.equal(latest.totalRuns, 2);
  assert.equal(latest.phase, 'paused');
  assert.match((await mcp.call('resume_experiment', { repo, request_id: 'over-limit' }, true)).error, /maxIterations/);
  await mcp.call('init_experiment', { ...init, request_id: 'new-baseline', new_baseline: true });
  assert.equal((await mcp.call('experiment_status', { repo })).firstBaseline, 10);
});

test('preserve ignored files that would collide with a publication and allow unrelated scratch', { timeout: 90_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, write, gitCommit, init } = f;
  const mcp = await initialized(t);
  write('.git/info/exclude', '.auto/LOG.JSONL\n.auto/log.jsonl\nother.txt\nscratch.tmp\n');
  fs.mkdirSync(path.join(repo, '.auto'), { recursive: true });
  write('.auto/LOG.JSONL', 'local ignored log\n');
  assert.match((await mcp.call('init_experiment', init, true)).error, /overwrite.*ignored path/);
  assert.equal(fs.readFileSync(path.join(repo, '.auto/LOG.JSONL'), 'utf8'), 'local ignored log\n');
  assert.equal((await mcp.call('experiment_status', { repo })).pendingOperation, null);
  fs.unlinkSync(path.join(repo, '.auto/LOG.JSONL'));
  assert.equal((await mcp.call('init_experiment', init)).phase, 'active');
  f.scripts();
  const scriptDigest = (await mcp.call('experiment_status', { repo })).scripts.digest;
  await mcp.call('run_experiment', experiment(repo, git, scriptDigest, 'baseline'));
  fs.unlinkSync(path.join(repo, 'other.txt'));
  gitCommit('Candidate removes other file', 'other.txt');
  write('other.txt', 'important ignored data\n');
  write('scratch.tmp', 'unrelated scratch\n');
  const params = experiment(repo, git, scriptDigest, 'discard-with-collision');
  assert.match((await mcp.call('run_experiment', params, true)).error, /overwrite.*other.txt/);
  assert.equal(fs.readFileSync(path.join(repo, 'other.txt'), 'utf8'), 'important ignored data\n');
  fs.unlinkSync(path.join(repo, 'other.txt'));
  assert.equal((await mcp.call('run_experiment', params)).status, 'discard');
  assert.equal(git('show', 'HEAD:other.txt').trim(), 'original');
  assert.equal(fs.readFileSync(path.join(repo, 'scratch.tmp'), 'utf8'), 'unrelated scratch\n');
});

test('rollback refuses a redirected directory and preserves ignored nested repositories during replay', { timeout: 90_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, write, gitCommit, init } = f;
  const nested = path.join(repo, 'nested');
  const target = 'nested/code.txt';
  fs.mkdirSync(nested);
  write(target, 'tracked baseline\n');
  gitCommit('Baseline nested file', target);
  const mcp = await initialized(t);
  const expanded = { ...init, paths: [...init.paths, 'nested'] };
  await mcp.call('init_experiment', expanded);
  f.scripts();
  const { scripts } = await mcp.call('experiment_status', { repo });
  await mcp.call('run_experiment', experiment(repo, git, scripts.digest, 'baseline'));
  fs.unlinkSync(path.join(repo, target));
  gitCommit('Candidate removes the tracked nested file', target);
  write('.git/info/exclude', 'nested\n');
  fs.rmdirSync(nested);
  const adjacent = fixtureFolder(t);
  fs.writeFileSync(path.join(adjacent, 'sentinel.txt'), 'outside the worktree\n');
  linkDirectory(adjacent, nested);
  const params = experiment(repo, git, scripts.digest, 'nested-path-collision');
  assert.match((await mcp.call('run_experiment', params, true)).error, /Redirected publication path/);
  assert.deepEqual(fs.readdirSync(adjacent), ['sentinel.txt']);
  assert.equal(fs.readFileSync(path.join(adjacent, 'sentinel.txt'), 'utf8'), 'outside the worktree\n');
  fs.unlinkSync(nested);
  fs.mkdirSync(nested);
  git('-C', nested, 'init', '--quiet', '-b', 'main');
  write(target, 'local nested repo data\n');
  assert.equal(git('ls-files', '--others'), 'nested/');
  assert.match((await mcp.call('run_experiment', params, true)).error, /overwrite.*nested/);
  assert.equal(fs.readFileSync(path.join(repo, target), 'utf8'), 'local nested repo data\n');
});

test('initialization refuses a pre-existing tracked alias of its log', { timeout: 60_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, write, gitCommit, init } = f;
  fs.mkdirSync(path.join(repo, '.auto'));
  write('.auto/LOG.JSONL', 'tracked local notes\n');
  const head = gitCommit('Existing tracked notes', '.auto/LOG.JSONL');
  const mcp = await initialized(t);
  assert.match((await mcp.call('init_experiment', init, true)).error, /alias a tracked path/);
  assert.equal(fs.readFileSync(path.join(repo, '.auto/LOG.JSONL'), 'utf8'), 'tracked local notes\n');
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal(git('status', '--porcelain'), '');
  assert.equal((await mcp.call('experiment_status', { repo })).pendingOperation, null);
  git('mv', '--', '.auto/LOG.JSONL', '.auto/notes.txt');
  git('commit', '--quiet', '-m', 'Move pre-existing notes out of the managed path');
  assert.equal((await mcp.call('init_experiment', init)).phase, 'active');
  assert.equal(fs.readFileSync(path.join(repo, '.auto/notes.txt'), 'utf8').replaceAll('\r', ''), 'tracked local notes\n');
});

test('preflight guards new log filters and redirected Git object storage without leaving a journal', { timeout: 60_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, write, gitCommit, init } = f;
  write('.gitattributes', '.auto/*.sh text eol=lf\n.auto/log.jsonl filter=fixture\n');
  const head = gitCommit('Future log has a Git filter', '.gitattributes');
  git('config', 'filter.fixture.required', 'false');
  const mcp = await initialized(t);
  assert.match((await mcp.call('init_experiment', init, true)).error, /filters on tracked or planned paths/);
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal((await mcp.call('experiment_status', { repo })).pendingOperation, null);
  git('config', '--remove-section', 'filter.fixture');
  write('.gitattributes', '.auto/*.sh text eol=lf\n');
  gitCommit('Remove future log filter', '.gitattributes');
  const objects = path.join(repo, '.git/objects');
  const name = Array.from({ length: 256 }, (_, index) => index.toString(16).padStart(2, '0'))
    .find((prefix) => !fs.existsSync(path.join(objects, prefix)));
  const bucket = path.join(objects, name);
  const adjacent = fixtureFolder(t);
  linkDirectory(adjacent, bucket);
  assert.match((await mcp.call('init_experiment', init, true)).error, /Redirected Git storage/);
  assert.deepEqual(fs.readdirSync(adjacent), []);
  assert.equal((await mcp.call('experiment_status', { repo })).pendingOperation, null);
  fs.unlinkSync(bucket);
  assert.equal((await mcp.call('init_experiment', init)).phase, 'active');
});

test('deleting a managed log cannot recreate a paused session or erase its receipts', { timeout: 60_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, gitCommit, init } = f;
  git('config', 'grep.patternType', 'fixed');
  const mcp = await initialized(t);
  const started = await mcp.call('init_experiment', init);
  f.scripts();
  const { scripts } = await mcp.call('experiment_status', { repo });
  await mcp.call('run_experiment', experiment(repo, git, scripts.digest, 'baseline'));
  const pause = { repo, request_id: 'pause' };
  const paused = await mcp.call('pause_experiment', pause);
  fs.unlinkSync(path.join(repo, '.auto/log.jsonl'));
  const invalid = gitCommit('Checkpoint removes managed history', '.auto/log.jsonl');
  for (const [tool, args] of [['experiment_status', { repo }], ['init_experiment', init],
    ['init_experiment', { ...init, request_id: 'fresh-init' }], ['pause_experiment', pause]]) {
    assert.match((await mcp.call(tool, args, true)).error, /deleted or replaced managed/);
    assert.equal(git('rev-parse', 'HEAD'), invalid);
  }
  git('reset', '--hard', paused.head);
  assert.equal((await mcp.call('experiment_status', { repo })).phase, 'paused');
  assert.equal((await mcp.call('init_experiment', init)).head, started.head);
  assert.equal((await mcp.call('pause_experiment', pause)).head, paused.head);
});

test('writes require the Git files ref backend', { timeout: 30_000 }, async (t) => {
  const version = execFileSync('git', ['--version'], { encoding: 'utf8', windowsHide: true });
  const [, major, minor] = /git version (\d+)\.(\d+)/.exec(version) ?? [];
  if (Number(major) === 2 && Number(minor) < 45) return t.skip('Git lacks reftable fixture support');
  const f = fixture(t, { refFormat: 'reftable' });
  const mcp = await initialized(t);
  assert.match((await mcp.call('init_experiment', f.init, true)).error, /requires the Git files ref backend/);
  assert.equal(f.git('rev-parse', 'HEAD'), f.base);
});

test('a background descendant cannot write after its benchmark returns', { timeout: 30_000 }, async (t) => {
  const f = fixture(t);
  f.write('background.sh', '(sleep 2; printf write > late.txt) </dev/null >/dev/null 2>&1 &\n' +
    'echo METRIC score=10 >&2\n');
  const result = await runScript({ bash: shellExecutable(), cwd: f.repo, script: 'background.sh',
    env: { ...noGitEnv, TMP: f.repo, TEMP: f.repo, TMPDIR: f.repo }, name: 'run_experiment', seconds: 5 });
  assert.equal(result.code, 0);
  assert.equal(result.metrics.get('score'), 10);
  await new Promise((resolve) => setTimeout(resolve, 2200));
  assert.equal(fs.existsSync(path.join(f.repo, 'late.txt')), false);
});

test('linked worktree gates, in-flight pause, and explicit recovery from an interrupted run', { timeout: 90_000 }, async (t) => {
  const f = fixture(t);
  const { repo, git, init } = f;
  git('switch', '--quiet', 'main');
  const tree = path.join(repo, 'linked checkout');
  git('worktree', 'add', '--quiet', tree, 'autoresearch/fixture');
  const linked = (...args) => git('-C', tree, ...args);
  const mcp = await initialized(t);
  await mcp.call('init_experiment', { ...init, repo: tree });
  fs.writeFileSync(path.join(tree, '.auto/measure.sh'), [
    'set -eu', 'echo METRIC score=10', 'sleep 1',
  ].join('\n') + '\n');
  linked('add', '--', '.auto/measure.sh');
  linked('commit', '--quiet', '-m', 'Slow script checkpoint');
  const state = () => mcp.call('experiment_status', { repo: tree });
  const scripts = (await state()).scripts;
  const args = experiment(tree, linked, scripts.digest, 'slow-run', { timeout_seconds: 30 });
  const run = mcp.call('run_experiment', args);
  const pause = mcp.call('pause_experiment', { repo: tree, request_id: 'stop', interrupt_request_id: 'slow-run' });
  assert.equal((await run).status, 'crash');
  assert.equal((await pause).phase, 'paused');
  assert.equal((await state()).totalRuns, 1);
  await mcp.call('resume_experiment', { repo: tree, request_id: 'continue' });

  const next = mcp.call('run_experiment', experiment(tree, linked, scripts.digest, 'uninterrupted'));
  const conflict = mcp.call('pause_experiment', {
    repo: tree, request_id: 'stop', interrupt_request_id: 'uninterrupted',
  }, true);
  assert.match((await conflict).error, /already belongs/);
  assert.equal((await next).status, 'keep');
  assert.equal((await state()).phase, 'active');

  const interrupted = experiment(tree, linked, scripts.digest, 'killed-run', { timeout_seconds: 30 });
  const fault = new Repository(tree);
  const writeJournal = fault.writeJournal.bind(fault);
  fault.writeJournal = (journal) => {
    writeJournal(journal);
    throw Error('Simulate abrupt server exit before obtaining a script result');
  };
  await assert.rejects(callExperiment('run_experiment', interrupted, { repository: () => fault }), /abrupt server exit/);
  assert.equal((await state()).pendingOperation.id, 'killed-run');
  assert.match((await mcp.call('run_experiment', interrupted, true)).error, /unconfirmed/);
  const recovered = await mcp.call('run_experiment', { ...interrupted, record_interrupted_as_crash: true });
  assert.equal(recovered.status, 'crash');
  assert.equal(recovered.phase, 'paused');
  assert.equal((await state()).pendingOperation, null);
  assert.equal(git('rev-parse', 'HEAD'), f.base);
  assert.equal(linked('status', '--porcelain'), '');
});
