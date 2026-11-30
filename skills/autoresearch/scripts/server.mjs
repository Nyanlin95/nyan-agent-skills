import { createInterface } from 'node:readline';
import { realpathSync } from 'node:fs';
import { authorizeInterrupt, callExperiment } from './session.mjs';

const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const str = (description, maxLength = 1024, minLength = 1, pattern) =>
  ({ type: 'string', description, maxLength, minLength, ...(pattern ? { pattern } : {}) });
const bool = (description) => ({ type: 'boolean', description });
const integer = (description, minimum, maximum = Number.MAX_SAFE_INTEGER) =>
  ({ type: 'integer', description, minimum, maximum });
const array = (items, minItems, maxItems, description) => ({ type: 'array', items, minItems, maxItems, description });
const record = (properties, required, description) =>
  ({ type: 'object', properties, required, additionalProperties: false, description });
const seconds = (description) => ({ type: 'number', minimum: 0.05, maximum: 86_400, description });
const oid = '^(?:[a-f0-9]{40}|[a-f0-9]{64})$';
const requestId = '^[a-zA-Z0-9][a-zA-Z0-9._-]*$';
const target = { repo: str('Absolute path to the target repository/worktree root', 4096) };
const mutation = { ...target, request_id: str('Unique ID for this operation. Reuse the same ID and arguments on retry.', 80, 1,
  requestId) };

const tools = [
  {
    name: 'init_experiment',
    description: 'Initialize an experiment session on a clean, dedicated autoresearch branch. Adopt committed upstream .auto history or explicitly start a new baseline segment.',
    inputSchema: record({
      ...mutation, name: str('Research objective', 500), metric: str('Primary METRIC key', 120),
      unit: str('Primary metric unit', 40, 0),
      direction: { type: 'string', enum: ['lower', 'higher'], description: 'Direction of improvement (default: lower)' },
      default_branch: str('Actual default branch name, even when no remote HEAD is configured', 200, 1, '^[^\\s]+$'),
      paths: array(str('Literal repo-relative filename or directory prefix'), 0, 128, 'Approved code scope. .auto is implicit.'),
      new_baseline: bool('Explicitly start a new segment on reinitialization'),
    }, ['repo', 'request_id', 'name', 'metric', 'default_branch', 'paths']),
  },
  {
    name: 'run_experiment',
    description: 'Run the reviewed committed benchmark and checks at a clean checkpoint. Atomically keep or roll back scoped code and record .auto learnings.',
    inputSchema: record({
      ...mutation, checkpoint: str('Exact current HEAD SHA from Git, also valid for a baseline with no candidate', 64, 40, oid),
      script_digest: str('Digest of the exact user-reviewed committed scripts, from experiment_status', 64, 64, '^[a-f0-9]{64}$'),
      description: str('What this experiment tries', 500),
      hypothesis: str('Why this change might improve the metric', 4000),
      prev_learning: str('Takeaway to attach to the immediately previous run', 4000),
      keep_on_tie: bool('Keep code when the primary metric exactly ties the best'),
      revisits_run: integer('Earlier run being intentionally revisited', 1),
      asi: { type: 'object', description: 'Structured diagnostics and findings, up to 8192 JSON bytes' },
      timeout_seconds: seconds('Benchmark timeout in seconds (default: 600)'),
      checks_timeout_seconds: seconds('Checks timeout in seconds (default: 300)'),
      record_interrupted_as_crash: bool('After verifying all prior script processes stopped, resolve an uncertain run without rerunning scripts'),
    }, ['repo', 'request_id', 'checkpoint', 'script_digest', 'description']),
  },
  {
    name: 'experiment_status',
    description: 'Read the committed dashboard, checkpoint and recovery status, metric history, script digests, and optional playbook and ideas.',
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    inputSchema: record({
      ...target, limit: integer('Maximum runs in this page (default: 8)', 1, 50),
      after_run: integer('Return runs after this number; omit for the most recent runs', 0),
      include_playbook: bool('Include the committed playbook and ideas'),
    }, ['repo']),
  },
  ...['pause', 'resume'].map((action) => ({
    name: action + '_experiment',
    description: action === 'pause' ? 'Persist a pause. Supply interrupt_request_id to cancel that exact active run on this server.' :
      'Explicitly resume a paused experiment session with experiments remaining in its current segment.',
    inputSchema: record(action === 'pause' ? { ...mutation,
      interrupt_request_id: str('The ID of the exact active run to interrupt', 80, 1, requestId) } : mutation,
    ['repo', 'request_id']),
  })),
  {
    name: 'finalize_experiment',
    description: 'Stop the loop and return a review plan. After the user approves exact groups, pass them to create local review branches atomically.',
    inputSchema: record({
      ...mutation,
      groups: array(record({
        slug: str('Name below autoresearch-review/', 80, 1, '^[a-z0-9][a-z0-9/-]*$'),
        title: str('Summary of the grouped code change', 500),
        body: str('Review context and measured effect', 4000, 0),
        runs: array(integer('Kept code run number', 1), 1, 500, 'Chronological list of kept runs in this group'),
      }, ['slug', 'title', 'runs']), 1, 50, 'Exact user-approved groups with disjoint paths'),
    }, ['repo', 'request_id']),
  },
];

const registry = new Map(tools.map((tool) => [tool.name, {
  ...tool, annotations: tool.annotations ?? { idempotentHint: true },
}]));

function validate(value, schema, location) {
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(location + ' must be an object');
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) throw Error(location + '.' + key + ' is required');
    }
    for (const [key, item] of Object.entries(value)) {
      if (schema.properties && Object.hasOwn(schema.properties, key)) validate(item, schema.properties[key], location + '.' + key);
      else if (schema.additionalProperties === false) throw Error(location + '.' + key + ' is unsupported');
    }
  } else if (schema.type === 'array') {
    if (!Array.isArray(value) || value.length < schema.minItems || value.length > schema.maxItems) {
      throw Error(location + ' must contain ' + schema.minItems + ' to ' + schema.maxItems + ' items');
    }
    for (const item of value) validate(item, schema.items, location + '[]');
  } else if (schema.type === 'integer' || schema.type === 'number') {
    if (!Number.isFinite(value) || (schema.type === 'integer' && !Number.isSafeInteger(value)) ||
        value < schema.minimum || value > schema.maximum) throw Error(location + ' is outside its supported range');
  } else if (schema.type === 'string') {
    if (typeof value !== 'string' || value.length > (schema.maxLength ?? Infinity) ||
        (value.trim().length < (schema.minLength ?? 0)) || value.includes('\0') ||
        (schema.enum && !schema.enum.includes(value)) || (schema.pattern && !new RegExp(schema.pattern).test(value))) {
      throw Error(location + ' is not an allowed string');
    }
  } else if (typeof value !== schema.type) {
    throw Error(location + ' must be ' + schema.type);
  }
}

const active = new Map();
let protocol;
let initialized = false;
let closing = false;
function send(message) {
  if (!closing) process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
}
const result = (id, value) => send({ id, result: value });
const error = (id, code, message) => send({ id, error: { code, message } });

function toolResult(id, data, isError = false) {
  result(id, {
    content: [{ type: 'text', text: JSON.stringify(data) }],
    ...(protocol !== '2024-11-05' && protocol !== '2025-03-26' ? { structuredContent: data } : {}),
    ...(isError ? { isError: true } : {}),
  });
}

function shutdown() {
  closing = true;
  input.close();
  process.stdin.pause();
  for (const job of active.values()) job.controller.abort();
}

async function toolCall(id, params) {
  if (active.has(id)) return error(id, -32600, 'Request ID already active');
  const tool = registry.get(params?.name);
  if (!tool) return error(id, -32602, 'Unknown tool');
  const args = params.arguments ?? {};
  validate(args, tool.inputSchema, 'arguments');
  if (args.asi && Buffer.byteLength(JSON.stringify(args.asi)) > 8192) throw Error('arguments.asi exceeds 8192 JSON bytes');
  const root = realpathSync(args.repo);
  const controller = new AbortController();
  const running = tool.name === 'pause_experiment' && [...active.values()].find((job) =>
    job.root === root && job.name === 'run_experiment');
  if (tool.name === 'pause_experiment' && [...active.values()].some((job) => job.root === root &&
      job.name === tool.name && job.requestId === args.request_id && job.interruptId !== args.interrupt_request_id)) {
    throw Error('request_id already belongs to different arguments');
  }
  if (running && running.requestId === args.interrupt_request_id && authorizeInterrupt(args)) running.controller.abort();
  const job = { controller, root, name: tool.name, requestId: args.request_id,
    interruptId: args.interrupt_request_id, cancelled: false };
  active.set(id, job);
  job.promise = (async () => {
    if (running) await running.promise.catch(() => {});
    if (controller.signal.aborted) return;
    return callExperiment(tool.name, args, { signal: controller.signal });
  })();
  try {
    const outcome = await job.promise;
    if (!job.cancelled && outcome) toolResult(id, outcome, Boolean(outcome.error));
  } catch (failure) {
    if (!job.cancelled) toolResult(id, { error: failure.message }, true);
  } finally {
    active.delete(id);
  }
}

async function receive(line) {
  if (Buffer.byteLength(line) > 256 * 1024) return error(null, -32600, 'Request exceeds 256 KiB');
  let message;
  try { message = JSON.parse(line); }
  catch { return error(null, -32700, 'Invalid JSON'); }
  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') return error(null, -32600, 'Invalid request');
  const { id, method, params } = message;
  if (id === undefined) {
    if (method === 'notifications/initialized' && protocol) initialized = true;
    if (method === 'notifications/cancelled' && initialized) {
      const job = active.get(params?.requestId);
      if (job) { job.cancelled = true; job.controller.abort(); }
    }
    return;
  }
  if (typeof id !== 'string' && !Number.isSafeInteger(id)) return error(null, -32600, 'Invalid request ID');
  if (method === 'initialize') {
    if (protocol) return error(id, -32600, 'This MCP connection is already initialized');
    if (typeof params?.protocolVersion !== 'string' || typeof params.clientInfo?.name !== 'string' ||
        typeof params.clientInfo?.version !== 'string' || !params.capabilities ||
        typeof params.capabilities !== 'object' || Array.isArray(params.capabilities)) {
      return error(id, -32602, 'Expected protocolVersion, clientInfo, and capabilities');
    }
    protocol = versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0];
    return result(id, { protocolVersion: protocol, capabilities: { tools: {} },
      serverInfo: { name: 'autoresearch', version: '2.0.0-t3.1' },
      instructions: 'Use a clean dedicated autoresearch branch. Ask the user to review the committed measure.sh and checks.sh scripts before invoking run_experiment.' });
  }
  if (method === 'ping') return result(id, {});
  if (!initialized) return error(id, -32002, 'Complete MCP initialization first');
  if (method === 'tools/list') return result(id, { tools: [...registry.values()] });
  if (method === 'tools/call') {
    try { await toolCall(id, params); }
    catch (failure) { toolResult(id, { error: failure.message }, true); }
    return;
  }
  return error(id, -32601, 'Method not found');
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
input.on('line', (line) => { if (!closing && line.trim()) void receive(line); });
input.on('close', shutdown);
process.stdout.on('error', shutdown);
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
