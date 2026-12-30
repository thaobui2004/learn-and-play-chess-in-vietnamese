import { runTask } from './tasks.js';

self.onmessage = ({ data }) => self.postMessage({ id: data.id, result: runTask(data) });
self.postMessage({ ready: true });
