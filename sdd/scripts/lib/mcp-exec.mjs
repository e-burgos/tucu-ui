import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';

export const DEFAULT_TIMEOUT_SECONDS = 120;
export const KILL_GRACE_MS = 2000;
const MAX_BUFFER_BYTES = 16 * 1024 * 1024;
const IS_WINDOWS = process.platform === 'win32';

function signalGroup(pid, signal) {
  try {
    process.kill(-pid, signal);
  } catch {
    return;
  }
}

function killTree(child, signal) {
  if (child.pid === undefined) return;
  if (IS_WINDOWS) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    return;
  }
  signalGroup(child.pid, signal);
}

function createCollector() {
  const chunks = [];
  let size = 0;
  return {
    add(chunk) {
      if (size >= MAX_BUFFER_BYTES) return;
      chunks.push(chunk);
      size += chunk.length;
    },
    text: () => Buffer.concat(chunks).toString('utf8'),
  };
}

function stopReason(stop, timeoutSeconds) {
  if (stop === 'timeout') return `timed out after ${timeoutSeconds} s and was stopped`;
  if (stop === 'cancel') return 'cancelled and was stopped';
  return null;
}

function settle({ stop, timeoutSeconds, code, signal, error, stdout, stderr }) {
  const base = { stdout, stderr, stopped: stop };
  const reason = stopReason(stop, timeoutSeconds);
  if (reason) return { ...base, exitCode: null, failure: reason };
  if (error) return { ...base, exitCode: null, failure: error.message };
  if (signal) return { ...base, exitCode: null, failure: `killed by ${signal}` };
  return { ...base, exitCode: code, failure: null };
}

function superviseChild(child, { timeoutSeconds, signal: abortSignal }, finish) {
  let stop = null;
  let escalation = null;
  const halt = (reason) => {
    if (stop !== null) return;
    stop = reason;
    killTree(child, 'SIGTERM');
    escalation = setTimeout(() => killTree(child, 'SIGKILL'), KILL_GRACE_MS);
  };
  const timer = setTimeout(() => halt('timeout'), timeoutSeconds * 1000);
  const onAbort = () => halt('cancel');
  abortSignal?.addEventListener('abort', onAbort, { once: true });
  if (abortSignal?.aborted) onAbort();
  return (outcome) => {
    clearTimeout(timer);
    abortSignal?.removeEventListener('abort', onAbort);
    if (stop !== null) killTree(child, 'SIGKILL');
    clearTimeout(escalation);
    finish({ ...outcome, stop });
  };
}

export function runProcess(file, argv, { cwd, timeoutSeconds = DEFAULT_TIMEOUT_SECONDS, env = process.env, signal } = {}) {
  return new Promise((resolve) => {
    const stdout = createCollector();
    const stderr = createCollector();
    let child;
    try {
      child = spawn(file, argv, { cwd, env: { ...env, NO_COLOR: '1' }, detached: true, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      resolve({ stdout: '', stderr: '', exitCode: null, failure: error.message, stopped: null });
      return;
    }
    let done = false;
    const end = superviseChild(child, { timeoutSeconds, signal }, (outcome) => {
      resolve(settle({ ...outcome, timeoutSeconds, stdout: stdout.text(), stderr: stderr.text() }));
    });
    const finishOnce = (outcome) => {
      if (done) return;
      done = true;
      end(outcome);
    };
    child.stdout.on('data', stdout.add);
    child.stderr.on('data', stderr.add);
    child.on('error', (error) => finishOnce({ error }));
    child.on('close', (code, exitSignal) => finishOnce({ code, signal: exitSignal }));
  });
}

export const kitScriptPath = (root, script) => join(root, 'sdd', 'scripts', script);

export const runKitScript = (root, script, argv, options = {}) =>
  runProcess(process.execPath, [kitScriptPath(root, script), ...argv], { cwd: root, ...options });

export const runGit = (root, argv, options = {}) => runProcess('git', ['-C', root, ...argv], { cwd: root, ...options });
