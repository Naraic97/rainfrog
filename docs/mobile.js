// The bottom bar for phones. It only presses the page's own buttons, so it reads nothing and changes nothing else.
(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const nav = document.createElement('nav'); nav.id = 'mnav';
  const toast = document.createElement('div'); toast.id = 'mtoast';
  const items = [['now','⌂','Now'],['Mind','♡','Mizzle'],['Journey','≡','Journal'],['Made','✧','Made'],['Island','⌖','Island'],['Letters','✉','Post'],['Gifts','♧','Gifts'],['Radio','♫','Radio'],['cafe','☕︎','Cafe']];
  const btn = {};
  let toastT = 0;
  const say = (t) => { toast.textContent = t; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 2200); };
  const journalOpen = () => !!$('journal') && $('journal').classList.contains('open');
  const closeJournal = () => { if (journalOpen() && $('open')) $('open').click(); };
  const tabButton = (label) => [...document.querySelectorAll('#tabs button')].find((b) => b.textContent.trim() === label);

  function sync() {
    let k = 'now';
    if (root.classList.contains('m-cafe')) k = 'cafe';
    else if (journalOpen()) { const on = document.querySelector('#tabs button.on'); k = on ? on.textContent.trim() : 'more'; }
    for (const [key] of items) btn[key].classList.toggle('on', key === (k === 'Diary' ? 'Journey' : k === 'Quill' ? 'Letters' : k));
    for (const key of ['Radio', 'cafe']) { const e = $(key === 'Radio' ? 'radiobox' : 'cafe'); btn[key].classList.toggle('live', !!e && e.classList.contains('on')); }
  }
  function go(k) {
    const cur = root.classList.contains('m-cafe') ? 'cafe' : journalOpen() ? (document.querySelector('#tabs button.on') || {}).textContent : 'now';
    root.classList.remove('m-cafe');
    if (k === 'now' || (cur && cur.trim && cur.trim() === k) || cur === k) { closeJournal(); }
    else if (k === 'cafe') {
      closeJournal();
      const e = $('cafe');
      if (e && e.classList.contains('on')) root.classList.add('m-' + k);
      else say('He is not at the cafe right now.');
    } else {
      if (!journalOpen() && $('open')) $('open').click();
      const t = tabButton(k); if (t) t.click();
    }
    sync();
  }
  for (const [k, icon, label] of items) {
    const b = document.createElement('button'); b.type = 'button'; if (k === 'Radio' || k === 'cafe') b.className = 'optional';
    const i = document.createElement('b'); i.setAttribute('aria-hidden','true'); i.textContent = icon;
    b.append(i, document.createTextNode(label)); b.addEventListener('click', () => go(k));
    btn[k] = b; nav.append(b);
  }
  document.body.append(nav, toast);
  // the title bar opens to show everything
  const hud = $('hud'); if (hud) hud.addEventListener('click', () => hud.classList.toggle('full'));
  // keep the bar honest when the page changes by itself (a tab pressed inside the page, the radio switching off)
  const watch = (e, f) => { if (e) new MutationObserver(f).observe(e, { attributes: true, attributeFilter: ['class'], subtree: !!f.deep }); };
  const onChange = () => {
    if (root.classList.contains('m-cafe') && !($('cafe') || {}).classList.contains('on')) root.classList.remove('m-cafe');
    sync();
  };
  watch($('radiobox'), onChange); watch($('cafe'), onChange); watch($('journal'), onChange);
  const tabs = $('tabs'); if (tabs) new MutationObserver(sync).observe(tabs, { attributes: true, subtree: true, attributeFilter: ['class'] });
  sync();
})();
