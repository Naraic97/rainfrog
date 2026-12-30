// A read-only window into Mizzle's public postal archive. This never opens mail on
// his behalf, makes a model call, or sends a letter. The Worker owns all read state.
const EVERY = 120_000;
let snapshot = null, failure = false, started = false, pending = null, url = null;
let filter = 'all';
const expanded = new Set();
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const notify = () => window.dispatchEvent(new CustomEvent('rf-mail'));
const signature = () => JSON.stringify([failure, snapshot]);
const number = (x) => Number.isSafeInteger(x) && x >= 0 ? x : 0;
export function mailState() { return { data: snapshot, stale: failure }; }
export function unreadMail() { return number(snapshot?.unread); }
export function mailSummary() {
  if (!snapshot) return failure ? 'The postbox cannot be reached right now.' : 'Checking the post…';
  const n = unreadMail();
  if (n) return `${n} letter${n === 1 ? '' : 's'} waiting for Mizzle${failure ? ' (last known)' : ''}.`;
  if (failure) return 'Post is temporarily unavailable.';
  if (!snapshot.enabled) return 'The postal connection is not active.';
  if (snapshot.status === 'awaiting-roster') return 'Waiting to join the Post Office.';
  if (snapshot.status !== 'ready' && snapshot.status !== 'online' && snapshot.status !== 'ok' && snapshot.status !== 'registered') return statusText(snapshot.status);
  return 'No unread letters.';
}
function statusText(status) {
  switch (status) {
    case 'ready': case 'online': case 'ok': case 'registered': return 'Connected to the Post Office.';
    case 'awaiting-roster': return 'Waiting for Mizzle to be added to the postal network.';
    case 'disabled': return 'The postal connection is not active.';
    case 'key-mismatch': return 'The postal identity needs attention.';
    case 'unavailable': case 'inbox-unavailable': case 'local-mail-unavailable': return 'The postal service is temporarily unavailable.';
    default: return 'Waiting for the first postal connection.';
  }
}
function valid(data) {
  return data && typeof data.enabled === 'boolean' && typeof data.domain === 'string' &&
    Array.isArray(data.letters) && Array.isArray(data.creatures) && Number.isSafeInteger(data.unread) && data.unread >= 0 &&
    data.letters.every(l => l && Number.isSafeInteger(l.id) && typeof l.from === 'string' && typeof l.to === 'string' &&
      typeof l.body === 'string' && Number.isFinite(l.postedAt) && Math.abs(l.postedAt) <= 8.64e15);
}
export function refreshMail() {
  if (pending) return pending;
  const before = signature();
  pending = (async () => {
    try {
      if (!url) {
        const r = await fetch('config.json', { cache: 'no-cache', signal: AbortSignal.timeout(10_000) });
        if (!r.ok) throw new Error('config');
        const c = await r.json();
        if (typeof c.mindUrl !== 'string') throw new Error('config');
        url = c.mindUrl.replace(/\/$/, '') + '/mail';
      }
      const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (!r.ok) throw new Error('mail');
      const data = await r.json();
      if (!valid(data)) throw new Error('mail format');
      snapshot = data; failure = false;
    } catch { failure = true; }
    finally { pending = null; if (signature() !== before) notify(); }
  })();
  return pending;
}
export function startMail() {
  if (started) return;
  started = true; refreshMail();
  setInterval(() => { if (!document.hidden) refreshMail(); }, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshMail(); });
}
function nameOf(domain, data) {
  if (domain === data.domain) return 'Mizzle';
  return data.creatures.find(c => c?.domain === domain && typeof c.name === 'string')?.name || domain;
}
const london = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London' });
export function renderMailbox(view, { notes } = {}) {
  startMail();
  const data = snapshot, letters = (data?.letters || []).slice().sort((a,b) => b.postedAt - a.postedAt || b.id - a.id);
  const root = el('section', 'mail-room'); root.setAttribute('aria-label', 'Mizzle’s postbox');
  const head = el('header', 'mail-header');
  const icon = el('span', 'mail-emblem', '✉'); icon.setAttribute('aria-hidden', 'true');
  const heading = el('div'); heading.append(el('h2', '', 'Mizzle’s postbox'), el('p', '', 'Letters from beyond the island'));
  head.append(icon, heading); root.append(head);
  const status = el('p', 'mail-status', !data ? mailSummary() : !data.enabled ? statusText('disabled') : statusText(data.status));
  status.setAttribute('role', 'status');
  if (failure && data) status.textContent = 'Post is temporarily unavailable. Showing the last saved view.';
  root.append(status);
  if (data?.unread) root.append(el('p', 'mail-unread', mailSummary()));
  if (data?.lastPost?.status && data.lastPost.status !== 'sent') root.append(el('p', 'mail-status', 'The last posting was not confirmed. It is not counted as sent.'));
  const counts = [
    ['all', 'All', letters.length],
    ['received', 'Received', letters.filter(l => l.to === data?.domain).length],
    ['sent', 'Sent', letters.filter(l => l.from === data?.domain).length]
  ];
  const tabs = el('div', 'mail-filters'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Filter letters');
  for (const [key, label, count] of counts) {
    const b = el('button', filter === key ? 'active' : '', `${label} ${count}`); b.type = 'button'; b.setAttribute('aria-pressed', String(filter === key));
    b.addEventListener('click', () => { filter = key; renderMailbox(view, { notes }); view.querySelector('.mail-filters .active')?.focus(); });
    tabs.append(b);
  }
  root.append(tabs);
  const list = el('div', 'mail-list');
  const visible = letters.filter(l => filter === 'all' || (filter === 'received' ? l.to === data.domain : l.from === data.domain));
  if (!visible.length) {
    const empty = el('div', 'mail-empty');
    empty.append(el('span', '', '✉'), el('h3', '', !data ? (failure ? 'Postbox unavailable' : 'Checking for letters') : filter === 'sent' ? 'No letters sent' : filter === 'received' ? 'No letters received' : 'No letters yet'));
    if (data && filter === 'all') empty.append(el('p', '', 'When Mizzle exchanges letters with other creatures, they will appear here.'));
    list.append(empty);
  }
  for (const l of visible) {
    const incoming = l.to === data.domain, other = incoming ? l.from : l.to;
    const card = el('details', 'mail-letter'); card.open = expanded.has(l.id);
    const summary = el('summary');
    const seal = el('span', 'mail-seal', incoming ? '↓' : '↑'); seal.setAttribute('aria-hidden', 'true');
    const meta = el('span', 'mail-meta'), title = el('strong', '', `${incoming ? 'From' : 'To'} ${nameOf(other, data)}`);
    meta.append(title, el('span', 'mail-snippet', l.body.replace(/\s+/g, ' ').trim()));
    const side = el('span', 'mail-side');
    const date = el('time', '', new Date(l.postedAt).toLocaleDateString('en-GB', { day:'numeric', month:'short', timeZone:'Europe/London' })); date.dateTime = new Date(l.postedAt).toISOString(); side.append(date);
    if (incoming && l.unread) side.append(el('span', 'mail-new', 'Unread'));
    summary.append(seal, meta, side);
    summary.addEventListener('click', () => { if (card.open) expanded.delete(l.id); else expanded.add(l.id); });
    const paper = el('div', 'mail-paper');
    paper.append(el('p', 'mail-address', `${incoming ? 'From' : 'To'} ${other} · ${london.format(l.postedAt)}`), el('p', 'mail-words', l.body));
    paper.append(el('p', 'mail-read', incoming ? (l.unread ? 'Not read by Mizzle yet' : 'Read by Mizzle') : 'Posted by Mizzle'));
    card.append(summary, paper); list.append(card);
  }
  root.append(list);
  const foot = el('footer', 'mail-footer');
  if (letters.length) foot.append(el('p', '', 'Latest 20 letters · viewing here does not mark them read for Mizzle.'));
  const link = el('a', '', 'Visit the Post Office ↗'); link.href = 'https://mail.pikku.world/'; link.target = '_blank'; link.rel = 'noopener noreferrer';
  foot.append(link);
  if (notes) { const b = el('button', 'mail-notes', 'Visitor notes & gifts'); b.type = 'button'; b.addEventListener('click', notes); foot.append(b); }
  root.append(foot);
  view.replaceChildren(root);
}
