// A thought cloud over his head while he sits and thinks: little pictures of what is on his mind.
// It is only a reading of his latest thought, his interests and what he is doing; nothing here changes the island.
const TOPICS = [
  [/\bclay\b|\bshap(e|ing)\b|\bmould|\bpot\b/i, '🏺', 'clay'],
  [/\bseeds?\b|sprout|\bgrow|\bplant|garden|flower|\bbloom/i, '🌱', 'seeds'],
  [/shrine|\boffering|\bleft (me|for me)/i, '🕯️', 'shrine'],
  [/radio|kHz|MHz|\bstation|\btun(e|ing)\b|frequency|\bhush|static/i, '📻', 'radio'],
  [/\bquill\b|hedgehog/i, '🦔', 'Quill'],
  [/belly|hungry|\beat\b|\bfood|\bflies\b|\bfly\b|\bbugs?\b|\bsnack|\bfull\b/i, '🪰', 'food'],
  [/\brain\b|storm|drizzle|\bweather|thunder|\bcloud/i, '🌧️', 'rain'],
  [/\bpond\b|\bwater\b|\bswim|\blake\b|puddle|\bstream\b/i, '💧', 'water'],
  [/\bsleep|tired|burrow|dream|\bnap\b|\brest\b/i, '😴', 'rest'],
  [/\bcalls?\b|croak|\bsing|\bsounds?\b|\bpeep|\bvoice|\bsong|\bheard\b|\bhear\b/i, '🎶', 'sounds'],
  [/\bfrogs?\b/i, '🐸', 'frogs'],
  [/cafe|computer|screen|look(ed)? (it )?up|search|youtube|video|\bpage\b/i, '💻', 'looking up'],
  [/workshop|workbench|\bbench\b|\bmake\b|\bmade\b|\bbuild|tinker|\bmend/i, '🔧', 'making'],
  [/mirror|reflection/i, '🪞', 'mirror'],
  [/\bnotes?\b|someone (left|wrote|asked|said|told)|\bletter|\bmessage/i, '💌', 'a note'],
  [/\bstars?\b|\bmoon|\bnight\b|\bsky\b|\bdark/i, '🌙', 'the sky'],
  [/\btrees?\b|\bleaf|\bleaves|\bmoss|mushroom|\bfern/i, '🍄', 'plants'],
  [/\bstones?\b|\brocks?\b|cairn|pebble/i, '🪨', 'stones'],
  [/\bsigns?\b|\bread\b|\bbook|\bwords?\b|\bsoul\b/i, '📖', 'words'],
  [/music box/i, '🎵', 'music box'],
  [/compass/i, '🧭', 'compass'],
  [/watch|\bclock|\btime\b/i, '⌚', 'time'],
  [/button/i, '🔘', 'buttons'],
  [/snail|shell/i, '🐌', 'a shell'],
  [/wonder|curious|\bwish|\bhope|\bwhy\b|\bwhat\b.*\?/i, '✨', 'wondering'],
  [/\bfriends?\b|together|\blonely|\bvisit/i, '🤝', 'friends'],
  [/\bmap\b|\bexplor|\bhill\b|\bwalk|\bwander/i, '🧭', 'exploring'],
];

// pictures for a piece of text, in the order they come up; `later` texts only add what the first did not
export function topicsFor(text, later = [], max = 4) {
  const found = [];
  const seen = new Set();
  const scan = (s) => {
    const hits = [];
    for (const [re, icon, label] of TOPICS) { const m = re.exec(s || ''); if (m && !seen.has(icon)) hits.push({ at: m.index, icon, label }); }
    hits.sort((a, b) => a.at - b.at);
    for (const h of hits) { if (found.length >= max) return; seen.add(h.icon); found.push({ icon: h.icon, label: h.label }); }
  };
  // "my belly is fine, so I am not hungry" is not a thought about food
  scan(String(text || '').split(/(?<=[.!?;,])/).filter((c) => !/\b(?:not|no longer|never|isn't|aren't|don't)\b[^.]*\b(?:hungry|tired|sleepy|lonely|bored|cold)\b/i.test(c) && !/\b(?:belly|rest|social|needs?|curiosity|comfort|body)\b[^.]*\b(?:fine|full|good|high|ok|okay|enough|looked after)\b/i.test(c)).join(''));
  for (const s of later) if (found.length < max) scan(s);
  return found;
}

export function makeThoughtCloud() {
  const css = document.createElement('style');
  css.textContent = `#tcloud{position:fixed;display:none;z-index:1;transform:translate(-50%,-100%);pointer-events:none;text-align:center}
#tcloud .tc-body{display:inline-flex;gap:8px;align-items:flex-end;padding:8px 14px 7px;background:#f7fbf5;border:1px solid #a9b8a8;border-radius:26px;box-shadow:0 2px 6px rgba(0,0,0,.15)}
#tcloud .tc-item{display:flex;flex-direction:column;align-items:center;min-width:34px}
#tcloud .tc-icon{font-size:24px;line-height:1.1}
#tcloud .tc-label{font-size:10px;color:#566456;margin-top:1px;white-space:nowrap}
#tcloud .tc-dots{display:block;height:20px;position:relative}
#tcloud .tc-dots i{position:absolute;background:#f7fbf5;border:1px solid #a9b8a8;border-radius:50%}
#tcloud .tc-dots i:nth-child(1){width:10px;height:10px;left:calc(50% - 5px);top:2px}
#tcloud .tc-dots i:nth-child(2){width:6px;height:6px;left:calc(50% - 1px);top:13px}
#tcloud.pop .tc-body{animation:tcpop .35s ease-out}
@keyframes tcpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}`;
  document.head.append(css);
  const root = document.createElement('div');
  root.id = 'tcloud';
  const body = document.createElement('div'); body.className = 'tc-body';
  const dots = document.createElement('span'); dots.className = 'tc-dots'; dots.append(document.createElement('i'), document.createElement('i'));
  root.append(body, dots);
  document.body.append(root);
  let key = '';
  return {
    show(x, y, topics) {
      const k = topics.map((t) => t.icon).join('');
      if (k !== key) {
        key = k;
        body.replaceChildren(...topics.map((t) => {
          const it = document.createElement('span'); it.className = 'tc-item';
          const ic = document.createElement('span'); ic.className = 'tc-icon'; ic.textContent = t.icon;
          const lb = document.createElement('span'); lb.className = 'tc-label'; lb.textContent = t.label;
          it.append(ic, lb); return it;
        }));
        root.classList.remove('pop'); void root.offsetWidth; root.classList.add('pop');
      }
      root.style.display = 'block';
      root.style.left = x + 'px';
      root.style.top = y + 'px';
    },
    hide() { if (root.style.display !== 'none') { root.style.display = 'none'; key = ''; } },
  };
}
