import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Node 25 defines its own experimental `localStorage`, which hides the jsdom
// one unless Node is started with --localstorage-file. Fall back to an
// in-memory Storage so code that reads localStorage behaves as in a browser.
function createMemoryStorage() {
  const store = new Map()
  return {
    get length() {
      return store.size
    },
    key: (index) => [...store.keys()][index] ?? null,
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  }
}

let storageWorks = false
try {
  storageWorks = typeof window.localStorage?.getItem === 'function'
} catch {
  storageWorks = false
}
if (!storageWorks) {
  const storage = createMemoryStorage()
  for (const target of new Set([globalThis, window])) {
    Object.defineProperty(target, 'localStorage', { configurable: true, value: storage })
  }
}

// Vitest runs without globals here, so Testing Library cannot register its
// automatic cleanup. Without this, DOM from one test leaks into the next.
afterEach(() => cleanup())

