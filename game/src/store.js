// store.js: the browser's own storage, as online play keeps things in it. A
// browser can refuse it (cookies and site data blocked): even reading
// `sessionStorage` throws then. What can't be stored is kept in memory instead,
// so everything works for as long as the page is open, and only a reload forgets.

export function createStore(name) {
  let real = null;
  try { real = globalThis[name]; real.getItem('x'); } catch { real = null; }
  const memory = new Map();
  return {
    getItem(k) { if (memory.has(k)) return memory.get(k); try { return real ? real.getItem(k) : null; } catch { return null; } },
    setItem(k, v) { try { if (real) { real.setItem(k, String(v)); memory.delete(k); return; } } catch {} memory.set(k, String(v)); },
    removeItem(k) { memory.delete(k); try { real?.removeItem(k); } catch {} },
  };
}
