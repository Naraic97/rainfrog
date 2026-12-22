// The slate: a tiny sealed place where he can write instructions for a machine that does exactly what they say.
// It is a small JavaScript-like language run by an interpreter written here, not by the browser or the server's own JavaScript, so a
// program can never touch the network, the page, a secret or the clock. It can only loop, think in numbers and words, print, draw dots on a
// 16 by 16 grid, make a few notes, and read a handful of facts about the island. Every run is limited in steps, time, depth and output.
// What he learns here (variables, loops, functions, lists, mistakes and fixing them) carries straight over to real JavaScript.

export const MAX_STEPS = 40_000;
export const MAX_MS = 200;
export const MAX_DEPTH = 40;
export const MAX_LINES = 40;
export const MAX_CODE = 2500;
export const MAX_FILES = 8;
const MAX_ARRAY = 3000, MAX_STR = 4000, GRID = 16;

class LabError extends Error { constructor(msg, line) { super(msg); this.line = line; } }
class Stop { constructor(kind, value) { this.kind = kind; this.value = value; } }
class Native { constructor(fn) { this.fn = fn; } }
class Closure { constructor(params, body, scope, name) { this.params = params; this.body = body; this.scope = scope; this.name = name; } }
const isFn = (v) => v instanceof Native || v instanceof Closure;

// ---------- reading the program ----------
const KEYWORDS = new Set(['let', 'const', 'var', 'function', 'return', 'if', 'else', 'while', 'for', 'of', 'break', 'continue', 'true', 'false', 'null']);
const OPS = ['===', '!==', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '++', '--', '=>', '+', '-', '*', '/', '%', '<', '>', '=', '!', '?', ':', '(', ')', '{', '}', '[', ']', ',', ';', '.'];

export function tokenize(src) {
  const t = []; let i = 0, line = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i; while (j < n && /[0-9.]/.test(src[j])) j++;
      const v = Number(src.slice(i, j));
      if (Number.isNaN(v)) throw new LabError(`that number does not make sense: ${src.slice(i, j)}`, line);
      t.push({ k: 'num', v, line }); i = j; continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, s = '';
      while (j < n && src[j] !== c) {
        if (src[j] === '\\') { const e = src[j + 1]; s += e === 'n' ? '\n' : e === 't' ? '\t' : e; j += 2; continue; }
        if (src[j] === '\n' && c !== '`') throw new LabError('a piece of text was not closed', line);
        if (src[j] === '\n') line++;
        s += src[j]; j++;
      }
      if (j >= n) throw new LabError('a piece of text was not closed', line);
      t.push({ k: 'str', v: s.slice(0, MAX_STR), line }); i = j + 1; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i; while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const w = src.slice(i, j);
      t.push(KEYWORDS.has(w) ? { k: 'kw', v: w, line } : { k: 'id', v: w, line }); i = j; continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new LabError(`I do not know this mark: ${c}`, line);
    t.push({ k: 'op', v: op, line }); i += op.length;
  }
  t.push({ k: 'eof', line });
  return t;
}

const BINARY = { '||': 1, '&&': 2, '==': 3, '!=': 3, '===': 3, '!==': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 };

export function parse(src) {
  const toks = tokenize(src);
  let p = 0;
  const peek = (o = 0) => toks[Math.min(p + o, toks.length - 1)];
  const isOp = (v, o = 0) => peek(o).k === 'op' && peek(o).v === v;
  const isKw = (v) => peek().k === 'kw' && peek().v === v;
  const fail = (msg, tok = peek()) => { throw new LabError(msg, tok.line); };
  const show = (tok) => (tok.k === 'eof' ? 'the end' : `"${tok.v}"`);
  const eat = (v) => { if (!isOp(v)) fail(`I expected "${v}" but found ${show(peek())}`); return toks[p++]; };
  const ident = () => { const t = peek(); if (t.k !== 'id') fail(`I expected a name but found ${show(t)}`); p++; return t.v; };

  function block() { eat('{'); const body = []; while (!isOp('}')) { if (peek().k === 'eof') fail('a { was never closed'); body.push(statement()); } eat('}'); return body; }
  function body() { return isOp('{') ? block() : [statement()]; }

  function statement() {
    const t = peek(), line = t.line;
    if (isOp(';')) { p++; return { t: 'empty', line }; }
    if (t.k === 'kw') {
      if (t.v === 'let' || t.v === 'const' || t.v === 'var') {
        p++; const name = ident(); let init = null;
        if (isOp('=')) { p++; init = expr(); }
        if (isOp(';')) p++;
        return { t: 'let', name, init, konst: t.v === 'const', line };
      }
      if (t.v === 'function') {
        p++; const name = ident(); const params = paramList(); const b = block();
        return { t: 'let', name, init: { t: 'fn', name, params, body: b, line }, konst: false, line };
      }
      if (t.v === 'return') { p++; let e = null; if (!isOp(';') && !isOp('}') && peek().k !== 'eof' && peek().line === line) e = expr(); if (isOp(';')) p++; return { t: 'return', e, line }; }
      if (t.v === 'if') {
        p++; eat('('); const c = expr(); eat(')'); const a = body(); let b = null;
        if (isKw('else')) { p++; b = isKw('if') ? [statement()] : body(); }
        return { t: 'if', c, a, b, line };
      }
      if (t.v === 'while') { p++; eat('('); const c = expr(); eat(')'); return { t: 'while', c, body: body(), line }; }
      if (t.v === 'for') {
        p++; eat('(');
        if ((isKw('let') || isKw('const') || isKw('var')) && peek(1).k === 'id' && peek(2).k === 'kw' && peek(2).v === 'of') {
          p++; const name = ident(); p++; const list = expr(); eat(')');
          return { t: 'forof', name, list, body: body(), line };
        }
        let init = null, c = null, upd = null;
        if (!isOp(';')) init = statement(); else p++;
        if (!isOp(';')) c = expr(); eat(';');
        if (!isOp(')')) upd = expr(); eat(')');
        return { t: 'for', init, c, upd, body: body(), line };
      }
      if (t.v === 'break') { p++; if (isOp(';')) p++; return { t: 'break', line }; }
      if (t.v === 'continue') { p++; if (isOp(';')) p++; return { t: 'continue', line }; }
    }
    const e = expr();
    if (isOp(';')) p++;
    return { t: 'expr', e, line };
  }

  function paramList() { eat('('); const ps = []; while (!isOp(')')) { ps.push(ident()); if (isOp(',')) p++; else break; } eat(')'); return ps; }

  function isArrowAhead() {
    if (peek().k === 'id' && isOp('=>', 1)) return true;
    if (!isOp('(')) return false;
    let d = 0, q = 0;
    for (;; q++) {
      const t = peek(q);
      if (t.k === 'eof') return false;
      if (t.k === 'op' && t.v === '(') d++;
      if (t.k === 'op' && t.v === ')') { d--; if (d === 0) return peek(q + 1).k === 'op' && peek(q + 1).v === '=>'; }
    }
  }

  function expr() {
    const line = peek().line;
    if (isArrowAhead()) {
      let params;
      if (peek().k === 'id') params = [ident()]; else params = paramList();
      eat('=>');
      if (isOp('{')) return { t: 'fn', name: 'arrow', params, body: block(), line };
      return { t: 'fn', name: 'arrow', params, body: [{ t: 'return', e: expr(), line }], line };
    }
    const left = ternary();
    const t = peek();
    if (t.k === 'op' && ['=', '+=', '-=', '*=', '/='].includes(t.v)) {
      if (!['var', 'member', 'index'].includes(left.t)) fail('you can only put a value into a name, or a place in a list or thing', t);
      p++; const right = expr();
      return { t: 'assign', op: t.v, target: left, right, line: t.line };
    }
    return left;
  }

  function ternary() {
    const c = binary(1);
    if (isOp('?')) { const line = peek().line; p++; const a = expr(); eat(':'); const b = expr(); return { t: 'cond', c, a, b, line }; }
    return c;
  }

  function binary(min) {
    let left = unary();
    for (;;) {
      const t = peek(); const prec = t.k === 'op' ? BINARY[t.v] : undefined;
      if (!prec || prec < min) return left;
      p++; const right = binary(prec + 1);
      left = { t: 'bin', op: t.v, left, right, line: t.line };
    }
  }

  function unary() {
    const t = peek();
    if (t.k === 'op' && (t.v === '!' || t.v === '-' || t.v === '+')) { p++; return { t: 'un', op: t.v, e: unary(), line: t.line }; }
    return postfix();
  }

  function postfix() {
    let e = primary();
    for (;;) {
      const t = peek();
      if (isOp('(')) { p++; const args = []; while (!isOp(')')) { args.push(expr()); if (isOp(',')) p++; else break; } eat(')'); e = { t: 'call', callee: e, args, line: t.line }; continue; }
      if (isOp('.')) { p++; const n = peek(); if (n.k !== 'id' && n.k !== 'kw') fail('I expected a name after the dot'); p++; e = { t: 'member', obj: e, name: n.v, line: t.line }; continue; }
      if (isOp('[')) { p++; const i = expr(); eat(']'); e = { t: 'index', obj: e, i, line: t.line }; continue; }
      if ((isOp('++') || isOp('--')) && ['var', 'member', 'index'].includes(e.t)) { p++; e = { t: 'post', op: t.v, target: e, line: t.line }; continue; }
      return e;
    }
  }

  function primary() {
    const t = peek();
    if (t.k === 'num') { p++; return { t: 'lit', v: t.v, line: t.line }; }
    if (t.k === 'str') { p++; return { t: 'lit', v: t.v, line: t.line }; }
    if (t.k === 'kw' && (t.v === 'true' || t.v === 'false' || t.v === 'null')) { p++; return { t: 'lit', v: t.v === 'null' ? null : t.v === 'true', line: t.line }; }
    if (t.k === 'kw' && t.v === 'function') { p++; const name = peek().k === 'id' ? ident() : 'function'; const params = paramList(); return { t: 'fn', name, params, body: block(), line: t.line }; }
    if (t.k === 'id') { p++; return { t: 'var', name: t.v, line: t.line }; }
    if (isOp('(')) { p++; const e = expr(); eat(')'); return e; }
    if (isOp('[')) { p++; const items = []; while (!isOp(']')) { items.push(expr()); if (isOp(',')) p++; else break; } eat(']'); return { t: 'array', items, line: t.line }; }
    if (isOp('{')) {
      p++; const props = [];
      while (!isOp('}')) {
        const k = peek(); if (k.k !== 'id' && k.k !== 'str' && k.k !== 'num' && k.k !== 'kw') fail('I expected a name for this part'); p++;
        if (isOp(':')) { p++; props.push([String(k.v), expr()]); } else props.push([String(k.v), { t: 'var', name: String(k.v), line: k.line }]);
        if (isOp(',')) p++; else break;
      }
      eat('}'); return { t: 'object', props, line: t.line };
    }
    fail(`I did not expect ${show(t)} here`);
  }

  const prog = [];
  while (peek().k !== 'eof') prog.push(statement());
  return prog;
}

// ---------- running it ----------
class Scope {
  constructor(parent) { this.vars = new Map(); this.parent = parent; }
  find(name) { for (let s = this; s; s = s.parent) if (s.vars.has(name)) return s; return null; }
}

const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
const typeName = (v) => (v === null ? 'nothing' : Array.isArray(v) ? 'a list' : isFn(v) ? 'a function' : typeof v === 'object' ? 'a thing' : typeof v === 'string' ? 'text' : typeof v === 'number' ? 'a number' : typeof v === 'boolean' ? 'true or false' : 'nothing');

export function fmt(v, depth = 0) {
  if (v === null || v === undefined) return 'nothing';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  if (typeof v === 'string') return depth ? JSON.stringify(v) : v;
  if (typeof v === 'boolean') return String(v);
  if (isFn(v)) return '[a function]';
  if (depth >= 3) return '…';
  if (Array.isArray(v)) return `[${v.slice(0, 30).map((x) => fmt(x, depth + 1)).join(', ')}${v.length > 30 ? ', …' : ''}]`;
  return `{${Object.keys(v).slice(0, 20).map((k) => `${k}: ${fmt(v[k], depth + 1)}`).join(', ')}}`;
}

// what a program keeps from one run to the next: plain numbers, words, lists and things, and not much of it
export const MAX_KEPT = 1500;
export function plainCopy(v, depth = 0, left = { n: 300 }) {
  if ((left.n -= 1) < 0 || depth > 4) return null;
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') return v.slice(0, 400);
  if (Array.isArray(v)) return v.slice(-100).map((x) => plainCopy(x, depth + 1, left));
  if (typeof v !== 'object' || Object.getPrototypeOf(v) !== null && Object.getPrototypeOf(v) !== Object.prototype) return null;
  const o = Object.create(null); for (const k of Object.keys(v).slice(0, 60)) if (!FORBIDDEN.has(k)) o[k] = plainCopy(v[k], depth + 1, left); return o;
}
export function run(code, ctx = {}, seed = Math.floor(Math.random() * 2 ** 31), before = null) {
  const out = [], dots = new Set(), notes = [];
  let steps = 0, depth = 0;
  const started = Date.now();
  let rng = seed >>> 0 || 1;
  const rand = () => { rng = (rng + 0x6D2B79F5) >>> 0; let x = rng; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const err = (msg, line) => { throw new LabError(msg, line); };
  const tick = (line) => {
    if (++steps > MAX_STEPS) err('it ran for too long and was stopped. Is a loop never ending?', line);
    if ((steps & 255) === 0 && Date.now() - started > MAX_MS) err('it ran for too long and was stopped', line);
  };
  const obj = (o = {}) => Object.assign(Object.create(null), o);
  const num = (v, what, line) => { if (typeof v !== 'number') err(`${what} needs a number, but got ${typeName(v)}`, line); return v; };

  const callFn = (f, args, line) => {
    tick(line);
    if (f instanceof Native) return f.fn(args, line);
    if (!(f instanceof Closure)) err(`${typeName(f)} cannot be called like a function`, line);
    if (++depth > MAX_DEPTH) err('a function kept calling itself too deeply and was stopped', line);
    const sc = new Scope(f.scope);
    f.params.forEach((n, i) => sc.vars.set(n, { v: args[i] === undefined ? null : args[i], k: false }));
    try { execBlock(f.body, sc); } catch (s) { if (s instanceof Stop && s.kind === 'return') return s.value; throw s; } finally { depth--; }
    return null;
  };

  const arrayMethods = {
    push: (a, args, line) => { if (a.length + args.length > MAX_ARRAY) err('that list is getting too long', line); a.push(...args); return a.length; },
    pop: (a) => (a.length ? a.pop() : null),
    join: (a, args) => a.map((x) => fmt(x)).join(args[0] === undefined ? ',' : String(args[0])).slice(0, MAX_STR),
    slice: (a, args) => a.slice(args[0], args[1]),
    indexOf: (a, args) => a.indexOf(args[0]),
    includes: (a, args) => a.includes(args[0]),
    reverse: (a) => a.reverse(),
    sort: (a, args, line) => { const f = args[0]; if (f) return a.sort((x, y) => num(callFn(f, [x, y], line), 'a sorting function', line)); return a.sort((x, y) => (typeof x === 'number' && typeof y === 'number' ? x - y : fmt(x) < fmt(y) ? -1 : 1)); },
    map: (a, args, line) => a.map((x, i) => callFn(args[0], [x, i], line)),
    filter: (a, args, line) => a.filter((x, i) => truthy(callFn(args[0], [x, i], line))),
    forEach: (a, args, line) => { a.forEach((x, i) => callFn(args[0], [x, i], line)); return null; },
    find: (a, args, line) => { const r = a.find((x, i) => truthy(callFn(args[0], [x, i], line))); return r === undefined ? null : r; },
    some: (a, args, line) => a.some((x, i) => truthy(callFn(args[0], [x, i], line))),
    every: (a, args, line) => a.every((x, i) => truthy(callFn(args[0], [x, i], line))),
    reduce: (a, args, line) => { let acc = args[1]; let i = 0; if (acc === undefined) { if (!a.length) err('reduce of an empty list needs a start value', line); acc = a[0]; i = 1; } for (; i < a.length; i++) acc = callFn(args[0], [acc, a[i], i], line); return acc; },
  };
  const stringMethods = {
    toUpperCase: (s) => s.toUpperCase(), toLowerCase: (s) => s.toLowerCase(), trim: (s) => s.trim(),
    slice: (s, args) => s.slice(args[0], args[1]), indexOf: (s, args) => s.indexOf(String(args[0])), includes: (s, args) => s.includes(String(args[0])),
    startsWith: (s, args) => s.startsWith(String(args[0])), split: (s, args) => s.split(args[0] === undefined ? '' : String(args[0])).slice(0, MAX_ARRAY),
    charAt: (s, args) => s.charAt(args[0] || 0), repeat: (s, args, line) => { const n = Math.max(0, Math.floor(args[0] || 0)); if (s.length * n > MAX_STR) err('that text would be too long', line); return s.repeat(n); },
  };
  const truthy = (v) => !(v === false || v === null || v === undefined || v === 0 || v === '');

  const getMember = (o, name, line) => {
    if (FORBIDDEN.has(name)) err(`"${name}" is not something you can reach`, line);
    if (Array.isArray(o)) {
      if (name === 'length') return o.length;
      if (Object.prototype.hasOwnProperty.call(arrayMethods, name)) return new Native((args, l) => arrayMethods[name](o, args, l));
    } else if (typeof o === 'string') {
      if (name === 'length') return o.length;
      if (Object.prototype.hasOwnProperty.call(stringMethods, name)) return new Native((args, l) => stringMethods[name](o, args, l));
    } else if (typeof o === 'number') {
      if (name === 'toFixed') return new Native((args) => o.toFixed(Math.max(0, Math.min(6, args[0] || 0))));
    } else if (o && typeof o === 'object' && !isFn(o)) {
      const v = o[name]; return v === undefined ? null : v;
    }
    err(`${typeName(o)} has nothing called ${name}`, line);
  };
  const getIndex = (o, i, line) => {
    if (Array.isArray(o) || typeof o === 'string') { const n = num(i, 'a place in a list', line); const v = o[Math.floor(n)]; return v === undefined ? null : v; }
    if (o && typeof o === 'object' && !isFn(o)) { const k = String(i); if (FORBIDDEN.has(k)) err(`"${k}" is not something you can reach`, line); const v = o[k]; return v === undefined ? null : v; }
    return err(`${typeName(o)} cannot be looked into with [ ]`, line);
  };
  const setIndex = (o, i, v, line) => {
    if (Array.isArray(o)) { const n = Math.floor(num(i, 'a place in a list', line)); if (n < 0 || n >= MAX_ARRAY) err('that place is outside the list', line); o[n] = v; return; }
    if (o && typeof o === 'object' && !isFn(o)) { const k = String(i); if (FORBIDDEN.has(k)) err(`"${k}" is not something you can change`, line); o[k] = v; return; }
    err(`${typeName(o)} cannot be changed like that`, line);
  };

  const g = new Scope(null);
  const def = (name, v) => g.vars.set(name, { v, k: true });
  def('print', new Native((args) => { if (out.length < MAX_LINES) out.push(args.map((x) => fmt(x)).join(' ').slice(0, 160)); return null; }));
  def('len', new Native((args, l) => { const v = args[0]; if (Array.isArray(v) || typeof v === 'string') return v.length; if (v && typeof v === 'object') return Object.keys(v).length; return err(`len needs a list, text or thing, not ${typeName(v)}`, l); }));
  def('str', new Native((args) => fmt(args[0]).slice(0, MAX_STR)));
  def('num', new Native((args) => { const n = Number(args[0]); return Number.isNaN(n) ? null : n; }));
  def('range', new Native((args, l) => { const a = args.length > 1 ? num(args[0], 'range', l) : 0; const b = args.length > 1 ? num(args[1], 'range', l) : num(args[0], 'range', l); if (b - a > MAX_ARRAY) err('that range is too long', l); const r = []; for (let i = a; i < b; i++) r.push(i); return r; }));
  def('keys', new Native((args, l) => { const v = args[0]; if (!v || typeof v !== 'object' || Array.isArray(v) || isFn(v)) err('keys needs a thing', l); return Object.keys(v); }));
  def('dot', new Native((args, l) => { const x = Math.floor(num(args[0], 'dot', l)), y = Math.floor(num(args[1], 'dot', l)); if (x >= 0 && x < GRID && y >= 0 && y < GRID) dots.add(`${x},${y}`); return null; }));
  def('tone', new Native((args, l) => { if (notes.length < 16) notes.push({ hz: Math.max(60, Math.min(2000, Math.round(num(args[0], 'tone', l)))), ms: Math.max(40, Math.min(1000, Math.round(num(args[1] === undefined ? 250 : args[1], 'tone', l)))) }); return null; }));
  const M = obj({ PI: Math.PI });
  for (const f of ['floor', 'ceil', 'round', 'abs', 'sqrt', 'sin', 'cos']) M[f] = new Native((args, l) => Math[f](num(args[0], `Math.${f}`, l)));
  M.min = new Native((args, l) => Math.min(...args.map((x) => num(x, 'Math.min', l)))); M.max = new Native((args, l) => Math.max(...args.map((x) => num(x, 'Math.max', l))));
  M.pow = new Native((args, l) => Math.min(1e12, Math.pow(num(args[0], 'Math.pow', l), num(args[1], 'Math.pow', l)))); M.random = new Native(() => rand());
  def('Math', M);
  def('island', obj(ctx));
  const kept = plainCopy(before && typeof before === 'object' && !Array.isArray(before) ? before : {}); let every = null;
  def('kept', kept);
  def('every', new Native((args, l) => { every = Math.max(10, Math.min(1440, Math.round(num(args[0], 'every', l)))); return every; }));

  const lookup = (name, sc, line) => { const s = sc.find(name); if (!s) err(`"${name}" is not defined. Is it spelled the way you made it?`, line); return s.vars.get(name); };

  const assignTo = (target, value, sc) => {
    if (target.t === 'var') { const s = sc.find(target.name); if (!s) err(`"${target.name}" is not defined, so nothing can be put in it. Use let first.`, target.line); const slot = s.vars.get(target.name); if (slot.k) err(`"${target.name}" was made with const, so it cannot change`, target.line); slot.v = value; return; }
    if (target.t === 'member') { setIndex(ev(target.obj, sc), target.name, value, target.line); return; }
    setIndex(ev(target.obj, sc), ev(target.i, sc), value, target.line);
  };

  function ev(n, sc) {
    tick(n.line);
    switch (n.t) {
      case 'lit': return n.v;
      case 'var': return lookup(n.name, sc, n.line).v;
      case 'array': { if (n.items.length > MAX_ARRAY) err('that list is too long', n.line); return n.items.map((x) => ev(x, sc)); }
      case 'object': { const o = obj(); for (const [k, e] of n.props) { if (FORBIDDEN.has(k)) err(`"${k}" is not a name you can use`, n.line); o[k] = ev(e, sc); } return o; }
      case 'fn': return new Closure(n.params, n.body, sc, n.name);
      case 'member': return getMember(ev(n.obj, sc), n.name, n.line);
      case 'index': return getIndex(ev(n.obj, sc), ev(n.i, sc), n.line);
      case 'call': { const f = ev(n.callee, sc); return callFn(f, n.args.map((a) => ev(a, sc)), n.line); }
      case 'un': { const v = ev(n.e, sc); if (n.op === '!') return !truthy(v); return n.op === '-' ? -num(v, 'minus', n.line) : num(v, 'plus', n.line); }
      case 'cond': return truthy(ev(n.c, sc)) ? ev(n.a, sc) : ev(n.b, sc);
      case 'post': { const v = ev(n.target, sc); num(v, n.op, n.line); assignTo(n.target, n.op === '++' ? v + 1 : v - 1, sc); return v; }
      case 'assign': {
        let v = ev(n.right, sc);
        if (n.op !== '=') { const cur = ev(n.target, sc); v = n.op === '+=' ? add(cur, v, n.line) : arith(n.op[0], cur, v, n.line); }
        assignTo(n.target, v, sc); return v;
      }
      case 'bin': {
        if (n.op === '&&') { const l = ev(n.left, sc); return truthy(l) ? ev(n.right, sc) : l; }
        if (n.op === '||') { const l = ev(n.left, sc); return truthy(l) ? l : ev(n.right, sc); }
        const l = ev(n.left, sc), r = ev(n.right, sc);
        switch (n.op) {
          case '+': return add(l, r, n.line);
          case '-': case '*': case '/': case '%': return arith(n.op, l, r, n.line);
          case '==': case '===': return l === r;
          case '!=': case '!==': return l !== r;
          default: {
            if (!((typeof l === 'number' && typeof r === 'number') || (typeof l === 'string' && typeof r === 'string'))) err(`I can only compare two numbers or two pieces of text, not ${typeName(l)} and ${typeName(r)}`, n.line);
            return n.op === '<' ? l < r : n.op === '>' ? l > r : n.op === '<=' ? l <= r : l >= r;
          }
        }
      }
      default: return err('I do not know how to do that', n.line);
    }
  }
  function add(l, r, line) {
    if (typeof l === 'number' && typeof r === 'number') return l + r;
    if (typeof l === 'string' || typeof r === 'string') return (fmt(l) + fmt(r)).slice(0, MAX_STR);
    return err(`I cannot add ${typeName(l)} and ${typeName(r)}`, line);
  }
  function arith(op, l, r, line) {
    num(l, op, line); num(r, op, line);
    return op === '-' ? l - r : op === '*' ? l * r : op === '/' ? l / r : l % r;
  }

  function execBlock(list, sc) { for (const s of list) exec(s, sc); }
  function exec(s, sc) {
    tick(s.line);
    switch (s.t) {
      case 'empty': return;
      case 'expr': ev(s.e, sc); return;
      case 'let': { sc.vars.set(s.name, { v: s.init ? ev(s.init, sc) : null, k: !!s.konst }); return; }
      case 'return': throw new Stop('return', s.e ? ev(s.e, sc) : null);
      case 'break': throw new Stop('break');
      case 'continue': throw new Stop('continue');
      case 'if': { execBlock(truthy(ev(s.c, sc)) ? s.a : s.b || [], new Scope(sc)); return; }
      case 'while': {
        while (truthy(ev(s.c, sc))) { try { execBlock(s.body, new Scope(sc)); } catch (x) { if (x instanceof Stop && x.kind === 'break') break; if (x instanceof Stop && x.kind === 'continue') continue; throw x; } }
        return;
      }
      case 'for': {
        const loop = new Scope(sc);
        if (s.init) exec(s.init, loop);
        while (!s.c || truthy(ev(s.c, loop))) {
          try { execBlock(s.body, new Scope(loop)); } catch (x) { if (x instanceof Stop && x.kind === 'break') break; if (!(x instanceof Stop && x.kind === 'continue')) throw x; }
          if (s.upd) ev(s.upd, loop);
        }
        return;
      }
      case 'forof': {
        const list = ev(s.list, sc);
        if (!Array.isArray(list) && typeof list !== 'string') err(`I can only go through a list or text, not ${typeName(list)}`, s.line);
        for (const item of Array.from(list)) {
          const loop = new Scope(sc); loop.vars.set(s.name, { v: item, k: false });
          try { execBlock(s.body, loop); } catch (x) { if (x instanceof Stop && x.kind === 'break') break; if (!(x instanceof Stop && x.kind === 'continue')) throw x; }
        }
        return;
      }
      default: err('I do not know how to do that', s.line);
    }
  }

  let error = null;
  try {
    const prog = parse(code);
    execBlock(prog, g);
  } catch (e) {
    if (e instanceof LabError) error = `line ${e.line || 1}: ${e.message}`;
    else if (e instanceof Stop) error = e.kind === 'return' ? null : 'break or continue outside of a loop';
    else if (e instanceof RangeError) error = 'it got too deep and was stopped';
    else error = 'something went wrong inside the machine and it stopped';
  }
  const grid = Array.from({ length: GRID }, (_, y) => Array.from({ length: GRID }, (_, x) => (dots.has(`${x},${y}`) ? '#' : '.')).join(''));
  // a program that stopped halfway leaves what it kept before as it was
  let keeps = null; { const c = plainCopy(error ? before || {} : kept), t = JSON.stringify(c); if (t.length <= MAX_KEPT) keeps = Object.keys(c).length ? JSON.parse(t) : null; else { keeps = before || null; error = error || 'there was more to keep than the slate has room for, so it kept what it had before'; } }
  return { ok: !error, out, error, dots: dots.size ? grid : null, notes, steps, kept: keeps, every };
}
