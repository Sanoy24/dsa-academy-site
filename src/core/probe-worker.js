// Environment-check worker: proves workers load from published files.
self.onmessage = (e) => self.postMessage(e.data * 2);
