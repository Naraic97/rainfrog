// The dial of the workshop radio: where every real station sits, and how tuning works. Pure data and maths, shared by the page,
// the wake engine and the Worker. It cannot be changed by the frog.
// Where a station really has a frequency it keeps it (BBC Radio 4 long wave 198 kHz, BBC World Service medium wave 648 kHz).
// Every other station has a fixed spot of its own on the island's FM dial, so a given frequency is always the same station.

// ukOnly: the BBC's home stations only play inside the UK. The Worker is outside the UK so it cannot test them;
// they are taken on trust, each visitor's own browser tries them, and anyone abroad drops to the backup stations
const S = (name, url, country, genre, ukOnly) => (ukOnly ? { name, url, country, genre, ukOnly: true } : { name, url, country, genre });
const SOMA = (id, name, genre) => S(`SomaFM ${name}`, `https://ice1.somafm.com/${id}-128-mp3`, 'the United States', genre);
export const CURATED = {
  music: [
    S('Radio Swiss Jazz', 'https://stream.srg-ssr.ch/m/rsj/mp3_128', 'Switzerland', 'jazz'),
    S('Radio Swiss Classic', 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', 'Switzerland', 'classical'),
    S('Radio Swiss Pop', 'https://stream.srg-ssr.ch/m/rsp/mp3_128', 'Switzerland', 'pop'),
    S('Radio Paradise Mellow', 'https://stream.radioparadise.com/mellow-128', 'the United States', 'mellow'),
    S('Radio Paradise', 'https://stream.radioparadise.com/mp3-128', 'the United States', 'eclectic'),
    S('Radio Paradise Rock', 'https://stream.radioparadise.com/rock-128', 'the United States', 'rock'),
    S('FIP', 'https://icecast.radiofrance.fr/fip-midfi.mp3', 'France', 'eclectic'),
    S('FIP Jazz', 'https://icecast.radiofrance.fr/fipjazz-midfi.mp3', 'France', 'jazz'),
    S('FIP Groove', 'https://icecast.radiofrance.fr/fipgroove-midfi.mp3', 'France', 'soul'),
    S('FIP Reggae', 'https://icecast.radiofrance.fr/fipreggae-midfi.mp3', 'France', 'reggae'),
    S('France Musique', 'https://icecast.radiofrance.fr/francemusique-midfi.mp3', 'France', 'classical'),
    S('KEXP', 'https://kexp.streamguys1.com/kexp160.aac', 'the United States', 'indie'),
    S('NTS 1', 'https://stream-relay-geo.ntslive.net/stream', 'the United Kingdom', 'eclectic'),
    S('NTS 2', 'https://stream-relay-geo.ntslive.net/stream2', 'the United Kingdom', 'eclectic'),
    SOMA('secretagent', 'Secret Agent', 'jazz'), SOMA('sonicuniverse', 'Sonic Universe', 'jazz'),
    SOMA('folkfwd', 'Folk Forward', 'folk'), SOMA('thistle', 'Thistle Radio', 'folk'), SOMA('bootliquor', 'Boot Liquor', 'folk'),
    SOMA('illstreet', 'Illinois Street Lounge', 'lounge'), SOMA('indiepop', 'Indie Pop Rocks', 'indie'), SOMA('poptron', 'PopTron', 'pop'),
    SOMA('covers', 'Covers', 'pop'), SOMA('reggae', 'Heavyweight Reggae', 'reggae'), SOMA('groovesalad', 'Groove Salad', 'chill'),
    SOMA('beatblender', 'Beat Blender', 'chill'), SOMA('cliqhop', 'cliqhop idm', 'electronic'), SOMA('vaporwaves', 'Vaporwaves', 'electronic'),
  ],
  history: [
    S('Classic Vinyl HD', 'https://icecast.walmradio.com:8443/classic', 'the United States', 'oldies'),
    S('Radio Swiss Classic', 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', 'Switzerland', 'classical'),
    S('BBC World Service', 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', 'the United Kingdom', 'talk'),
    S('BBC Radio 4', 'https://stream.live.vc.bbcmedia.co.uk/bbc_radio_fourfm', 'the United Kingdom', 'talk', true),
    SOMA('7soul', 'Seven Inch Soul', 'oldies'), SOMA('seventies', 'Left Coast 70s', 'oldies'), SOMA('u80s', 'Underground 80s', 'oldies'),
    SOMA('bagel', 'BAGeL Radio', 'oldies'), SOMA('sf1033', 'SF 10-33', 'oldies'),
  ],
  nature: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('lush', 'Lush', 'ambient'), SOMA('groovesalad', 'Groove Salad', 'ambient'), SOMA('gsclassic', 'Groove Salad Classic', 'ambient'), SOMA('synphaera', 'Synphaera Radio', 'ambient')],
  sky: [SOMA('deepspaceone', 'Deep Space One', 'ambient'), SOMA('spacestation', 'Space Station Soma', 'ambient'), SOMA('missioncontrol', 'Mission Control', 'ambient'), SOMA('thetrip', 'The Trip', 'ambient')],
  deep: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('fluid', 'Fluid', 'ambient'), SOMA('n5md', 'n5MD Radio', 'ambient'), SOMA('digitalis', 'Digitalis', 'ambient')],
  faraway: [
    S('Radio Paradise Global', 'https://stream.radioparadise.com/global-128', 'the United States', 'world'),
    S('FIP World', 'https://icecast.radiofrance.fr/fipworld-midfi.mp3', 'France', 'world'),
    S('BBC World Service', 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', 'the United Kingdom', 'talk'),
    S('BBC Radio 4', 'https://stream.live.vc.bbcmedia.co.uk/bbc_radio_fourfm', 'the United Kingdom', 'talk', true),
    SOMA('suburbsofgoa', 'Suburbs of Goa', 'world'), SOMA('thistle', 'Thistle Radio', 'world'), SOMA('reggae', 'Heavyweight Reggae', 'world'),
  ],
};

// the first band a station belongs to (so the radio's levels still decide which are within reach)
export const bandOfStation = (name) => { for (const b of Object.keys(CURATED)) if (CURATED[b].some((s) => s.name === name)) return b; return 'music'; };
export const WAVES = {
  LW: { name: 'LW', unit: 'kHz', min: 153, max: 279, step: 1, lock: 3 },
  MW: { name: 'MW', unit: 'kHz', min: 531, max: 1602, step: 9, lock: 8 },
  FM: { name: 'FM', unit: 'MHz', min: 87.5, max: 108, step: 0.1, lock: 0.15 },
};
const REAL = { 'BBC Radio 4': ['LW', 198], 'BBC World Service': ['MW', 648] };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// which wave a station is on
export const waveOf = (s) => (REAL[s.name] ? REAL[s.name][0] : 'FM');
// a stable, spread-out FM spot for each of the other stations (a fixed order, so it never moves)
const UNIQUE = [];
for (const list of Object.values(CURATED)) for (const s of list) if (!UNIQUE.some((u) => u.name === s.name)) UNIQUE.push(s);
const FM_ORDER = UNIQUE.filter((s) => !REAL[s.name]).sort((a, b) => hash(a.name) - hash(b.name) || a.name.localeCompare(b.name));
const SLOT = Math.max(0.4, Math.floor(((107.7 - 88.1) / Math.max(1, FM_ORDER.length)) * 10) / 10);
export const STATIONS = UNIQUE.map((s) => {
  if (REAL[s.name]) return { ...s, wave: REAL[s.name][0], freq: REAL[s.name][1] };
  return { ...s, wave: 'FM', freq: Math.round((88.1 + FM_ORDER.indexOf(s) * SLOT) * 10) / 10 };
});
// a station from the open directory has no fixed spot: it gets one from its name, on a finer grid so it rarely lands on another
export function freqFor(s) {
  const known = STATIONS.find((x) => x.name === s.name);
  if (known) return { wave: known.wave, freq: known.freq };
  return { wave: 'FM', freq: Math.round((88.05 + (hash(s.name) % 398) * 0.05) * 100) / 100 };
}
export const dialText = (wave, freq) => `${wave === 'FM' ? Number(freq).toFixed(1) : Math.round(freq)} ${WAVES[wave].unit} ${wave}`;
// what the dial is on at a given setting: a station if it is within the lock range, otherwise null (static)
export function stationAtDial(wave, freq, extra = []) {
  const w = WAVES[wave]; if (!w) return null;
  let best = null;
  for (const s of [...STATIONS, ...extra]) {
    if ((s.wave || 'FM') !== wave) continue;
    const d = Math.abs(s.freq - freq);
    if (d <= w.lock && (!best || d < best.d)) best = { d, s };
  }
  return best ? best.s : null;
}
// how strong the signal is as the dial passes a station, 0 to 1 (for the fading in of the voice through static)
export function signalAt(wave, freq, extra = []) {
  const w = WAVES[wave]; if (!w) return 0;
  let best = 0;
  for (const s of [...STATIONS, ...extra]) { if ((s.wave || 'FM') !== wave) continue; const d = Math.abs(s.freq - freq) / (w.lock * 3); if (d < 1) best = Math.max(best, 1 - d); }
  return best;
}
