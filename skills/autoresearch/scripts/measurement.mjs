import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';

const metricName = /^[\w.µ]+$/u;
const reservedMetrics = new Set(['__proto__', 'constructor', 'prototype']);
const reservedStages = new Set(['run_experiment', 'checks', 'agent/other']);
const windows = process.platform === 'win32';
let encodedJob;

export function validMetricName(name) {
  return typeof name === 'string' && metricName.test(name) && !reservedMetrics.has(name);
}

export function parseMetric(line) {
  const match = /^METRIC[ \t]+([\w.µ]+)=([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)[ \t]*\r?$/iu.exec(line);
  if (!match || !line.startsWith('METRIC') || !validMetricName(match[1])) return null;
  const value = Number(match[2]);
  return Number.isFinite(value) ? [match[1], value] : null;
}

export function better(value, best, direction) {
  return direction === 'higher' ? value > best : value < best;
}

export function decide({ benchmarkPassed, checksPassed, primary, best, direction, keepOnTie }) {
  if (!benchmarkPassed) return 'crash';
  if (!checksPassed) return 'checks_failed';
  if (primary === undefined) return 'incompatible_output';
  if (best === null || better(primary, best, direction) || (keepOnTie && primary === best)) return 'keep';
  return 'discard';
}

function parseStream(stream, consume) {
  const decoder = new StringDecoder('utf8');
  let pending = '';
  let skipping = false;
  function feed(text) {
    const lines = text.split('\n');
    for (let index = 0; index < lines.length; index++) {
      if (!skipping) pending += lines[index];
      if (pending.length > 4096) {
        pending = '';
        skipping = true;
      }
      if (index < lines.length - 1) {
        if (!skipping) consume(pending);
        pending = '';
        skipping = false;
      }
    }
  }
  stream.on('data', (chunk) => feed(decoder.write(chunk)));
  return () => {
    feed(decoder.end());
    if (!skipping && pending) consume(pending);
  };
}

function timingCollector(startedAt) {
  const open = new Map();
  const spans = [];
  const warnings = [];
  let count = 0;
  const warn = (message) => { if (warnings.length < 8) warnings.push(message); };
  return {
    feed(line) {
      line = line.trim();
      if (!line.startsWith('TIMING ')) return;
      if (++count > 512) return warn('TIMING marker limit reached');
      const match = /^TIMING (start|end) ([\w.:/-]{1,80})(?: (\d+(?:\.\d+)?))?$/.exec(line);
      if (!match) return warn('Ignored malformed TIMING marker');
      const [, event, name, timestamp] = match;
      if (reservedStages.has(name)) return warn('Reserved TIMING stage: ' + name);
      const at = timestamp === undefined ? Date.now() : Number(timestamp);
      if (!Number.isFinite(at) || at < startedAt) return warn('Invalid TIMING timestamp: ' + name);
      const stack = open.get(name) ?? [];
      if (event === 'start') {
        stack.push(at);
        open.set(name, stack);
      } else {
        const start = stack.pop();
        if (start === undefined || at < start) return warn('Unmatched TIMING end: ' + name);
        spans.push({ name, startedAt: start, endedAt: at, source: 'custom' });
      }
    },
    finish(endedAt) {
      for (const [name, stack] of open) if (stack.length) warn('Unclosed TIMING stage: ' + name);
      return { warnings, spans: spans.filter((span) => {
        if (span.endedAt <= endedAt) return true;
        warn('TIMING stage outside command: ' + span.name);
        return false;
      }) };
    },
  };
}

function covered(intervals, start = -Infinity, end = Infinity) {
  let duration = 0;
  let cursor = start;
  for (const [a, b] of intervals.toSorted(([a], [b]) => a - b)) {
    const next = Math.min(b, end);
    duration += Math.max(0, next - Math.max(a, cursor));
    cursor = Math.max(cursor, next);
  }
  return duration;
}

export function summarizeTiming(benchmark, checks, loopStart, loopEnd) {
  const phases = [benchmark, checks].filter(Boolean);
  const spans = phases.flatMap(({ name, startedAt, endedAt, spans }) =>
    [{ name, startedAt, endedAt, source: 'automatic' }, ...spans]);
  const exclusive = new Map();
  for (const span of spans) {
    let cursor = span.startedAt;
    const intervals = exclusive.get(span.name) ?? [];
    const children = spans.filter((other) => other !== span &&
      other.startedAt >= span.startedAt && other.endedAt <= span.endedAt &&
      (other.startedAt > span.startedAt || other.endedAt < span.endedAt ||
        (span.source === 'automatic' && other.source === 'custom')));
    for (const child of children.sort((a, b) => a.startedAt - b.startedAt)) {
      if (child.startedAt > cursor) intervals.push([cursor, child.startedAt]);
      cursor = Math.max(cursor, child.endedAt);
    }
    if (cursor < span.endedAt) intervals.push([cursor, span.endedAt]);
    exclusive.set(span.name, intervals);
  }
  const stages = Object.fromEntries([...exclusive].map(([name, intervals]) => [name, covered(intervals) / 1000]));
  stages['agent/other'] = Math.max(0, loopEnd - loopStart -
    covered(spans.map((span) => [span.startedAt, span.endedAt]), loopStart, loopEnd)) / 1000;
  const [name, seconds] = Object.entries(stages).sort((a, b) => b[1] - a[1])[0];
  return {
    loopSeconds: (loopEnd - loopStart) / 1000,
    runSeconds: (benchmark.endedAt - benchmark.startedAt) / 1000,
    checksSeconds: checks ? (checks.endedAt - checks.startedAt) / 1000 : 0,
    spans, stages, longest: { name, seconds }, warnings: phases.flatMap((phase) => phase.warnings),
  };
}

export function shellExecutable() {
  if (process.env.AUTORESEARCH_BASH) {
    if (!path.isAbsolute(process.env.AUTORESEARCH_BASH)) throw Error('AUTORESEARCH_BASH must be an absolute path');
    if (!existsSync(process.env.AUTORESEARCH_BASH)) throw Error('AUTORESEARCH_BASH does not exist');
    return process.env.AUTORESEARCH_BASH;
  }
  if (process.platform !== 'win32') {
    if (!existsSync('/bin/bash')) throw Error('Install Bash or set AUTORESEARCH_BASH');
    return '/bin/bash';
  }
  for (const root of [process.env.ProgramW6432, process.env.ProgramFiles, process.env['ProgramFiles(x86)']]) {
    if (!root) continue;
    const candidate = path.join(root, 'Git', 'bin', 'bash.exe');
    if (existsSync(candidate)) return candidate;
  }
  throw Error('Install Git for Windows with Git Bash or set AUTORESEARCH_BASH to its absolute path');
}

export function runScript({ bash, cwd, script, env, name, seconds, signal }) {
  return new Promise((resolve, reject) => {
    let startedAt = Date.now();
    const timing = timingCollector(startedAt);
    const metrics = new Map();
    let command = bash;
    let args = ['--noprofile', '--norc', script];
    const childEnv = { ...env, BASH_ENV: '', ENV: '' };
    if (windows) {
      encodedJob ??= Buffer.from(readFileSync(new URL('./windows-job.ps1', import.meta.url), 'utf8'), 'utf16le').toString('base64');
      command = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      args = ['-NoProfile', '-NonInteractive', '-EncodedCommand', encodedJob];
      Object.assign(childEnv, { AUTORESEARCH_JOB_BASH: bash, AUTORESEARCH_JOB_SCRIPT: script });
    }
    const child = spawn(command, args, {
      cwd, env: childEnv, detached: !windows, windowsHide: true,
      stdio: [windows ? 'pipe' : 'ignore', 'pipe', 'pipe'],
    });
    let timedOut = false;
    let aborted = false;
    let killError;
    let tail = '';
    let code;
    let drainTimeout;
    let timeout;
    let startupTimeout;
    let ready = !windows;
    const killGroup = () => {
      if (!child.pid) return;
      try { process.kill(-child.pid, 'SIGKILL'); } catch (error) {
        if (error.code !== 'ESRCH') killError = error;
      }
    };
    child.stdin?.on('error', () => {});
    const stopAndDrain = () => {
      if (drainTimeout) return;
      if (windows) child.stdin.end('stop\n');
      else killGroup();
      drainTimeout = setTimeout(() => {
        if (windows) child.kill('SIGKILL');
        child.stdout.destroy();
        child.stderr.destroy();
        child.unref();
        cleanup();
        reject(killError ?? Error('Could not verify that the script process stopped'));
      }, windows ? 8000 : 2500);
    };
    const arm = () => { timeout = setTimeout(() => { timedOut = true; stopAndDrain(); }, Math.ceil(seconds * 1000)); };
    if (windows) startupTimeout = setTimeout(() => {
      killError = Error('The Windows job runner did not initialize');
      stopAndDrain();
    }, 15_000);
    else arm();
    const abort = () => { aborted = true; stopAndDrain(); };
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    const parseOutput = (line) => {
      timing.feed(line);
      const metric = parseMetric(line);
      if (metric && (metrics.size < 1024 || metrics.has(metric[0]))) metrics.set(...metric);
    };
    const finishStdout = parseStream(child.stdout, parseOutput);
    const finishStderr = parseStream(child.stderr, (line) => {
      if (windows) {
        const initialized = /^T3_AUTORESEARCH_JOB_READY (\d+)\r?$/.exec(line);
        if (initialized && !ready) {
          ready = true;
          startedAt = Number(initialized[1]);
          clearTimeout(startupTimeout);
          if (!aborted) arm();
          return;
        }
        if (line.startsWith('T3_AUTORESEARCH_JOB_ERROR ')) killError = Error(line.trimEnd());
      }
      parseOutput(line);
    });
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => {
      tail = (tail + chunk.toString('utf8')).slice(-8192);
    });
    const cleanup = () => {
      clearTimeout(timeout);
      clearTimeout(startupTimeout);
      clearTimeout(drainTimeout);
      signal?.removeEventListener('abort', abort);
    };
    child.once('error', (error) => { cleanup(); reject(error); });
    child.once('exit', (exitCode) => {
      code = exitCode;
      if (!windows) killGroup();
      else child.stdin.end();
    });
    child.once('close', () => {
      cleanup();
      finishStdout();
      finishStderr();
      const endedAt = Date.now();
      if (killError || !ready || (windows && code === null)) return reject(killError ?? Error('Windows job runner exited without confirming execution'));
      resolve({ name, startedAt, endedAt, code, timedOut, aborted, metrics, tail, ...timing.finish(endedAt) });
    });
  });
}
