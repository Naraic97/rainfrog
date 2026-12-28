// The dial of the workshop radio: where every real station sits, and how tuning works. Pure data and maths, shared by the page,
// the wake engine and the Worker. It cannot be changed by the frog.
// Where a station really has a frequency it keeps it (BBC Radio 4 long wave 198 kHz, BBC World Service medium wave 648 kHz).
// Every other station has a fixed spot of its own on the island's FM dial, so a given frequency is always the same station.

// ukOnly: the BBC's home stations only play inside the UK. The Worker is outside the UK so it cannot test them;
// they are taken on trust, each visitor's own browser tries them, and anyone abroad drops to the backup stations
const S = (name, url, country, genre, ukOnly) => (ukOnly ? { name, url, country, genre, ukOnly: true } : { name, url, country, genre });
// the BBC's own addresses keep changing, so its stations go through a public playlist that always points at the current one.
// iPhones and Safari play these natively; where a browser cannot, the radio drops to a backup station and says so.
const BBC = (id, br = 96000) => `https://lsn.lv/bbcradio.m3u8?station=${id}&bitrate=${br}`;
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
    S('BBC Radio 4', BBC('bbc_radio_fourfm'), 'the United Kingdom', 'talk', true),
    { ...SOMA('7soul', 'Seven Inch Soul', 'soul'), instead: { url: 'https://22323.live.streamtheworld.com/SOULRADIOAAC_SC' } }, SOMA('seventies', 'Left Coast 70s', 'oldies'), SOMA('u80s', 'Underground 80s', 'oldies'),
    SOMA('bagel', 'BAGeL Radio', 'oldies'), SOMA('sf1033', 'SF 10-33', 'oldies'),
  ],
  nature: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('lush', 'Lush', 'ambient'), SOMA('groovesalad', 'Groove Salad', 'ambient'), SOMA('gsclassic', 'Groove Salad Classic', 'ambient'), SOMA('synphaera', 'Synphaera Radio', 'ambient')],
  sky: [SOMA('deepspaceone', 'Deep Space One', 'ambient'), SOMA('spacestation', 'Space Station Soma', 'ambient'), SOMA('missioncontrol', 'Mission Control', 'ambient'), SOMA('thetrip', 'The Trip', 'ambient')],
  deep: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('fluid', 'Fluid', 'ambient'), SOMA('n5md', 'n5MD Radio', 'ambient'), SOMA('digitalis', 'Digitalis', 'ambient')],
  faraway: [
    S('Radio Paradise Global', 'https://stream.radioparadise.com/global-128', 'the United States', 'world'),
    S('FIP World', 'https://icecast.radiofrance.fr/fipworld-midfi.mp3', 'France', 'world'),
    S('BBC World Service', 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', 'the United Kingdom', 'talk'),
    S('BBC Radio 4', BBC('bbc_radio_fourfm'), 'the United Kingdom', 'talk', true),
    SOMA('suburbsofgoa', 'Suburbs of Goa', 'world'), SOMA('thistle', 'Thistle Radio', 'world'), SOMA('reggae', 'Heavyweight Reggae', 'world'),
  ],
};

// the first band a station belongs to (so the radio's levels still decide which are within reach)
export const bandOfStation = (name) => { for (const b of Object.keys(CURATED)) if (CURATED[b].some((s) => s.name === name)) return b; return 'music'; };

// Voices from all over the world: they sit on shortwave, the far end of the dial, where the Faraway Voices band lives.
const W = (name, url, country, genre) => S(name, url, country, genre);
const INTL = [
  W('Gensokyo Radio', 'https://stream.gensokyoradio.net/3', 'Japan', 'anime'),
  W('Bollywood Gaane Purane', 'https://stream.zeno.fm/6n6ewddtad0uv', 'India', 'bollywood'),
  W('Jakaranda FM', 'https://edge.iono.fm/xice/jacarandafm_live_high.mp3', 'South Africa', 'pop'),
  W('Lesedi FM', 'https://playerservices.streamtheworld.com/api/livestream-redirect/LESEDIAAC_SC', 'South Africa', 'african'),
  W('Metro FM Lagos', 'https://go.webgateready.com/metrofm/radio.mp3', 'Nigeria', 'pop'),
  W('Hana Radio', 'https://stream.zeno.fm/qqaz1l2tujvuv', 'Ghana', 'african'),
  W('Kameme FM', 'https://kamemefm-atunwadigital.streamguys1.com/kamemefm', 'Kenya', 'african'),
  W('Radyo Siran', 'https://live.radyositesihazir.com/8078/stream', 'Turkey', 'folk'),
  W('Radyo Fenomen', 'https://live.radyofenomen.com/fenomen/128/icecast.audio', 'Turkey', 'pop'),
  W('Fayroz', 'https://stream.zeno.fm/zv3e5wykprhvv.mp3', 'Morocco', 'classical'),
  W('Rai 2', 'https://icestreaming.rai.it/2.mp3', 'Italy', 'pop'),
  W('Radio Italia Anni 70', 'https://icy.unitedradio.it/um020.mp3', 'Italy', 'oldies'),
  W('Los40 Classic', 'https://playerservices.streamtheworld.com/api/livestream-redirect/LOS40_CLASSIC.mp3', 'Spain', 'pop'),
  W('RFM Portugal', 'https://23603.live.streamtheworld.com/RFMAAC.aac', 'Portugal', 'pop'),
  W('SWR3', 'https://liveradio.swr.de/sw282p3/swr3/play.mp3', 'Germany', 'pop'),
  W('Deutschlandfunk', 'https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3', 'Germany', 'talk'),
  W('Sjeffm', 'https://caster05.streampakket.com/proxy/8112/stream', 'the Netherlands', 'oldies'),
  W('Sveriges Radio P3', 'https://live1.sr.se/p3-aac-320', 'Sweden', 'pop'),
  W('Yle X', 'https://icecast.live.yle.fi/radio/YleX/icecast.audio', 'Finland', 'pop'),
  W('K100', 'https://ice-11.spilarinn.is/kaninnmobile', 'Iceland', 'pop'),
  W('Antyradio', 'https://n-4-4.dcs.redcdn.pl/sc/o2/Eurozet/live/antyradio.livx', 'Poland', 'rock'),
  W('Radio Zet', 'https://r.dcs.redcdn.pl/sc/o2/Eurozet/live/audio.livx?audio=5', 'Poland', 'pop'),
  W('Radio Povidka', 'https://ice3.abradio.cz/povidka128.mp3', 'the Czech Republic', 'stories'),
  W('Retro Radio', 'https://icast.connectmedia.hu/5001/live.mp3', 'Hungary', 'oldies'),
  W('Oxygen The 80s', 'https://oxygenmusic.hu:8443/oxygenthe80shits', 'Hungary', 'oldies'),
  W('Kiss FM Romania', 'https://live.kissfm.ro/kissfm.aacp', 'Romania', 'pop'),
  W('Rock and Pop 95.9', 'https://playerservices.streamtheworld.com/api/livestream-redirect/ROCKANDPOPAAC.aac', 'Argentina', 'rock'),
  W('Radio Cooperativa', 'https://unlimited3-cl.dps.live/cooperativafm/mp3/icecast.audio', 'Chile', 'talk'),
  W('Olimpica Stereo', 'https://playerservices.streamtheworld.com/api/livestream-redirect/OLP_MEDELLINAAC.aac', 'Colombia', 'salsa'),
  W('Ghetto Vibes Radio', 'https://www.radioking.com/play/ghetto-vibes-radio-station', 'Jamaica', 'reggae'),
  W('Rebel Radio', 'https://streamer.radio.co/s830ce6f36/listen', 'Jamaica', 'reggae'),
  W('Ski FM', 'https://s2.radio.co/s6436891bc/listen', 'New Zealand', 'pop'),
  W('Fresh 92.7', 'https://live.fresh927.com.au/freshaac', 'Australia', 'pop'),
  W('Gold 104.3', 'https://ais-arn.streamguys1.com/au_004_icy', 'Australia', 'oldies'),
  W('Today FM', 'https://stream.audioxi.com/TD', 'Ireland', 'pop'),
  W('8radio', 'https://edge4.audioxi.com/8RADIO', 'Ireland', 'indie'),
  W('Big B Radio K-pop', 'https://antares.dribbcast.com/proxy/kpop?mp=/s', 'South Korea', 'pop'),
  W('BKK FM', 'https://rsas.bkk.fm/radio', 'Thailand', 'indie'),
  W('M-Stream Indonesia', 'https://stream.zeno.fm/iln4upodbvuuv', 'Indonesia', 'pop'),
  W('SB FM Tembang Kenangan', 'https://stream.zeno.fm/d16n50mkzhhvv', 'Indonesia', 'oldies'),
  W('Galgalatz', 'https://glzicylv01.bynetcdn.com/glglz_mp3', 'Israel', 'pop'),
  W('Fame FM Lebanon', 'https://l3.itworkscdn.net/itwaudio/9044/stream', 'Lebanon', 'pop'),
  W('Radio Simorgh', 'https://stream.zeno.fm/9svfnobkrxrvv', 'Iran', 'classical'),
  W('Radio Pakistan Islamabad', 'https://whmsonic.radio.gov.pk:7003/stream', 'Pakistan', 'pop'),
  W('M Radio Vietnam', 'https://stream-155.zeno.fm/4q7y9hvkp2zuv', 'Vietnam', 'pop'),
  W('Ambi Nature Radio', 'https://nature-rex.radioca.st/stream', 'Switzerland', 'ambient'),
  W('FM4', 'https://orf-live.ors-shoutcast.at/fm4-q1a', 'Austria', 'indie'),
  W('Lounge FM Austria', 'https://s35.derstream.net/100austria.mp3', 'Austria', 'lounge'),
  W('Tango Copenhagen Radio', 'https://tangocopenhagen.stream.laut.fm/tangocopenhagen', 'Denmark', 'tango'),
  W('Top Radio', 'https://c5.hostingcentar.com/streams/topradio/', 'Croatia', 'pop'),
  W('Naxi ExYu Radio', 'https://naxidigital-exyu128ssl.streaming.rs:8242/;stream.nsv', 'Serbia', 'folk'),
  W('Radio Jugomania', 'https://s8.yesstreaming.net:17051/autodj', 'Bulgaria', 'folk'),
  W('Radio Huancayo', 'https://cloud9.ldwebstudios.net:7000/;', 'Peru', 'cumbia'),
  W('Salsa Romantica Caracas', 'https://stream.zeno.fm/ftly191pojttv', 'Venezuela', 'salsa'),
  W('Voice of Ethiopia', 'https://node-34.zeno.fm/hubm64kkr2zuv', 'Ethiopia', 'african'),
  W('Radio Thiossane', 'https://listen.senemultimedia.net:8112/stream', 'Senegal', 'african'),
  W('Rain Sounds and Light Music', 'https://stream.zeno.fm/689zc32y4x8uv', 'China', 'ambient'),
  W('Kalika FM', 'https://streaming.softnep.net:10828/stream', 'Nepal', 'pop'),
  W('Hiru FM', 'https://radio.lotustechnologieslk.net:2020/stream/hirufmgarden/stream/1/', 'Sri Lanka', 'pop'),
];
CURATED.faraway.push(...INTL);

// The United Kingdom on the medium wave. They keep their own spots from 531 kHz up, so no other station on the dial moves.
const U = (name, url, genre) => S(name, url, 'the United Kingdom', genre, true);
const B = (name, id, genre) => U(name, BBC(id), genre);
const GLOBAL = (name, id, genre) => U(name, `https://media-ssl.musicradio.com/${id}`, genre);
export const UK = [
  B('BBC Radio 1', 'bbc_radio_one', 'pop'), B('BBC Radio 1Xtra', 'bbc_1xtra', 'urban'), B('BBC Radio 2', 'bbc_radio_two', 'pop'),
  B('BBC Radio 3', 'bbc_radio_three', 'classical'), B('BBC Radio 4 Extra', 'bbc_radio_four_extra', 'drama'), B('BBC Radio 5 Live', 'bbc_radio_five_live', 'talk'),
  B('BBC Radio 6 Music', 'bbc_6music', 'indie'), B('BBC Asian Network', 'bbc_asian_network', 'asian'),
  B('BBC Radio Scotland', 'bbc_radio_scotland_fm', 'talk'), B('BBC Radio Wales', 'bbc_radio_wales_fm', 'talk'), B('BBC Radio Ulster', 'bbc_radio_ulster', 'talk'),
  B('BBC Radio Cymru', 'bbc_radio_cymru', 'welsh'), B('BBC Radio nan Gaidheal', 'bbc_radio_nan_gaidheal', 'gaelic'),
  B('BBC WM', 'bbc_wm', 'local'), B('BBC Coventry and Warwickshire', 'bbc_radio_coventry_warwickshire', 'local'), B('BBC Hereford and Worcester', 'bbc_radio_hereford_worcester', 'local'),
  B('BBC Radio Shropshire', 'bbc_radio_shropshire', 'local'), B('BBC Radio Stoke', 'bbc_radio_stoke', 'local'), B('BBC Radio Derby', 'bbc_radio_derby', 'local'),
  B('BBC Radio Leicester', 'bbc_radio_leicester', 'local'), B('BBC Radio Nottingham', 'bbc_radio_nottingham', 'local'), B('BBC Radio London', 'bbc_london', 'local'),
  B('BBC Radio Manchester', 'bbc_radio_manchester', 'local'), B('BBC Radio Merseyside', 'bbc_radio_merseyside', 'local'), B('BBC Radio Leeds', 'bbc_radio_leeds', 'local'),
  B('BBC Radio Sheffield', 'bbc_radio_sheffield', 'local'), B('BBC Newcastle', 'bbc_radio_newcastle', 'local'), B('BBC Radio Bristol', 'bbc_radio_bristol', 'local'),
  B('BBC Radio Solent', 'bbc_radio_solent', 'local'), B('BBC Radio Oxford', 'bbc_radio_oxford', 'local'), B('BBC Radio Kent', 'bbc_radio_kent', 'local'),
  B('BBC Radio Cornwall', 'bbc_radio_cornwall', 'local'), B('BBC Radio Devon', 'bbc_radio_devon', 'local'), B('BBC Radio Norfolk', 'bbc_radio_norfolk', 'local'),
  GLOBAL('Classic FM', 'ClassicFM', 'classical'), GLOBAL('Capital', 'CapitalUK', 'pop'), GLOBAL('Capital Xtra', 'CapitalXTRA', 'urban'), GLOBAL('Heart', 'HeartUK', 'pop'),
  GLOBAL('Heart 80s', 'Heart80s', 'oldies'), GLOBAL('Smooth', 'SmoothUK', 'mellow'), GLOBAL('Gold', 'Gold', 'oldies'),
  U('Resonance FM', 'https://stream.resonance.fm/resonance', 'eclectic'),
];
const UK_NAMES = new Set(UK.map((u) => u.name));
CURATED.faraway.push(...UK.filter((u) => !CURATED.faraway.some((x) => x.name === u.name)));
// two that keep the spot they really have on FM: LBC in London, and Greatest Hits Radio in the West Midlands
CURATED.faraway.push(GLOBAL('LBC', 'LBCLondon', 'talk'), U('Greatest Hits Radio', 'https://stream-mz.planetradio.co.uk/net2national.aac', 'oldies'));

// Long wave. Each sits on the frequency it really has, or had: `lw` says which. Whatever became of the transmitter, the station itself still
// sends its programmes over the internet, and that is what is heard here. (Dates checked December 2026.)
const L = (freq, name, url, country, genre, active, lw) => ({ ...S(name, url, country, genre), lw: { freq, active, text: lw } });
const LONGWAVE = [
  L(153, 'Radio Romania Antena Satelor', 'https://stream4.srr.ro:8443/antena-satelor', 'Romania', 'folk', true, 'still sent out on long wave, from Bod'),
  L(162, 'France Inter', 'https://icecast.radiofrance.fr/franceinter-midfi.mp3', 'France', 'talk', false, 'was on long wave until the end of 2016'),
  L(171, 'Médi 1', 'https://cdn.live.easybroadcast.io/live/83_medi1radio-maghreb_8s9i4bn/playlist.m3u8', 'Morocco', 'eclectic', false, 'was on long wave until September 2026'),
  L(183, 'Europe 1', 'https://stream.europe1.fr/europe1.mp3', 'France', 'talk', false, 'was on long wave until the end of 2019'),
  L(216, 'RMC France', 'https://audio.bfmtv.com/rmcradio_128.mp3', 'France', 'talk', false, 'was on long wave until March 2020'),
  L(225, 'Polskie Radio Jedynka', 'https://stream11.polskieradio.pl/pr1/pr1.sdp/playlist.m3u8', 'Poland', 'talk', true, 'still sent out on long wave, from Solec Kujawski'),
  L(243, 'DR P1', 'https://live-icy.gss.dr.dk/A/A03H.mp3', 'Denmark', 'talk', false, 'was on long wave until the end of 2023'),
  L(252, 'Radio Algérie Chaîne 3', 'https://webradio1.tda.dz:8001/Chaine3_64K.mp3', 'Algeria', 'eclectic', true, 'still sent out on long wave, from Tipaza'),
  L(270, 'Czech Radio Radiožurnál', 'https://rozhlas.stream/radiozurnal_aac_128.aac', 'the Czech Republic', 'talk', false, 'was on long wave until the end of 2021'),
];
CURATED.faraway.push(...LONGWAVE);
// what became of a station's place on long wave, for whoever is looking at the list
const LW_TEXT = { 'BBC Radio 4': { freq: 198, active: false, text: 'was on long wave until June 2026' }, ...Object.fromEntries(LONGWAVE.map((s) => [s.name, s.lw])) };
export const longwaveNote = (name) => LW_TEXT[name] || null;

export const WAVES = {
  LW: { name: 'LW', unit: 'kHz', min: 153, max: 279, step: 1, lock: 3 },
  MW: { name: 'MW', unit: 'kHz', min: 531, max: 1602, step: 9, lock: 8 },
  FM: { name: 'FM', unit: 'MHz', min: 87.5, max: 108, step: 0.1, lock: 0.15 },
  SW: { name: 'SW', unit: 'MHz', min: 5.9, max: 21.5, step: 0.05, lock: 0.1 },
};
const REAL = { 'BBC Radio 4': ['LW', 198], 'BBC World Service': ['MW', 648], LBC: ['FM', 97.3], 'Greatest Hits Radio': ['FM', 105.2], ...Object.fromEntries(LONGWAVE.map((s) => [s.name, ['LW', s.lw.freq]])) };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// which wave a station is on
const BASE_ONLY = new Set(['music', 'history', 'nature', 'sky', 'deep'].flatMap((b) => CURATED[b].map((s) => s.name)));
export const waveOf = (s) => (REAL[s.name] ? REAL[s.name][0] : UK_NAMES.has(s.name) ? 'MW' : BASE_ONLY.has(s.name) ? 'FM' : 'SW');
// medium-wave spots for the UK set: from the name, nudged along when two land together (BBC World Service holds 648)
const UK_FREQ = {};
{ const taken = new Set([13]); for (const u of [...UK].sort((a, b) => hash(a.name) - hash(b.name) || a.name.localeCompare(b.name))) { let k = hash(u.name) % 120; while (taken.has(k)) k = (k + 1) % 120; taken.add(k); UK_FREQ[u.name] = 531 + 9 * k; } }
// a stable, spread-out FM spot for each of the other stations (a fixed order, so it never moves)
const UNIQUE = [];
for (const list of Object.values(CURATED)) for (const s of list) if (!UNIQUE.some((u) => u.name === s.name)) UNIQUE.push(s);
const byHash = (a, b) => hash(a.name) - hash(b.name) || a.name.localeCompare(b.name);
const FM_ORDER = UNIQUE.filter((s) => !REAL[s.name] && waveOf(s) === 'FM').sort(byHash);
const SW_ORDER = UNIQUE.filter((s) => !REAL[s.name] && waveOf(s) === 'SW').sort(byHash);
const SLOT = Math.max(0.4, Math.floor(((107.7 - 88.1) / Math.max(1, FM_ORDER.length)) * 10) / 10);
const SW_SLOT = Math.max(0.25, Math.floor(((19.7 - 6.0) / Math.max(1, SW_ORDER.length)) * 100) / 100);
export const STATIONS = UNIQUE.map((s) => {
  if (REAL[s.name]) return { ...s, wave: REAL[s.name][0], freq: REAL[s.name][1] };
  if (UK_NAMES.has(s.name)) return { ...s, wave: 'MW', freq: UK_FREQ[s.name] };
  if (waveOf(s) === 'SW') return { ...s, wave: 'SW', freq: Math.round((6.0 + SW_ORDER.indexOf(s) * SW_SLOT) * 100) / 100 };
  return { ...s, wave: 'FM', freq: Math.round((88.1 + FM_ORDER.indexOf(s) * SLOT) * 10) / 10 };
});
// a station that sat where one with a real spot belongs moves up to the free end of the dial
{ const real = STATIONS.filter((s) => s.wave === 'FM' && REAL[s.name]), fm = STATIONS.filter((s) => s.wave === 'FM'); let end = Math.max(...fm.map((s) => s.freq)); for (const s of fm) if (!REAL[s.name] && real.some((r) => Math.abs(r.freq - s.freq) < 0.25)) { end = Math.round((end + 0.4) * 10) / 10; s.freq = end; } }
// Stations he comes across in the open directory. Each gets a spot of its own the first time and keeps it (it is stored with the station), and it never
// sits on another: the place its name points to if that is free, or the nearest free one after it. One from abroad comes in on short wave, as they all do.
export const MAX_DISCOVERIES = 96;
const GRID = { FM: { from: 87.6, step: 0.1, n: 204, gap: 0.2, dp: 1 }, SW: { from: 5.95, step: 0.05, n: 311, gap: 0.1, dp: 2 }, MW: { from: 531, step: 9, n: 120, gap: 9, dp: 0 } };
const at = (g, k) => Number((g.from + k * g.step).toFixed(g.dp)), keyOf = (n) => String(n || '').trim().toLowerCase();
const named = (name, extra) => STATIONS.find((x) => x.name === name) || extra.find((x) => keyOf(x.name) === keyOf(name));
const atHome = (s) => !s.country || /^(the )?united kingdom/i.test(s.country);
// where a name points to on the dial, taken or not
const pointsTo = (s) => (atHome(s) ? { wave: 'FM', freq: 88.05 + (hash(s.name) % 398) * 0.05 } : { wave: 'SW', freq: 5.95 + (hash(s.name) % 270) * 0.05 });
const freeOn = (wave, near, all) => {
  const g = GRID[wave], held = all.filter((x) => (x.wave || 'FM') === wave).map((x) => x.freq), first = Math.min(g.n - 1, Math.max(0, Math.round((near - g.from) / g.step)));
  for (let k = 0; k < g.n; k++) { const f = at(g, (first + k) % g.n); if (held.every((h) => Math.abs(h - f) >= g.gap - 1e-6)) return { wave, freq: f }; }
  return null;
};
export function spotFor(s, extra = []) {
  const known = named(s.name, extra); if (known) return { wave: known.wave, freq: known.freq };
  const p = pointsTo(s), all = [...STATIONS, ...extra], other = p.wave === 'FM' ? 'SW' : 'FM';
  return freeOn(p.wave, p.freq, all) || freeOn('MW', 531 + 9 * (hash(s.name) % 120), all) || freeOn(other, GRID[other].from + (hash(s.name) % GRID[other].n) * GRID[other].step, all);
}
// a station that is on neither list still has a place its name points to
export function freqFor(s, extra = []) {
  const known = named(s.name, extra);
  if (known) return { wave: known.wave, freq: known.freq };
  if (!atHome(s)) { let f = pointsTo(s).freq; for (let k = 0; k < 20 && STATIONS.some((x) => x.wave === 'SW' && Math.abs(x.freq - f) < 0.11); k++) f += 0.05; return { wave: 'SW', freq: Math.round(f * 100) / 100 }; }
  return { wave: 'FM', freq: Math.round(pointsTo(s).freq * 100) / 100 };
}
export const dialText = (wave, freq) => `${wave === 'FM' ? Number(freq).toFixed(1) : wave === 'SW' ? Number(freq).toFixed(2) : Math.round(freq)} ${WAVES[wave].unit} ${wave}`;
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
