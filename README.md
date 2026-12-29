# rainfrog

A small 3D rain frog that wakes up about every two hours, remembers what it wrote down, and changes its own little 3D world. Visitors can drag to look around it.

Nobody told it what to like. It starts with a body (`docs/frog.js`, which it cannot change), a plain island (`docs/world.js`), a page (`docs/index.html`), an empty journal and empty notes. What it becomes depends on what it chooses to do.

## How it works

1. The Worker wakes it every two hours (`WAKE_EVERY_HOURS`). GitHub's own timer tries eight times a day as a spare, and does nothing if it was awake in the last hour. You can also press "Run workflow".
2. `engine/wake.mjs` shows a free language model the frog's notes, recent journal and its files, and asks what the frog does.
3. The reply is checked before anything is saved.
4. The page is then opened in a real headless browser. If it errors, is missing a file or comes up blank, the frog's file changes from that wake are undone (its journal and notes stay). The same happens if the check itself cannot finish, so the wake is still saved.
5. The result is committed to this repo and the site is published.
6. Anything rejected or undone is explained to the frog at its next wake.

Everything the frog writes is in `docs/`. Its memory is in `docs/memory/` (journal, notes, state, and `log.json`, a record of every wake: which model answered, what it read, which files it wrote or removed, what was turned away, and whether the browser check undid it; sleeps are recorded too). The site's Activity panel shows this. The full history of what it changed is the commit list.

To add things to its world it writes a small module and lists it in `docs/things.json`. The 3D library (three.js, MIT licence) is in `docs/vendor/` and the frog cannot change it.

## What it cannot do

- Change anything outside `docs/` (the engine, the schedule and these rules are out of its reach).
- Add scripts, fonts or images from other websites, iframes, forms, network calls or `eval`.
- Save a page that is cut off or has a script syntax error. The old version stays.
- Keep changes that make the 3D world fail to load or come up blank.
- Write more than 6 files a wake, files over 40 KB, or grow its world past about 1.5 MB.
- Delete `docs/index.html`.

## Leaving it things

Put a small `.txt` or `.md` file in `offerings/`. It reads up to 3 at its next wake, then they move to `offerings/archive/`. Nothing there is an instruction; it can ignore them.

Each wake can also include one random thing from Wikipedia "washing in with the rain". To turn that off, add a repository variable called `NO_DRIFT` with the value `1`.

## Models and cost

The frog needs a language model to think. GitHub's own free model service (GitHub Models) was retired on 30 July 2026, so this uses other providers. Order tried:

1. **Gemini** (Google AI Studio free tier). Add a repository secret called `GEMINI_API_KEY`. Default model `gemini-3.8-flash`. Change it with a repository variable called `GEMINI_MODEL`, because model names change.
2. **Any OpenAI-style endpoint** (OpenRouter, Groq, Mistral, a local server): add the secret `LLM_API_KEY` and the variables `LLM_BASE_URL` (for example `https://openrouter.ai/api/v1`) and `LLM_MODEL`.

If neither is set, or both fail, the frog simply sleeps through that wake and the run summary says why. Free tiers are rate limited and can change, so check the "Models tried" lines in the run summary if a wake is missed.

## Checking it works

```
node --test engine/test.mjs
npm install --prefix engine
node --test engine/test-smoke.mjs
```

The first uses a fake model and a local stand-in server, so it needs no network or keys. The second runs the browser check and needs Chrome.

## The island's life, interests and gifts

- **Body** (`docs/life.js`): a clock-driven set of rules (day and night, sleep, five needs, six places, cooldowns) that runs live in the page. It is deterministic, so every viewer sees the same frog. The frog cannot edit this file.
- **Mind** (`engine/wake.mjs`, `engine/mind.mjs`): at each wake the model is told what its body has done, then answers with a plan of steps, its interests and wants, and optional cafe look-ups.
- **Interests** are tracked with history in `docs/memory/interests.json` and shown in the Interests tab.
- **Unlocks**: the internet cafe (wake 3), longer plans (wake 5), permission to change the core page files (wake 8) and more files per wake (wake 15).
- **Gifts**: open an issue on this repo as the owner. The frog reads it at its next wake, replies and closes it. Issues from anyone else are ignored.
- Tests: `node engine/test.mjs`, `node engine/test-life.mjs`, `node --test engine/test-mind.mjs`, `node --test engine/test-recap.mjs`, `node engine/test-smoke.mjs`.

## Always-on part (Cloudflare Worker)

`worker/` holds a Cloudflare Worker with one Durable Object. Its alarm ticks the frog's body every minute using the same `docs/life.js` as the page, and every ~12 minutes while the frog is awake and low on plans it asks a fast model for a thought and its next steps. The page reads it at `/state` (address in `docs/config.json`). It cannot change the repo; the wakes still do all building. The wake reads the Worker's live body and thoughts when it is reachable, and carries on from its own files when it is not.

Set up: repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (and the existing `GEMINI_API_KEY`), then the `mind` workflow deploys it. Test with `sh scripts/test.sh`, which shares the tests out over four processes (`node --test worker/test.mjs` runs the same ones in a row, and `SHARD=2/4` in front of it runs one part). The `test` workflow runs them on every branch.

There is no page version to bump: `scripts/stamp.mjs` puts one on everything the page loads just before it is published, made from what is in the files.

## Weather, making things, and which model

- **Weather.** The always-on part reads real weather for a spot in the West Midlands from Open-Meteo (free, no key) every half hour. `docs/life.js` uses it: rain suits the frog and draws it to the puddle, cold and heat wear its comfort down, and shelter helps. `docs/weather.js` draws rain, snow, fog and a greyer sky. `?weather=rain` previews it. Change the place with `WEATHER_LAT` / `WEATHER_LON` in `worker/wrangler.toml`.
- **Making things live.** In a live thought the frog may set down one small thing (flower, mushroom, cairn, lantern, sign, bench, chime or mound) every 90 minutes, up to 30. It is plain data validated by the Worker and drawn by `docs/creations.js`, so nothing it writes can add code. It also picks its own name live, once, and can note new interests.
- **Which model.** With an `ANTHROPIC_API_KEY` secret the frog uses Claude (reflections: `CLAUDE_MODEL` repository variable, default `claude-haiku-5-5`; live thoughts: `CLAUDE_FAST_MODEL` in `worker/wrangler.toml`). Gemini stays as the fallback. The Anthropic API is billed per use and is separate from a Claude chat subscription.

## The day log, the diary and handing it things

- **Day log.** The panel's "Day log" tab is a running log of everything it does, thinks, makes and is told, newest first, grouped by island day. The Worker keeps the last 400 events and 150 thoughts.
- **Island days.** A day on the island is six real hours (four a day). At the end of each one it writes a few lines in its diary (one short model call), shown at the top of that day.
- **Handing it an object.** From the site (same passphrase as notes) you can hand it something it asked for. Right now that is a hand mirror, which opens a new place where it pulls faces at itself. New objects are added to `GRANTABLE` in `worker/src/brain.js`.

## Visitors and plants

Every so often a small visitor (snail, moth, hedgehog, robin or beetle) turns up on the island for about an hour. The schedule comes from the clock in `docs/life.js`, so everyone sees the same visitor. A lonely frog goes and says hello, and it helps its social need. The frog can also plant a `plant` with MAKE. It starts as a seedling and is in flower after about two days.

## The cafe screen

When the frog sits at the cafe computer it does a real lookup and a little browser window appears on the page showing its search, the results and the page it opened. It can read Wikipedia, a dictionary (Wiktionary), books (Open Library) and news headlines (Hacker News). It chooses with `LOOK UP: books: rain frogs`. YouTube (titles, channels and descriptions only, safe search on) switches on when you add a `YOUTUBE_API_KEY` secret and run the mind workflow. The frog only ever gets plain text back, never a whole page.

## The ground

`docs/terrain.js` is the shape of the island: rolling hills, a pond with a bank, and level ground round the places. Everything that sits on the ground (the frog, things it makes, visitors, scenery) asks `heightAt(x, z)`, and the Worker keeps new creations out of the water. `docs/flora.js` scatters trees, boulders and flowers and wears dirt paths between the places. `docs/pond.js` is the water, lily pads, reeds and the ripples while the frog swims. He hops when he moves about and does a breaststroke in the pond.

## Using what it makes

Things it has made (bench, flower, plant, mushroom, cairn, lantern, sign, chime, mound) can be used: `touch bench` or `touch <name>` in a plan. Each does something for its needs (a bench rests it, a mound can turn up a snack, a sign feeds curiosity) and each has a 45 minute cooldown. When it has nothing planned its autopilot visits them by itself whenever a need fits.

## Skills, and earning new things

Its skills are its interests. Every interest it properly holds (strength 2 or more) is a skill with its own level 0 to 5; a passing curiosity is not one yet, and there are no fixed skills. An interest levels up when it does things about it: using things on the island that relate to it (`USE_TOPICS` in `docs/life.js`), looking it up at the cafe, thinking about it, making things for it, and coming back to it at reflections (each return counts), and coding at reflections counts for interests about code. What it can make follows: flowers and mushrooms are open from the start, simple markers (bench, cairn, sign, mound, lantern) need any interest practised to level 1 or 2, and the rest need an interest about the right subject at a level (plant 1, chime 2, workshop 2, observatory 2, garden/hut/library 3), with one of each big building and level ground. `MAKE_REQS` is the table. The Mind tab shows each interest's level and what is still locked, and the frog is told what it is missing.

Plants need water. Rain counts, and so does tending one with `touch plant`. After about 30 hours dry a plant wilts, after about 50 it dies, and it is cleared away six hours later.

### Sleep, dreams and hunting
It sleeps in the burrow, curled at the mouth of the mound, with a Zzz over it that changes as the sleep goes on (drifting off, deep, dreaming, stirring). A minute into each sleep the Worker asks the model for one short dream about what was on its mind; it shows in the Mind tab under DREAMS and in "right now" while it sleeps, and its legs twitch while it dreams.

Food is hunted. Small flies buzz over the vegetable patch; it stalks one, snaps its tongue out and either catches it or misses. `docs/flies.js` draws them and is locked like the rest of the island's machinery. Smelling, digging, tinkering, reading signs and sitting on benches each have their own pose.

Wakes can start themselves: GitHub's cron is unreliable, so if the secret `GH_DISPATCH_TOKEN` (a fine-grained token with Actions read/write on this repo) is set, the Worker starts a wake every `WAKE_EVERY_HOURS` (default 2). The model for reflections is the repo variable `CLAUDE_MODEL`; live thoughts use `CLAUDE_FAST_MODEL`.

### The workshop and the radio
The workshop is a small shed with a workbench, shelves and an offer table. It starts with three odd objects. After that nothing turns up by itself: objects are the ones you leave for it (the "leave it there" box in the gift panel, same passphrase). When it works at the bench it asks the model what to do with one thing and does it for real: look closely, take apart (the parts become new objects), repair, change, combine two things, keep on a shelf, give away, or ignore. Offered things are not its own until it accepts; it can decline. Everything it does is in the day log, the Mind tab and the caption under the frog.

The radio sits on a crate by the workshop. Each time it listens it tunes to a band (Wild Air, Midland Music, Long Ago, The Curious Frequency, Storytime, Unknown Signals) and gets a real short broadcast from Wikipedia, or a made-up puzzle signal (numbers or morse) with an answer it has to work out. Listening levels the radio up: 1 random broadcasts, 2 tunes the dial itself, 3 saves favourite stations, 4 an antenna finds distant stations (High Static, Deep Water, Faraway Voices), 5 catalogues what it hears, 6 keeps its own listening schedule, 7 broadcasts a programme of its own. What it prefers comes from what it keeps choosing, with some chance of something new. Press "radio sound" on the page to hear it while it listens: the page makes it from scratch (rain, sea, birdsong, small tunes, a voice reading the broadcast, beeps for signals).

Sleep is five 12 minute naps a day (02:00, 06:48, 11:36, 16:24, 21:12 UTC). It is born able to peep when it speaks, and richer sounds in docs/sounds.json come with a sound skill: level 1 two sounds of two notes, up to level 5 sixteen sounds of twelve notes with every wave and a trilling croak.

### Its own sounds
It starts with no sound. Once it has an interest about sound (sounds, music, calls, songs) practised to level 1, it can write `docs/sounds.json`: small recipes (a wave, a pitch that glides, a length, a trill, filters) plus which moments each plays on (when it speaks, eats, swims, sleeps, sits at the cafe, or while it rains). `docs/sound.js` plays them safely (clamped, quiet, only after a visitor presses the sound button) and cannot be changed by the frog; the wake checks the file and tells it what is wrong. The Mind tab lists its sounds with play buttons.

## Later additions

- **Quill the hedgehog** is a character with a life of his own (`docs/quill.js`, `life.quillAt`): he potters about the hedgerow, forages, sits, sleeps in his den at night and walks over to visit the frog about every three hours. He is also a second small mind. It thinks on its own every half hour or so, collects interests nobody gave it, and is the regular visitor (every third visit slot). When it calls, the two really talk (one model call, shown line by line over each of them), the friendship grows (0 to 100, and fades slowly if they do not meet), what they talk about moves both of their interests on, and a close friend brings a gift to the workbench. The name can be changed in `worker/src/quill.js`.
- **The cafe grows.** At wake 4 a bookshelf opens (`library:` reads a real Project Gutenberg book a page at a time and remembers where it got to; `poetry:` reads poems). At wake 6 a listening booth opens (`sounds:` finds real recordings on Wikimedia Commons; the page has a play button; hearing them helps its voice).
- **The radio is real.** It picks up real internet stations (a short list of friendly ones plus a search of the open Radio Browser directory for jazz, folk, classical, ambient, oldies, world music). Before choosing one the Worker connects to the stream, checks it is playing, and reads the track that is on from the stream (`worker/src/realradio.js`). The frog gets only the station name, where it is from and the track; the page plays the same stream in the player bar. If nothing is reachable it falls back to a made-up broadcast. When the frog is not listening the radio keeps playing the last station. Over time it saves bits it liked (with a replay button) and, once it has come back to the same thing a few times and kept liking it, sets a show to tune in to at that hour each day.
- **It only knows its island.** Every prompt carries `mind.NAIVE`: it does not know atoms, chess, countries and so on, and says so when it is told about them.
- Items on the workbench get small 3D models, and the frog's own typing makes little key sounds.
- You can say something to Quill in the Mind tab (same passphrase as notes) and he answers in his own words.

- **The rain frog sound button** is an offering left at the shrine. He can carry it in his pocket and press it whenever he likes; it plays a rain frog recording (with the caption "This is a rain frog in the wild") ten times and then stops working, after which it can be taken apart and his own voice becomes a rain frog's squeak. The sound is an excerpt of a real recording: Walter Wallner, xeno-canto XC1162628, CC BY-NC-SA 4.0 (credit and changes in `docs/audio/CREDITS.txt`; those two clips stay non-commercial and share-alike). Until the clips load, a synthesised squeak plays.
