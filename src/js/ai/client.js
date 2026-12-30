// Runs AI tasks in a Web Worker and falls back to the main thread without one.
import { runTask } from './tasks.js';

let worker = null;
let sequence = 0;
let generation = 0;
const waiting = new Map();

function runLocally(message) {
  setTimeout(() => {
    const callback = waiting.get(message.id);
    waiting.delete(message.id);
    callback?.(runTask(message));
  }, 30);
}

export function startWorker() {
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.ready) return;
      const callback = waiting.get(data.id);
      waiting.delete(data.id);
      callback?.(data.result);
    };
    worker.onerror = () => {
      worker = null;
      for (const callback of waiting.values()) runLocally(callback.message);
    };
  } catch {
    worker = null;
  }
}

/** Sends a task to the AI. The promise never settles if the task is cancelled. */
export function ask(task) {
  const message = { ...task, id: ++sequence };
  const requestedIn = generation;
  return new Promise((resolve) => {
    const callback = (result) => {
      if (requestedIn === generation) resolve(result);
    };
    callback.message = message;
    waiting.set(message.id, callback);
    if (worker) worker.postMessage(message);
    else runLocally(message);
  });
}

/** Drops all work in progress, for example after an undo or a screen change. */
export function cancel() {
  generation++;
  if (waiting.size && worker) {
    worker.terminate();
    startWorker();
  }
  waiting.clear();
}
