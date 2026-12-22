// tools/bundle.mjs: puts game/src and game/rules (~70 ES modules) into one file,
// game/dist/game.js, for the published game: one request instead of a
// module waterfall that a slow phone line pays for in round trips. No npm,
// no installs: plain Node.
//
//   node tools/bundle.mjs           write game/dist/game.js
//   node tools/bundle.mjs --check   exit 1 if game/dist/game.js is out of date
//
// Each module becomes a function in a small registry, run in the order ES
// modules run (a module's imports first, depth first). Its exports are
// getters on an object made before it runs, so a cycle (render/sprites.js
// <-> fx/treat.js) sees the other side's function declarations, as with real
// modules. Imports become `const { a, b: c } = __req('x.js')`: a copy, not a
// live binding, which is fine because no module reassigns an export (`export
// let` is refused below). Anything the bundler doesn't understand stops the
// build: the source stays the truth; dev keeps loading src/ unbundled
// (index.html picks dist/ only when it's not running locally, or with ?bundle).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GAME = join(ROOT, 'game');
const ENTRY = 'src/main.js';
const OUT = join(GAME, 'dist', 'game.js');

const IMPORT_RE = /^import\s+(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s+as\s+([\w$]+))?\s*from\s*'([^']+)';?[ \t]*$/gm;
const BARE_IMPORT_RE = /^import\s+'([^']+)';?[ \t]*$/gm;

function fail(msg) { throw new Error(`bundle: ${msg}`); }

function parse(path) {
  const src = readFileSync(join(GAME, path), 'utf8');
  const deps = [];       // { path, names: [[imported, local]], ns, def }
  const exports = new Map(); // exported name -> local expression
  const fns = new Set(); // names declared with `export function` (hoisted)
  const at = (spec) => posix.normalize(posix.join(posix.dirname(path), spec));
  let body = src;
  const nImports = (src.match(/^import[\s{'*]/gm) || []).length;
  let seen = 0;
  body = body.replace(IMPORT_RE, (m, def, list, ns, spec) => {
    seen++;
    const d = { path: at(spec), names: [], ns: ns || null, def: def || null };
    if (list) for (const part of list.split(',').map((x) => x.trim()).filter(Boolean)) {
      const [a, b] = part.split(/\s+as\s+/);
      d.names.push([a.trim(), (b || a).trim()]);
    }
    deps.push(d);
    const lines = [];
    const req = `__req(${JSON.stringify(d.path)})`;
    if (ns) lines.push(`const ${ns} = ${req};`);
    const pick = [...(def ? [['default', def]] : []), ...d.names];
    if (pick.length) lines.push(`const { ${pick.map(([a, b]) => (a === b ? a : `${a}: ${b}`)).join(', ')} } = ${req};`);
    if (!ns && !pick.length) lines.push(`${req};`);
    // keep the line count (stack traces point near the source line)
    return lines.join(' ') + '\n'.repeat((m.match(/\n/g) || []).length);
  });
  body = body.replace(BARE_IMPORT_RE, (m, spec) => {
    seen++;
    const d = { path: at(spec), names: [], ns: null, def: null };
    deps.push(d);
    return `__req(${JSON.stringify(d.path)});`;
  });
  if (seen !== nImports) fail(`${path}: ${nImports - seen} import statement(s) it can't read`);
  if (/\bimport\s*\(|import\.meta/.test(body)) fail(`${path}: dynamic import() / import.meta isn't supported`);
  if (/^export\s+(let|var)\b/m.test(body)) fail(`${path}: export let/var (a live binding) isn't supported`);
  body = body.replace(/^export\s+((?:async\s+)?function\s*\*?\s*)([\w$]+)/gm, (m, kw, name) => { exports.set(name, name); fns.add(name); return kw + name; });
  body = body.replace(/^export\s+(const|class)\s+([\w$]+)/gm, (m, kw, name) => { exports.set(name, name); return `${kw} ${name}`; });
  body = body.replace(/^export\s+default\s+/gm, () => { if (exports.has('default')) fail(`${path}: two default exports`); exports.set('default', '__default'); return 'const __default = '; });
  body = body.replace(/^export\s*\{([^}]*)\};?/gm, (m, list) => {
    for (const part of list.split(',').map((x) => x.trim()).filter(Boolean)) {
      const [a, b] = part.split(/\s+as\s+/);
      exports.set((b || a).trim(), a.trim());
    }
    return '';
  });
  if (/^export\b/m.test(body)) fail(`${path}: an export it can't read: ${body.match(/^export.*$/m)[0]}`);
  return { path, body, deps, exports, fns };
}

export function build() {
  const mods = new Map();
  const order = [];
  const state = new Map(); // path -> 'running' | 'done'
  const backEdges = [];
  function visit(path) {
    if (state.get(path) === 'done') return;
    if (state.get(path) === 'running') return;
    if (!existsSync(join(GAME, path))) fail(`missing module ${path}`);
    state.set(path, 'running');
    const m = parse(path);
    mods.set(path, m);
    for (const d of m.deps) {
      if (state.get(d.path) === 'running') backEdges.push([path, d]);
      visit(d.path);
    }
    state.set(path, 'done');
    order.push(path);
  }
  visit(ENTRY);
  // Every imported name must be exported by its module.
  for (const m of mods.values()) for (const d of m.deps) {
    const t = mods.get(d.path);
    for (const [a] of [...d.names, ...(d.def ? [['default']] : [])]) if (!t.exports.has(a)) fail(`${m.path} imports ${a} from ${d.path}, which doesn't export it`);
  }
  // In a cycle, the module reached second runs while the first is half done:
  // only its hoisted function declarations exist yet, so only those may be imported.
  for (const [from, d] of backEdges) {
    const t = mods.get(d.path);
    for (const [a] of d.names) if (!t.fns.has(a)) fail(`cycle ${from} -> ${d.path}: ${a} isn't a function declaration (not ready yet when imported)`);
    if (d.ns || d.def) fail(`cycle ${from} -> ${d.path}: only named function imports are allowed in a cycle`);
  }
  const parts = [
    '// game/dist/game.js: GENERATED by tools/bundle.mjs from game/src and game/rules (do not edit; run `node tools/bundle.mjs`).',
    `// ${order.length} modules, in the order they run.`,
    'const __defs = new Map(), __cache = new Map();',
    'function __req(p) {',
    '  if (__cache.has(p)) return __cache.get(p);',
    '  const ex = {}; __cache.set(p, ex);',
    '  __defs.get(p)(ex);',
    '  return ex;',
    '}',
  ];
  for (const p of order) {
    const m = mods.get(p);
    const getters = [...m.exports].map(([name, local]) => `${JSON.stringify(name)}: { get: () => ${local}, enumerable: true }`).join(', ');
    parts.push(`\n// ── ${p} ──`);
    parts.push(`__defs.set(${JSON.stringify(p)}, (__exports) => {`);
    if (getters) parts.push(`Object.defineProperties(__exports, { ${getters} });`);
    parts.push(m.body.replace(/\s+$/, ''));
    parts.push('});');
  }
  parts.push(`\n__req(${JSON.stringify(ENTRY)});\n`);
  return { code: parts.join('\n'), modules: order.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { code, modules } = build();
  if (process.argv.includes('--check')) {
    const now = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
    if (now !== code) { console.log(`${relative(ROOT, OUT)} is out of date: run node tools/bundle.mjs`); process.exit(1); }
    console.log(`${relative(ROOT, OUT)} is up to date (${modules} modules)`);
  } else {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, code);
    console.log(`wrote ${relative(ROOT, OUT)}: ${modules} modules, ${(code.length / 1024).toFixed(0)} KB`);
  }
}
