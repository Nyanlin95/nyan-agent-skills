import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const host = os.hostname();
const privateName = 't3-autoresearch';
export const logPath = '.auto/log.jsonl';
export const workPaths = {
  measure: '.auto/measure.sh', checks: '.auto/checks.sh', prompt: '.auto/prompt.md',
  ideas: '.auto/ideas.md', config: '.auto/config.json',
};

export function digest(text) {
  return createHash('sha256').update(text).digest('hex');
}

export function isAuto(file) {
  return file.toLowerCase().startsWith('.auto/');
}

export function safePath(file) {
  return typeof file === 'string' && file.length <= 1024 && file !== '' && file.split('/').every((part) =>
    part && part !== '.' && part !== '..' && !/[\\:*?"<>|\u0000-\u001f\u007f]/u.test(part) &&
    !/[. ]$/.test(part) && !/^(?:\.git|git~\d+|\.gitmodules)$/i.test(part) &&
    !/^(?:aux|con|nul|prn|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part));
}

function sanitizedEnv() {
  return Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    !/^GIT_/i.test(key) && !/^BASH_FUNC_/i.test(key) && !/^(CDPATH|BASHOPTS|SHELLOPTS)$/i.test(key)));
}

function samePath(a, b) {
  return path.relative(a, b) === '';
}

function collisionKey(file) {
  // A case-insensitive or normalization-insensitive volume can be mounted on any host.
  return file.replace(/\/+$/, '').normalize('NFC').toUpperCase();
}

function pathsOverlap(left, right) {
  return left === right || left.startsWith(right + '/') || right.startsWith(left + '/');
}

function metadataPath(root, relative, directory = false) {
  let file = root;
  const parts = relative.split('/');
  for (let index = 0; index < parts.length; index++) {
    if (!parts[index] || parts[index] === '.' || parts[index] === '..' || parts[index].includes('\\')) {
      throw Error('Unsafe Git metadata path: ' + relative);
    }
    file = path.join(file, parts[index]);
    const info = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!info) return;
    const insideDirectory = index < parts.length - 1 || directory;
    if (info.isSymbolicLink() || !samePath(file, fs.realpathSync(file)) ||
        (insideDirectory ? !info.isDirectory() : !info.isFile() || info.nlink !== 1)) {
      throw Error('Redirected or unsupported Git metadata path: ' + relative);
    }
  }
}

function gitExecutable() {
  if (process.platform === 'win32') {
    for (const root of [process.env.ProgramW6432, process.env.ProgramFiles, process.env['ProgramFiles(x86)']]) {
      if (!root) continue;
      const git = path.join(root, 'Git', 'mingw64', 'bin', 'git.exe');
      if (fs.existsSync(git)) return git;
    }
  }
  return 'git';
}

function localDirectory(file) {
  const info = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!info) fs.mkdirSync(file);
  else if (!info.isDirectory() || info.isSymbolicLink()) throw Error('Unsafe directory: ' + file);
  if (!samePath(file, fs.realpathSync(file))) throw Error('Redirected directory: ' + file);
  return file;
}

function privateFile(file) {
  const info = fs.lstatSync(file, { throwIfNoEntry: false });
  if (info && (!info.isFile() || info.nlink !== 1 || !samePath(file, fs.realpathSync(file)))) {
    throw Error('Unsafe transaction file: ' + file);
  }
  return info;
}

function readJson(file) {
  return privateFile(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function writeJson(file, value) {
  const tmp = path.join(path.dirname(file), randomUUID() + '.tmp');
  const fd = fs.openSync(tmp, 'wx', 0o600);
  try {
    fs.writeFileSync(fd, JSON.stringify(value));
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  try { fs.renameSync(tmp, file); } finally { fs.rmSync(tmp, { force: true }); }
}

function deadOwner(owner) {
  if (owner.host !== host || owner.platform !== process.platform || !Number.isSafeInteger(owner.pid) || owner.pid <= 0) return false;
  try { process.kill(owner.pid, 0); } catch (error) { return error.code === 'ESRCH'; }
  return false;
}

export class Repository {
  constructor(root, { git = gitExecutable(), boundRoot = process.env.AUTORESEARCH_REPO } = {}) {
    if (typeof root !== 'string' || !path.isAbsolute(root)) throw Error('Pass the absolute repository/worktree root as repo');
    this.root = fs.realpathSync(root);
    if (boundRoot && !samePath(this.root, fs.realpathSync(boundRoot))) throw Error('Repository does not match AUTORESEARCH_REPO');
    this.bin = git;
    this.env = sanitizedEnv();
    this.options = [];
    const [inside, top, gitDir, common] = this.text(['rev-parse', '--is-inside-work-tree', '--show-toplevel',
      '--absolute-git-dir', '--path-format=absolute', '--git-common-dir']).split(/\r?\n/);
    if (inside !== 'true' || !samePath(this.root, fs.realpathSync(top))) {
      throw Error('repo must be the exact Git working-tree root');
    }
    const dotgit = path.join(this.root, '.git');
    const entry = fs.lstatSync(dotgit);
    if (entry.isSymbolicLink() || (!entry.isDirectory() && !entry.isFile())) throw Error('Unsafe .git entry');
    this.gitDir = gitDir;
    this.commonDir = common;
    if (entry.isFile()) {
      if (!samePath(path.dirname(this.gitDir), path.join(common, 'worktrees')) ||
          !samePath(dotgit, fs.readFileSync(path.join(this.gitDir, 'gitdir'), 'utf8').trim())) {
        throw Error('Only standard Git linked worktrees are supported');
      }
    } else if (!samePath(this.gitDir, dotgit) || !samePath(this.gitDir, common)) {
      throw Error('External Git directories are unsupported');
    }
    for (const directory of [common, this.gitDir, path.join(common, 'objects'), path.join(common, 'refs')]) {
      if (!samePath(directory, fs.realpathSync(directory))) throw Error('Redirected Git directory: ' + directory);
    }
    this.privateDir = path.join(this.gitDir, privateName);
    this.lockPath = path.join(this.privateDir, 'lock');
    this.journalPath = path.join(this.privateDir, 'transaction.json');
    this.options = ['-c', 'core.hooksPath=' + path.join(this.privateDir, 'no-hooks')];
  }

  command(args, { input, index, allow = [0], hookConfig = false } = {}) {
    const result = spawnSync(this.bin, ['--no-replace-objects', '--literal-pathspecs', '-c', 'core.fsmonitor=false',
      '-c', 'core.ignoreStat=false', '-c', 'submodule.recurse=false', '-c', 'log.showSignature=false',
      '-c', 'log.follow=false', ...(hookConfig ? [] : this.options), ...args], {
      cwd: this.root, windowsHide: true, timeout: 30_000, maxBuffer: 32 * 1024 * 1024,
      env: { ...this.env, GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '', GIT_OPTIONAL_LOCKS: '0',
        ...(index ? { GIT_INDEX_FILE: index } : {}) },
      input,
    });
    if (result.error) throw result.error;
    if (!allow.includes(result.status)) {
      throw Error('git ' + args[0] + ' failed: ' + (result.stderr.toString('utf8').trim().slice(0, 1200) || result.status));
    }
    return result;
  }

  text(args, options) { return utf8.decode(this.command(args, options).stdout).trimEnd(); }

  maybe(args) {
    const result = this.command(args, { allow: [0, 1] });
    return result.status === 0 ? utf8.decode(result.stdout).trimEnd() : null;
  }

  head() { return this.text(['rev-parse', '--verify', 'HEAD^{commit}']); }
  ref() { return this.maybe(['symbolic-ref', '--no-recurse', '-q', 'HEAD']); }

  requireDirectRef(ref) {
    if (this.maybe(['symbolic-ref', '--no-recurse', '-q', ref])) {
      throw Error('Refusing a symbolic branch ref: ' + ref);
    }
  }

  checkRefPaths(ref) {
    metadataPath(this.commonDir, ref);
    metadataPath(this.commonDir, 'logs/' + ref);
  }

  checkGitStorage() {
    const refs = this.maybe(['config', '--get', 'extensions.refStorage']);
    if (refs && refs !== 'files') throw Error('Autoresearch requires the Git files ref backend; found ' + refs);
    for (const name of ['HEAD', 'index', 'logs/HEAD']) metadataPath(this.gitDir, name);
    metadataPath(this.commonDir, 'packed-refs');
    metadataPath(this.commonDir, 'objects', true);
    for (const entry of fs.readdirSync(path.join(this.commonDir, 'objects'), { withFileTypes: true })) {
      if (entry.isSymbolicLink()) throw Error('Redirected Git storage: objects/' + entry.name);
    }
    if (fs.existsSync(path.join(this.commonDir, 'objects', 'info', 'alternates')) ||
        fs.existsSync(path.join(this.commonDir, 'objects', 'info', 'http-alternates'))) {
      throw Error('Git object alternates are unsupported');
    }
  }

  dedicatedRef() {
    const ref = this.ref();
    if (!ref?.startsWith('refs/heads/autoresearch/') || ref === 'refs/heads/autoresearch/') {
      throw Error('Use a dedicated autoresearch/<name> branch or linked worktree on that branch');
    }
    this.requireDirectRef(ref);
    return ref;
  }

  requireUnprotected(ref, declaredDefault) {
    const branch = ref.slice('refs/heads/'.length);
    const remotes = this.text(['for-each-ref', '--format=%(refname)%09%(symref)', 'refs/remotes']).split('\n');
    const discovered = remotes.flatMap((line) => {
      const [remoteHead, target] = line.split('\t');
      const prefix = remoteHead.slice(0, -4);
      if (target?.startsWith(prefix) && remoteHead.endsWith('/HEAD')) return [target.slice(prefix.length)];
      return [];
    });
    const protectedNames = [declaredDefault, this.maybe(['config', '--get', 'init.defaultBranch']), ...discovered]
      .filter(Boolean).map((name) => name.toLowerCase());
    const merge = this.maybe(['config', '--get', 'branch.' + branch + '.merge'])?.replace(/^refs\/heads\//, '');
    for (const name of [branch, merge].filter(Boolean)) {
      if (protectedNames.includes(name.toLowerCase()) || /^(main|master|trunk|release)(?:[/-]|$)/i.test(name)) {
        throw Error('Refusing a protected or default branch: ' + name);
      }
    }
  }

  safety(declaredDefault) {
    const ref = this.dedicatedRef();
    this.checkGitStorage();
    this.checkRefPaths(ref);
    this.requireUnprotected(ref, declaredDefault);
    for (const name of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-apply', 'rebase-merge', 'sequencer']) {
      if (fs.existsSync(path.join(this.gitDir, name))) throw Error('Finish the Git operation first: ' + name);
    }
    const indexFlags = this.text(['ls-files', '-v', '-z']).split('\0').filter(Boolean);
    if (indexFlags.some((entry) => /^[a-zS] /.test(entry))) throw Error('Sparse or assume-unchanged index entries are unsupported');
    this.checkFilters(indexFlags.map((entry) => entry.slice(2)));
    return ref;
  }

  checkFilters(files, { index, configured = this.maybe(['config', '--get-regexp', '^filter[.]']) !== null } = {}) {
    if (!configured || !files.length) return;
    const input = files.join('\0') + '\0';
    for (const flags of index ? [['--cached']] : [[], ['--cached']]) {
      const attrs = this.text(['check-attr', ...flags, '-z', '--stdin', 'filter'], { input, index }).split('\0');
      for (let offset = 2; offset < attrs.length; offset += 3) {
        if (attrs[offset] !== 'unspecified' && attrs[offset] !== 'unset') {
          throw Error('Git filters on tracked or planned paths are unsupported: ' + attrs[offset - 2]);
        }
      }
    }
  }

  checkCheckoutFilters(changes, after) {
    const configured = this.maybe(['config', '--get-regexp', '^filter[.]']) !== null;
    if (!configured) return;
    this.checkFilters(changes.filter(({ mode }) => mode !== '000000').map(({ file }) => file), { configured });
    if (after && changes.some(({ file }) => path.posix.basename(file) === '.gitattributes')) {
      this.withIndex(after, (index) => {
        const files = this.text(['ls-files', '-z'], { index }).split('\0').filter(Boolean);
        this.checkFilters(files, { index, configured });
      });
    }
  }

  status() {
    return this.text(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=none', '--no-renames']);
  }

  clean() {
    if (this.status()) throw Error('Working tree or index is dirty. Use a clean, committed checkpoint');
    const auto = path.join(this.root, '.auto');
    const entry = fs.lstatSync(auto, { throwIfNoEntry: false });
    if (entry && (!entry.isDirectory() || entry.isSymbolicLink() || !samePath(auto, fs.realpathSync(auto)))) {
      throw Error('.auto must be a regular directory in the worktree');
    }
  }

  blob(tree, file) {
    if (!tree) return null;
    const record = this.text(['ls-tree', '-z', tree, '--', file]);
    if (!record) return null;
    const match = /^(100644|100755) blob ([0-9a-f]+)\t/.exec(record);
    if (!match) throw Error('Expected a regular Git file: ' + file);
    return this.command(['cat-file', 'blob', match[2]]).stdout;
  }

  script(tree, file) {
    const content = this.blob(tree, file);
    const absolute = path.join(this.root, file);
    const parent = path.dirname(absolute);
    const entry = fs.lstatSync(absolute, { throwIfNoEntry: false });
    if (fs.existsSync(parent) && !samePath(parent, fs.realpathSync(parent))) throw Error('Redirected .auto directory');
    if (!content && !entry) return null;
    if (!content || !entry?.isFile() || entry.nlink !== 1 || !samePath(absolute, fs.realpathSync(absolute))) {
      throw Error('Expected a tracked, regular script: ' + file);
    }
    const actual = fs.readFileSync(absolute);
    if (!actual.equals(content) || actual.includes(13)) {
      throw Error(file + ' must match its committed bytes with LF endings; set .auto/*.sh text eol=lf');
    }
    return digest(actual);
  }

  changes(from, to) {
    const tokens = this.text(['diff-tree', '-r', '--raw', '-z', '--no-abbrev', '--no-renames', from, to, '--']).split('\0');
    const changes = [];
    for (let index = 0; index < tokens.length - 1; index += 2) {
      const [oldMode, mode, oldOid, oid] = tokens[index].split(' ');
      const file = tokens[index + 1];
      if (!safePath(file) || ![':000000', ':100644', ':100755'].includes(oldMode) ||
          !['000000', '100644', '100755'].includes(mode)) {
        throw Error('Unsupported path, symlink or submodule change: ' + file);
      }
      if (isAuto(file) && !file.startsWith('.auto/')) throw Error('Use the canonical .auto spelling');
      changes.push({ file, mode, oid, oldMode: oldMode.slice(1), oldOid });
    }
    return changes;
  }

  withIndex(base, action) {
    const index = path.join(this.privateDir, randomUUID() + '.index');
    try {
      this.command(['read-tree', base], { index });
      return action(index);
    } finally {
      fs.rmSync(index, { force: true });
    }
  }

  overlay(base, changes) {
    if (!changes.length) return this.text(['rev-parse', base + '^{tree}']);
    return this.withIndex(base, (index) => {
      const ordered = [...changes.filter(({ mode }) => mode === '000000'), ...changes.filter(({ mode }) => mode !== '000000')];
      const input = ordered.map(({ file, mode, oid }) => mode + ' ' + oid + '\t' + file + '\0').join('');
      this.command(['update-index', '-z', '--index-info'], { index, input });
      return this.text(['write-tree'], { index });
    });
  }

  logChange(text) {
    const oid = this.text(['hash-object', '-w', '--stdin'], { input: text });
    return { file: logPath, mode: '100644', oid };
  }

  commit(tree, parent, message, timestamp) {
    const date = '@' + Math.floor(timestamp / 1000) + ' +0000';
    const previous = this.env;
    this.env = { ...previous, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
    try { return this.text(['commit-tree', '--no-gpg-sign', tree, '-p', parent, '-F', '-'], { input: message + '\n' }); }
    finally { this.env = previous; }
  }

  journal() {
    if (!fs.existsSync(this.privateDir)) return null;
    if (!samePath(this.privateDir, fs.realpathSync(this.privateDir))) throw Error('Redirected transaction directory');
    return readJson(this.journalPath);
  }

  writeJournal(journal) { writeJson(this.journalPath, journal); }
  clearJournal() { fs.unlinkSync(this.journalPath); }

  rejectionFile(ref, id) {
    return path.join(this.privateDir, 'rejected-' + digest(ref + '\0' + id) + '.json');
  }

  rejection(ref, operation) {
    const receipt = readJson(this.rejectionFile(ref, operation.id));
    if (!receipt) return null;
    if (receipt.digest !== operation.digest) throw Error('request_id already belongs to different arguments or a different tool');
    return receipt.result;
  }

  recordRejection(ref, operation, result) {
    writeJson(this.rejectionFile(ref, operation.id), { digest: operation.digest, result });
  }

  async lock(action) {
    localDirectory(this.privateDir);
    if (fs.lstatSync(path.join(this.privateDir, 'no-hooks'), { throwIfNoEntry: false })) {
      throw Error('The reserved no-hooks path must be absent');
    }
    const token = randomUUID() + '.json';
    try { fs.mkdirSync(this.lockPath, { mode: 0o700 }); }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (!samePath(this.lockPath, fs.realpathSync(this.lockPath))) throw Error('Redirected transaction lock');
      const tokens = fs.readdirSync(this.lockPath);
      const previous = tokens.length === 1 && /^[\da-f-]{36}\.json$/.test(tokens[0]) && path.join(this.lockPath, tokens[0]);
      if (!previous || !deadOwner(readJson(previous) ?? {})) throw Error('An autoresearch operation holds the lock');
      try { fs.unlinkSync(previous); fs.rmdirSync(this.lockPath); fs.mkdirSync(this.lockPath, { mode: 0o700 }); }
      catch { throw Error('Another autoresearch operation is acquiring the lock'); }
    }
    const owner = path.join(this.lockPath, token);
    try {
      fs.writeFileSync(owner, JSON.stringify({ pid: process.pid, host, platform: process.platform }), { flag: 'wx', mode: 0o600 });
      return await action();
    } finally {
      fs.rmSync(owner, { force: true });
      fs.rmdirSync(this.lockPath);
    }
  }

  untracked() { return this.text(['ls-files', '--others', '-z']).split('\0').filter(Boolean); }

  checkCollisions(changes, recoverable = new Set()) {
    for (const { file } of changes) {
      const info = this.worktreeEntry(file);
      if (info && !info.isDirectory() && (!info.isFile() || info.nlink !== 1)) {
        throw Error('Unsupported worktree entry at publication path: ' + file);
      }
    }
    const writes = changes.filter(({ mode }) => mode !== '000000').map(({ file }) => [file, collisionKey(file)]);
    for (const untracked of this.untracked()) {
      if (recoverable.has(untracked)) continue;
      const name = collisionKey(untracked);
      if (writes.some(([, destination]) => pathsOverlap(name, destination))) {
        throw Error('Publication would overwrite an untracked or ignored path: ' + untracked);
      }
    }
    for (const tracked of this.text(['ls-files', '-z']).split('\0').filter(Boolean)) {
      const name = collisionKey(tracked);
      if (writes.some(([file, destination]) => pathsOverlap(name, destination) && !pathsOverlap(tracked, file))) {
        throw Error('Publication would alias a tracked path: ' + tracked);
      }
    }
  }

  worktreeEntry(file) {
    let location = this.root;
    const parts = file.split('/');
    for (let index = 0; index < parts.length; index++) {
      location = path.join(location, parts[index]);
      const info = fs.lstatSync(location, { throwIfNoEntry: false });
      if (!info) return null;
      if (info.isSymbolicLink() || !samePath(location, fs.realpathSync(location))) {
        throw Error('Redirected publication path: ' + file);
      }
      if (index < parts.length - 1) {
        if (!info.isDirectory()) return null;
      } else {
        return info;
      }
    }
  }

  worktreeChanges() {
    return this.text(['diff', '--name-only', '--no-ext-diff', '--no-textconv', '--no-renames',
      '--ignore-submodules=none', '-z', '--']).split('\0').filter(Boolean);
  }

  finishCheckout(journal, changes, worktreeChanges) {
    const allowed = new Set(changes.map(({ file }) => file));
    if (worktreeChanges.some((file) => !allowed.has(file))) {
      throw Error('Publication needs recovery. Preserve and inspect local edits before retrying');
    }
    const recoverable = new Set();
    const filemode = process.platform !== 'win32' && this.maybe(['config', '--bool', '--get', 'core.filemode']) !== 'false';
    for (const { file, mode, oid, oldMode, oldOid } of changes) {
      const info = this.worktreeEntry(file);
      const structurallyAbsent = !info || (info.isDirectory() && changes.some((entry) => entry.file.startsWith(file + '/')));
      if (structurallyAbsent) {
        if (oldMode === '000000' || mode === '000000') continue;
        throw Error('Missing tracked file during publication recovery: ' + file);
      }
      if (!info?.isFile() || info.nlink !== 1) throw Error('Unrecognized worktree path during publication recovery: ' + file);
      const actual = this.text(['hash-object', '--path=' + file, '--', file]);
      const actualMode = info.mode & 0o100 ? '100755' : '100644';
      const matches = (expectedOid, expectedMode) => actual === expectedOid && (!filemode || actualMode === expectedMode);
      if (!matches(oid, mode) && !matches(oldOid, oldMode)) {
        throw Error('Unrecognized file contents during publication recovery: ' + file);
      }
      if (oldMode === '000000' && matches(oid, mode)) recoverable.add(file);
    }
    if (this.text(['ls-files', '--others', '--exclude-standard', '-z']).split('\0')
      .some((file) => file && !recoverable.has(file))) {
      throw Error('Publication needs recovery. Preserve and inspect local edits before retrying');
    }
    this.checkCollisions(changes, recoverable);
    const paths = changes.map(({ file }) => file);
    if (paths.length) this.command(['restore', '--source=' + journal.after, '--staged', '--worktree',
      '--pathspec-from-file=-', '--pathspec-file-nul'], { input: paths.join('\0') + '\0' });
  }

  requireNoReferenceHook() {
    const hook = this.text(['rev-parse', '--git-path', 'hooks/reference-transaction'], { hookConfig: true });
    const absolute = path.resolve(this.root, hook);
    if (fs.existsSync(absolute) || fs.existsSync(absolute + '.exe')) {
      throw Error('This repository configures a reference-transaction hook; autoresearch cannot publish here');
    }
  }

  publish(journal) {
    const { before, after, ref, creates = [] } = journal;
    if (![before, after, ...creates.map((item) => item.oid)].every((oid) =>
      typeof oid === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(oid)) ||
      creates.some(({ ref: name }) => !/^refs\/heads\/autoresearch-review\/[a-z0-9][a-z0-9/-]*$/.test(name))) {
      throw Error('Invalid autoresearch publication journal');
    }
    if (this.ref() !== ref) throw Error('Switch back to the session branch before recovery');
    this.checkGitStorage();
    this.checkRefPaths(ref);
    const head = this.head();
    if (head !== before && head !== after) throw Error('HEAD changed during experiment publication');
    this.requireNoReferenceHook();
    this.requireDirectRef(ref);
    const reviewRefUpdates = creates.map(({ ref: destination, oid }) => {
      this.checkRefPaths(destination);
      this.requireDirectRef(destination);
      const current = this.maybe(['rev-parse', '--verify', '--quiet', destination]);
      if (current && current !== oid) throw Error('A review branch changed during publication: ' + destination);
      return (current ? 'verify ' : 'create ') + destination + ' ' + oid;
    });
    if (head === after) {
      this.clean();
    } else {
      const fromTree = this.text(['rev-parse', before + '^{tree}']);
      const toTree = this.text(['rev-parse', after + '^{tree}']);
      const indexTree = this.text(['write-tree']);
      const unstaged = this.worktreeChanges();
      if ((indexTree !== fromTree && indexTree !== toTree) || (indexTree === toTree && unstaged.length)) {
        throw Error('Publication needs recovery. Preserve and inspect local edits before retrying');
      }
      if (indexTree !== toTree) {
        const changes = this.changes(before, after);
        this.checkCheckoutFilters(changes, after);
        if (journal.phase === 'applying') {
          this.finishCheckout(journal, changes, unstaged);
        } else {
          if (unstaged.length || this.text(['ls-files', '--others', '--exclude-standard', '-z'])) {
            throw Error('Publication needs recovery. Preserve and inspect local edits before retrying');
          }
          this.checkCollisions(changes);
          this.command(['update-index', '--refresh']);
          this.writeJournal({ ...journal, phase: 'applying' });
          this.command(['read-tree', '-m', '-u', before, after]);
        }
      }
    }
    if (this.ref() !== ref) throw Error('The checked-out branch changed during publication');
    if (head !== after || reviewRefUpdates.some((command) => command.startsWith('create '))) {
      const update = head === after ? 'verify ' + ref + ' ' + after : 'update ' + ref + ' ' + after + ' ' + before;
      const commands = ['start', ...[update, ...reviewRefUpdates].flatMap((command) => ['option no-deref', command]),
        'prepare', 'commit'];
      this.command(['update-ref', '--stdin'], { input: commands.join('\n') + '\n' });
    }
    this.clearJournal();
  }
}
