// Where everything on the page sits, on a screen wide enough to have room at the sides. On the left, in one column that never overlaps itself: him, and under him whatever he is
// at (the cafe screen, the radio). On the right: the buttons, and Quill. The middle is the island and nothing else. On a phone the page keeps its own way of doing it (mobile.js).
// The frog cannot change this file.
const CSS = `
@media (min-width: 901px) {
  #dock, #side { position: fixed; top: 14px; z-index: 4; display: flex; flex-direction: column; gap: 10px; pointer-events: none; }
  #dock { left: 14px; bottom: 14px; width: 318px; } #side { right: 14px; width: 278px; max-height: calc(100vh - 28px); transition: right .25s; }
  #dock > *, #side > * { pointer-events: auto; }
  #dock #hud, .night #dock #hud { position: static; width: 100%; max-width: none; flex: none; padding: 13px 16px 14px; background: rgba(36,57,46,.93); border: 0; border-radius: 12px; color: #f2f5ec; }
  #dock #name { font-size: 14px; color: #f0b98c; } #dock #meta, #dock #skillsline, #dock #needs { display: none; }
  #dock #doing { margin-top: 1px; font-size: 13px; line-height: 1.4; color: #c6d3c5; } #dock #doing b { display: block; font-size: 19px; line-height: 1.2; color: #f2f5ec; margin-bottom: 4px; } #dock #doing .dot { display: none; } #dock #doing b::first-letter { text-transform: uppercase; }
  #dock #mind { max-width: none; margin-top: 9px; text-shadow: none !important; color: #f2f5ec; } #dock #mind small { display: none; }
  #dock #mind q { font-size: 13.5px; line-height: 1.45; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; cursor: pointer; } #dock #mind.all q { -webkit-line-clamp: unset; }
  #dock #lowneeds:not(:empty) { display: block; margin: 9px 0 0; font-size: 13px; color: #f0b98c; }
  #dock #hudgo { display: flex; gap: 8px; margin-top: 12px; } #hudgo button { flex: 1 1 0; min-height: 34px; border: 1px solid #7f9f6d; border-radius: 8px; background: none; color: #f2f5ec; font: 13.5px Georgia, serif; cursor: pointer; } #hudgo button:hover { background: rgba(255,255,255,.1); } #hudgo button:focus-visible { outline: 3px solid #d9752e; outline-offset: 2px; }
  #dock .gap { flex: 1 1 0; min-height: 0; pointer-events: none; }
  #dock #cafe, #dock #radiobox { position: static; width: 100%; max-width: none; box-sizing: border-box; transform: none; transition: none; }
  #dock #cafe { flex: 0 1 auto; left: 0; bottom: 0; min-height: 110px; max-height: 38vh; display: flex; flex-direction: column; } #dock #cafe .bar { flex: none; } #dock #cafe .body { flex: 1 1 auto; min-height: 0; max-height: none; overflow-y: auto; }
  #dock #radiobox { flex: none; overflow: hidden; } #dock #cafe:not(.on), #dock #radiobox:not(.on) { display: none; }
  #dock #radiobox .top { flex-wrap: wrap; row-gap: 0; } #dock #radiobox .rstate, #dock #radiobox .line { white-space: normal; }
  #dock #radiobox:not(.open) .dial { display: none; }
  #dialbtn { position: absolute; right: 10px; bottom: 7px; border: 0; background: none; color: #e6b86a; font: 11.5px Georgia, serif; cursor: pointer; padding: 3px 4px; text-decoration: underline; } #dock #radiobox { position: relative; left: 0; bottom: 0; padding-bottom: 26px; }
  #btns { display: flex; gap: 8px; justify-content: flex-end; } #btns button { position: static !important; margin: 0; padding: 7px 15px !important; border-radius: 999px !important; font-size: 13.5px !important; background: rgba(247,244,236,.86); }
  .night #btns button { background: rgba(35,45,71,.82); color: #dfe6dc; } #btns #sound.on { background: rgba(120,160,120,.6); }
  #side #qcard { position: static; width: 100%; overflow-y: auto; min-height: 0; } .panelopen #side { right: calc(min(400px, 94vw) + 14px); } .panelopen #side #open { position: static; }
  #side #qcard q { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 5; overflow: hidden; }
  #nowbar { display: none !important; }
  #sheet { left: 346px !important; top: 14px !important; transform: none !important; max-height: calc(100vh - 28px) !important; width: 320px !important; z-index: 5; }
  #audiocredit { left: auto !important; right: 14px; bottom: 5px !important; }
}
@media (min-width: 901px) and (max-height: 720px) { #dock #cafe { max-height: 32vh; } }
`;
const id = (x) => document.getElementById(x), make = (n) => { const e = document.createElement('div'); e.id = n; return e; };
const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
const dock = make('dock'), side = make('side'), btns = make('btns'), gap = document.createElement('div'); gap.className = 'gap'; side.append(btns); const wide = matchMedia('(min-width: 901px)'), homes = new Map();
const take = (e, into) => { if (!e || e.closest('.rhome')) return; if (!homes.has(e)) { const h = document.createComment(e.id); e.before(h); homes.set(e, h); } into.append(e); };
function settle() {
  if (wide.matches) {
    document.body.append(dock, side); take(id('hud'), dock); dock.append(gap); take(id('cafe'), dock); take(id('radiobox'), dock); take(id('open'), btns); take(id('sound'), btns); take(id('qcard'), side);
  } else { for (const [e, h] of homes) if (!e.closest('.rhome')) h.after(e); dock.remove(); side.remove(); }
}
settle(); wide.addEventListener('change', settle); addEventListener('radio-home', settle); // the radio is put in its place again when it leaves its tab
// his thought is cut short unless somebody wants all of it
{ const m = id('mind'); if (m) m.addEventListener('click', () => { if (wide.matches) m.classList.toggle('all'); }); }
// the rest of him is one press away: his own card, and his journey
{ const go = id('hudgo'); if (go) for (const [t, f] of [['More about him', () => window.dispatchEvent(new CustomEvent('rf-pick', { detail: { who: 'frog' } }))], ['His journey', () => { if (!id('journal').classList.contains('open')) id('open').click(); const b = [...id('tabs').children].find((c) => c.textContent === 'Journey'); if (b) b.click(); }]]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', f); go.append(b); } }
// the dial is there when it is wanted
{ const r = id('radiobox'); if (r) { const b = document.createElement('button'); b.id = 'dialbtn'; b.type = 'button'; const say = () => { b.textContent = r.classList.contains('open') ? 'put the dial away' : 'turn the dial'; b.style.display = wide.matches ? '' : 'none'; }; b.addEventListener('click', (e) => { e.stopPropagation(); r.classList.toggle('open'); say(); }); say(); wide.addEventListener('change', say); const keep = () => { if (b.parentNode !== r) r.append(b); }; keep(); new MutationObserver(keep).observe(r, { childList: true }); } }
