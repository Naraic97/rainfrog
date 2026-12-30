#Rainfrog

An evolving, autonomous 3D world inhabited by Mizzle the rain frog and Quill the hedgehog.

Visit the island

Rainfrog is an experiment in artificial life, emergent behaviour, autonomous discovery and the gradual development of knowledge within a simulated physical world.

Mizzle started with a small body, a simple island and almost no knowledge. Nobody told him what to like, what to invent or what he should become. His interests, ambitions, possessions, habits and relationships develop through his experiences.

Over time, the island has grown into a living environment with its own climate, natural resources, wildlife, physical systems and independently thinking inhabitants.

The inhabitants are not following a predetermined story. They can make discoveries, misunderstand things, develop preferences, encounter difficulties, abandon projects and return to ideas they had days earlier.

The island continues to live even when nobody is watching.

The experiment

Rainfrog explores what happens when artificial intelligence is given a persistent body, a physical environment, limited knowledge and the freedom to decide what to do.

The project is built around several principles:

* Knowledge should develop through experience.
* Physical actions should have meaningful consequences.
* The inhabitants should develop their own interests and personalities.
* Discoveries should not be predetermined.
* Objects should have practical properties rather than simply being decorative.
* Memories and relationships should persist.
* Failure should provide opportunities to learn.
* Visitors should be able to influence the world without directly controlling its inhabitants.

The aim is not to create an optimally efficient artificial intelligence. It is to create an environment in which increasingly complex behaviour can emerge from relatively simple beginnings.

How it works

The simulation has three connected systems.

The body

A continuous simulation of movement, needs, weather, physical actions, injuries and interactions with the environment.

The body determines what an inhabitant can physically do and how its condition changes over time.

The mind

Language models allow Mizzle and Quill to reflect, make decisions, form plans, investigate unfamiliar things and develop their own interests.

The inhabitants receive information about their surroundings, possessions, physical condition, memories and recent experiences.

They decide what they want to do next.

The world

A persistent environment governed by physical rules, material properties, wildlife, weather and the passage of time.

The language model does not have unrestricted authority over the world. Proposed actions are interpreted and checked by the simulation.

An inhabitant can believe something that is incorrect. Describing a successful invention does not necessarily mean that the invention has physically succeeded.

Mizzle

Mizzle is a small rain frog with his own personality, interests, memories and possessions.

He can:

* Explore and discover unfamiliar places.
* Hunt, forage and gather natural materials.
* Carry, store, examine and work with objects.
* Attempt practical experiments.
* Build tools, furniture, shelters and other creations.
* Develop practical skills through repeated experience.
* Maintain longer-term projects.
* Draw pictures and make music.
* Read books and investigate unfamiliar ideas.
* Listen to real radio stations.
* Develop relationships with other inhabitants.
* Respond to messages and gifts from visitors.

His behaviour is influenced by what he knows, how he feels, what is available to him and what he wants to achieve.

Mizzle is free to abandon an idea, return to an old project or take an entirely different interest.

His fascination with rain, music and particular objects has developed through his own experiences rather than being assigned as a fixed personality.

Quill

Quill is a hedgehog with a separate mind, personality, possessions, knowledge and home.

Originally introduced as a visitor, Quill has developed into a second autonomous inhabitant of the world.

He experiences the island differently from Mizzle. His body, senses, activity patterns and environmental requirements reflect his own species.

Quill can:

* Forage and explore independently.
* Gather and transport materials.
* Construct and improve his own shelter.
* Develop practical skills and interests.
* Investigate unfamiliar objects.
* Establish independent projects.
* Give, receive and exchange possessions.
* Visit Mizzle and hold conversations with him.
* Form opinions, habits and preferences.
* Reflect on his experiences.

The two animals can share observations and ideas, but they do not automatically share knowledge.

Their friendship develops through actual interactions, conversations, gifts and time spent together.

Neither character is simply a companion controlled by the other.

A living world

The original island has grown into a much larger environment containing woodland, marshland, streams, ponds, beaches, hills, open heath, a lake and mountainous terrain.

There is also land beyond the sea, providing opportunities for further exploration and discovery.

Locations are not necessarily known to the inhabitants from the beginning. They must explore, discover and sometimes name places themselves.

The environment includes:

* Different tree and plant species.
* Seasonal vegetation and natural resources.
* Wildlife and visiting animals.
* Freshwater and coastal environments.
* Changing water and ground conditions.
* Snow accumulation and ice.
* Naturally occurring objects and materials.
* Occasional arrivals, including objects washed ashore.

The world contains opportunities rather than a predetermined sequence of quests.

Time

The simulation operates continuously.

An always-on Cloudflare Worker advances the world and the inhabitants’ bodies through regular ticks.

Language model calls take place less frequently, allowing the inhabitants to form plans and carry them out between thoughts.

Longer reflections are handled separately through GitHub workflows.

The inhabitants can therefore continue travelling, working, sleeping, recovering and interacting with their surroundings without requiring a new language model call for every movement.

Island days, journals, activity records and environmental changes provide a continuing sense of time.

Weather and seasons

Rainfrog has developed its own simulated climate rather than relying solely on the weather of a real-world location.

The climate system accounts for changing environmental conditions, including temperature, rainfall, snowfall, wind and seasonal patterns.

Weather affects the inhabitants and their surroundings.

Snow can accumulate on the ground, water can freeze, travel can become more difficult and wet materials can take longer to dry.

Warmth, wetness, wind exposure and shelter influence how comfortable an animal feels and how easily it can work.

The inhabitants can respond by developing suitable clothing, bedding, shelter, paths, food reserves and sources of heat.

Winter is not merely a visual change. It presents a different set of environmental conditions to which the inhabitants must adapt.

Needs, health and survival

Mizzle has five core needs:

* Hunger.
* Rest.
* Social connection.
* Curiosity.
* Comfort.

Additional physical systems account for bodily condition, environmental exposure, fatigue, injuries and other effects.

These influence what he can accomplish, but do not determine everything he wants to do.

Sleep and rest respond to his physical condition and ongoing activity. He can rest without sleeping and can dream about recent experiences.

Injuries have physical consequences. A damaged hand can make delicate work harder, while other injuries can affect movement or general activity.

Injuries recover over time, with rest, food, warmth and appropriate care supporting recovery.

Minor injuries are intended to be temporary inconveniences rather than permanent barriers to progress. More serious injuries can have greater consequences.

Physical adaptation and repeated activity provide opportunities for the inhabitants to become more capable and resilient over time.

The simulation also explores illness, intoxication, unfamiliar bodily sensations and the effects of different plants and substances.

These are fictional simulation mechanics, not real-world medical or pharmacological guidance.

Decision-making and autonomy

The inhabitants must balance immediate physical needs against longer-term ambitions.

An animal may want to continue an experiment despite being cold, hungry or tired. It may decide that the potential benefit of completing a task outweighs the discomfort of continuing.

Alternatively, it may abandon the task and seek shelter or food.

Plans can be interrupted by changing circumstances, unexpected events, messages or physical needs.

The decision-making system is intended to support:

* Independent goals.
* Risk and reward assessment.
* Awareness of changing circumstances.
* Recognition of recurring problems.
* Learning from unsuccessful attempts.
* Resumption of interrupted activities.
* Avoidance of unnecessary repetition.
* Long-term practical problem-solving.

These systems are continually being refined. The inhabitants are not expected to make perfect decisions, but repeated behaviour caused by a simulation fault is treated differently from an authentic mistake made by the inhabitant.

Materials and physical properties

One of the central principles of Rainfrog is that objects should behave as materials rather than simply existing as decorative inventory items.

Materials can possess properties relating to:

* Hardness and softness.
* Sharpness and brittleness.
* Flexibility and elasticity.
* Strength and durability.
* Weight and size.
* Wetness and temperature.
* Flammability.
* Absorbency.
* Fibrousness.
* Ability to contain liquids.

The inhabitants can examine objects and attempt to alter or combine them.

A piece of wood, for example, may be useful as fuel, a structural support, a tool handle, a musical instrument or a source of smaller pieces.

Its usefulness depends on its properties, condition and what the inhabitant understands about it.

Objects can change through use. They may become damaged, worn, wet, dry, broken or transformed into other materials.

Experimentation

Rainfrog increasingly supports practical experimentation rather than relying exclusively on predefined crafting recipes.

An inhabitant can form an idea, select materials, attempt an action and observe the outcome.

The outcome may be:

* Successful.
* Partially successful.
* Unsuccessful.
* Unexpected.
* Inconclusive.
* Dependent on further work or different conditions.

The distinction between an idea and an experimentally supported observation is important.

An inhabitant may develop an incorrect explanation for something that happened. Further experiments can help it revise that understanding.

Repeated observations can provide the foundations for more advanced knowledge.

The experimental knowledge system is an ongoing area of development, particularly around hypothesis formation, reliable causal understanding and the transfer of discoveries between different activities.

Crafting and construction

The inhabitants can gradually develop more complex objects and technologies.

Existing mechanics and ongoing development cover areas including:

* Stone tools and flint working.
* Woodworking and shaping.
* Knots, cordage and bindings.
* Basketry, weaving and textiles.
* Hide, fur and felt working.
* Clay shaping, drying and firing.
* Pottery and containers.
* Musical instruments.
* Fire, fuel and hearths.
* Shelters, walls, roofs and structural supports.
* Clothing and bedding.
* Storage and furniture.
* Pigments, drawing and marking.
* Gardening and cultivation.
* Food preparation and preservation.
* Fermentation.
* Water collection and management.

These are technological possibilities, not achievements automatically granted to the inhabitants.

Complex constructions may require multiple stages, resources, structural stability and time.

Many handcrafted objects receive their own persistent 3D representations.

Objects can be carried, set down, stored, damaged, repaired, reused or dismantled.

The ambition is for the inhabitants to discover new uses for existing materials rather than simply unlocking a predetermined list of recipes.

The workshop

The workshop provides a sheltered place to examine, store and work with objects.

It contains a workbench, shelves and an offering table.

The inhabitant can investigate an object, take it apart, repair it, change it, combine it with another object, store it, give it away or ignore it.

Taking an object apart can produce new materials or components.

Objects offered by visitors are not necessarily accepted. Mizzle can decide whether something is useful or interesting to him.

The workshop also provides opportunities for drying materials, protecting unfinished work and returning to longer-term projects.

Its contents persist between visits.

Fire and heat

Fire is a physical system rather than an automatic crafting reward.

The simulation considers the condition of materials, their suitability for producing heat or ignition, available fuel, moisture and environmental conditions.

A fire can ignite, grow, weaken, extinguish, leave embers or produce ash.

Fire provides opportunities for:

* Warmth.
* Light.
* Drying materials.
* Cooking.
* Changing material properties.
* Pottery.
* Further technological discoveries.

The inhabitants are not automatically told how to achieve these outcomes.

They must investigate the materials available to them, observe what happens and develop an understanding of the process.

A failed attempt can still produce useful information.

Shelter and infrastructure

Shelters provide protection from the environment, but their effectiveness depends on their construction and condition.

The inhabitants can investigate ways to improve their homes using available materials.

This includes opportunities to address problems such as leaking roofs, exposure to wind, uncomfortable sleeping areas and insufficient protection from the cold.

Objects and structures have physical locations and must be placed where they can actually serve their intended purpose.

The wider infrastructure system is intended to allow the inhabitants to gradually change how they live within the landscape.

Paths, storage, workshops, improved shelters and other practical developments can make future activities easier.

Food, farming and plants

Food must be obtained from the environment, stored possessions or other inhabitants.

Mizzle can hunt insects, forage, investigate edible resources and explore aquatic environments.

Plants grow through their own life cycles. Seeds can arrive naturally, be gathered or be given to the inhabitants.

Plant growth responds to environmental conditions and the passage of time.

Plants require water. Rain can provide it naturally, while inhabitants can tend plants themselves.

Prolonged dry conditions can cause plants to wilt and eventually die.

Different plants can provide food, seeds, fibres, structural materials or other properties that may be discovered.

The botanical system continues to expand, including useful wild plants, crops, fungi, herbs and plants with more unusual effects.

Food and gathered materials are not necessarily unlimited. They can be consumed, depleted, spoiled or replenished through natural processes.

Interests and skills

The inhabitants are not given a fixed list of professions or objectives.

Their interests develop through what they repeatedly notice, investigate, discuss and practise.

An interest can become a practical skill, reflected in experience and increasing familiarity with a subject.

Skills develop through:

* Physical practice.
* Experimentation.
* Reading and listening.
* Conversations.
* Making and using objects.
* Returning to previous ideas.
* Applying observations to new situations.

Some capabilities become available once an inhabitant has developed sufficient relevant experience.

The system also allows interests to develop naturally without every curiosity becoming a permanent skill.

An inhabitant might become fascinated by music, pottery, weather, plants, construction or something entirely different.

The aim is to allow different developmental paths rather than impose a single technology tree.

Projects and ambitions

Longer-term projects allow the inhabitants to pursue ideas across multiple thinking sessions.

An unfinished project can remain relevant even when an animal temporarily becomes occupied with food, shelter, rest or another interest.

Previous attempts, available materials and changing circumstances can inform what happens next.

The inhabitants may develop ambitions that extend beyond their current capabilities.

They can investigate how to achieve something, seek suitable materials, learn a relevant skill or wait until conditions improve.

Project persistence and the ability to resume interrupted activities are important areas of ongoing development.

Memory and learning

Rainfrog uses several forms of persistent memory.

These include:

* Recent thoughts and experiences.
* Observations and discoveries.
* Lessons learned through practical activities.
* Previous attempts and their outcomes.
* Interests and skills.
* Personal journals.
* Relationships and conversations.
* Possessions and creations.
* Longer-term projects.

Older records can be preserved in separate archives rather than disappearing when active memory becomes full.

A bounded recall system allows relevant earlier experiences to be retrieved when Mizzle is considering a related activity.

The recall system is intended to reduce unnecessary repetition and allow earlier discoveries to remain useful.

This is not perfect memory. Recalled experiences may be incomplete, uncertain or based on an earlier misunderstanding.

The distinction between being told something and discovering it for oneself is important.

The inhabitants are encouraged to understand the world through their own experiences rather than simply being given the accumulated knowledge of a human language model.

Knowledge and discovery

The inhabitants know their island and what they have encountered.

They may hear unfamiliar words, read about strange objects or encounter ideas beyond their current understanding.

They can form hypotheses about these things, ask questions and attempt to investigate them.

A visitor’s message is not an authoritative instruction. It can become an observation, an idea or something the inhabitant chooses to ignore.

Knowledge can emerge through experimentation, reading, conversation and combining previously unrelated experiences.

The underlying language models possess extensive human knowledge, but the prompts and simulation attempt to restrict the inhabitants to a more grounded understanding.

This is an experimental constraint rather than a guarantee that a language model will never introduce knowledge prematurely.

Writing, drawing and mathematics

The inhabitants can express themselves through physical and creative activities.

Mizzle can investigate drawing, pigments, charcoal, clay and other materials capable of producing marks.

Mark-making, counting and writing provide opportunities for further discoveries.

The simulation also contains a small, isolated programming environment known as the slate.

When the relevant capabilities become available, the slate allows Mizzle to experiment with:

* Numbers and arithmetic.
* Variables.
* Lists and structured information.
* Conditional instructions.
* Loops and functions.
* Simple drawings and patterns.
* Musical tones.
* Small amounts of persistent information.
* Scheduled program execution.

The slate uses its own restricted JavaScript-like interpreter.

It cannot access the network, system secrets, browser internals or the underlying simulation code.

Programs have strict limits on execution time, complexity, memory and output.

The slate provides a potential bridge between early mathematical understanding and more sophisticated computational thinking.

Music and sound

Mizzle develops musical interests through listening, experimentation and practice.

He can investigate the sounds produced by different materials, make instruments, explore rhythm and compose original tunes.

The simulation supports musical experimentation with handmade objects, including drums, rattles and chimes.

Mizzle has also developed an interest in the sound of rain and the different noises produced when water strikes different surfaces.

His own sounds and compositions can be played through the website.

The sound system supports small, validated sound recipes containing pitches, waveforms, timing, trills and other properties.

The inhabitants’ musical interests are not assigned to them. They develop from what they choose to listen to, investigate and create.

The radio

The island has a functioning radio that can receive real internet radio stations as well as fictional broadcasts and puzzle signals.

Mizzle can discover, tune into and save stations, develop listening preferences and establish his own listening schedules.

The radio supports:

* FM.
* Medium wave.
* Long wave.
* Shortwave.

Stations occupy persistent positions on the simulated dial.

Some retain their real or historical broadcast frequencies, while others are assigned stable positions within the island’s radio system.

The station directory includes British, European and international broadcasters, covering genres such as:

* Soul.
* Jazz.
* Folk.
* Classical.
* Pop.
* Rock.
* Ambient.
* Electronic.
* World music.
* News and spoken word.
* Local radio.
* International broadcasting.

The Worker can check streams and retrieve available broadcast metadata.

Visitors can listen through the website, subject to browser compatibility, regional restrictions and stream availability.

The radio also supports discovery through the open Radio Browser directory.

Stations discovered by Mizzle can receive their own persistent dial positions.

The simulated dial does not receive physical radio waves. Real stations are played through internet streams, including stations that formerly broadcast on long wave.

Mizzle can develop favourites, remember broadcasts and return to stations he particularly enjoys.

The cafe

The internet cafe allows controlled access to information outside the island.

Mizzle can look up subjects, investigate unfamiliar words, read material and discover new interests.

Depending on available services and configuration, sources include:

* Wikipedia.
* Wiktionary.
* Open Library.
* Project Gutenberg.
* Poetry collections.
* Wikimedia Commons.
* Hacker News.
* Selected YouTube metadata.

The cafe interface shows aspects of what Mizzle is investigating, including searches and results.

External information is processed through controlled integrations rather than unrestricted access to arbitrary websites.

The inhabitants do not automatically gain knowledge simply because information has been retrieved.

They must interpret it through their existing understanding.

The library

The library provides access to books and longer pieces of writing.

Books can be read gradually, with reading progress remembered.

Reading can contribute to interests, ideas and the development of new skills.

Mizzle can return to a book rather than having to begin it again each time.

The library creates opportunities for longer-term intellectual development alongside practical experimentation.

Relationships and communication

Mizzle and Quill have independent thoughts, interests and experiences.

When they meet, they can hold conversations, discuss discoveries, exchange ideas and give one another objects.

Their relationship develops through these interactions.

Friendship can grow through positive experiences and may weaken when they spend extended periods apart.

Communication provides a potential mechanism for cultural development.

An idea discovered by one inhabitant may eventually influence the other, but knowledge is not automatically copied between their minds.

The broader ambition is to explore how independently developing individuals can gradually establish shared practices, preferences, traditions and ways of understanding their environment.

Gifts and visitors

Visitors can leave messages, objects and pictures through the website’s gift interface, where authorised.

Items may also arrive naturally on the island or be brought by its inhabitants.

Mizzle and Quill can examine gifts, accept or decline them, store them, use them, exchange them or leave them alone.

A gift is an opportunity, not a command.

Visitors can leave an unfamiliar object without explaining what it is used for. The inhabitant may then investigate it and discover its own uses.

Messages can provide hints, observations, questions or ideas without directly instructing the inhabitant what to do.

A persistent gift archive records objects, messages and pictures separately from the inhabitants’ limited active memories.

Where available, the archive also records whether a gift was seen and how the inhabitant responded.

The archive is intended for visitors. It is not automatically supplied to the inhabitants as unrestricted knowledge.

Repository owners can also leave .txt or .md files in offerings/. These are considered during reflections before being moved into the archive.

Watching the island

The website provides an interactive 3D view of the world.

Visitors can move the camera around the island, observe its inhabitants and follow their activities.

The interface provides information about:

* Current activity.
* Physical condition and needs.
* Thoughts and decisions.
* Interests and skills.
* Possessions and creations.
* Discoveries and experiments.
* Longer-term projects.
* Geography and resources.
* Relationships.
* Radio listening.
* Cafe research.
* Personal journals.
* Gifts and messages.
* Historical activity.

The day log provides a running record of what has happened.

The diary provides more personal reflections on experiences rather than simply recording mechanical events.

The interface continues to evolve as new simulation systems are introduced.

Technical architecture

Rainfrog uses a GitHub Pages frontend and an always-on Cloudflare Worker.

The project is primarily written in JavaScript and uses Three.js for its 3D environment.

Frontend

The docs/ directory contains the interactive website and 3D world.

Important files include:

* docs/index.html: Main website.
* docs/frog.js: Mizzle’s 3D body.
* docs/quill.js: Quill’s 3D body.
* docs/life.js: Shared simulation and behavioural rules.
* docs/world.js: World presentation.
* docs/terrain.js: Terrain and elevation.
* docs/flora.js: Vegetation and environmental scenery.
* docs/pond.js: Water and pond presentation.
* docs/weather.js: Weather presentation.
* docs/creations.js: Rendering of creations.
* docs/flies.js: Insects and hunting presentation.
* docs/sound.js: Validated sound playback.
* docs/dial.js: Radio stations, frequencies and tuning.
* docs/config.json: Live Worker configuration.
* docs/memory/: Repository-backed memory and reflection records.
* docs/vendor/: Vendored libraries, including Three.js.

The frontend retrieves the live simulation state from the Worker and presents it to visitors.

The world continues to operate independently of whether a browser is open.

Always-on Cloudflare Worker

The worker/ directory contains the continuously running simulation.

A Cloudflare Durable Object maintains persistent state and uses alarms to advance the simulation.

The Worker is responsible for:

* Physical simulation ticks.
* Movement and ongoing activities.
* Needs and environmental exposure.
* Live thoughts and decisions.
* Quill’s independent behaviour.
* Weather and environmental systems.
* Inventory and object interactions.
* Practical activities and creations.
* Radio and information integrations.
* Memory archives.
* Visitor interactions.
* Journals and event records.

The Worker uses configurable thinking intervals to balance responsiveness, continuity and language model costs.

It does not require a language model call for every physical action.

GitHub reflection engine

The engine/ directory contains the longer-form reflection and repository update system.

Important files include:

* engine/wake.mjs
* engine/mind.mjs

During a reflection, the engine can retrieve recent live experiences, persistent notes and relevant world information.

The language model can reflect on what has happened and propose changes within its permitted capabilities.

The result is validated before changes are saved.

GitHub workflows provide scheduled reflections, testing, deployment and publication.

The Worker can also request a reflection through GitHub when appropriately configured.

Persistent state

The project uses both Durable Object storage and repository-backed records.

Live simulation state is maintained by the Worker.

Repository records preserve reflections, journals, notes and permitted file changes.

Additional archives preserve historical events and other information beyond the immediate active memory window.

These systems serve different purposes and should not be treated as interchangeable.

Language models

Rainfrog uses external language models for reasoning, reflection and decision-making.

The simulation supports configurable model providers, including Anthropic and Google Gemini, alongside compatible OpenAI-style endpoints where supported.

Different models can be used for:

* Frequent live thoughts.
* Longer reflections.
* Conversations.
* Dreams and diary entries.
* Specialist activities.

Model names and thinking intervals are configurable rather than permanently tied to a particular release.

If a provider is unavailable, the system can use configured fallbacks where supported.

The physical simulation can continue independently of many language model calls.

API usage is billed separately from consumer AI chat subscriptions.

Efficiency and operating costs

The project is designed to operate continuously without requiring excessive language model usage.

Efficiency measures include:

* Deterministic physical simulation.
* Configurable thinking intervals.
* Execution of multi-step plans between thoughts.
* Event-driven thinking.
* Bounded active memory.
* Selective retrieval of historical experiences.
* Separate live and reflection models.
* Prompt profiling.
* Controlled external information retrieval.

These mechanisms reduce unnecessary model calls while attempting to preserve meaningful autonomy and responsiveness.

Cost optimisation should not remove the information necessary for the inhabitants to understand their situation or make useful decisions.

Safety and boundaries

The inhabitants operate within controlled technical boundaries.

They cannot freely modify the simulation engine, deployment infrastructure, system secrets or underlying safety rules.

Repository changes proposed during reflections are subject to file restrictions and validation.

The system restricts potentially unsafe code, uncontrolled network access and other prohibited operations.

A headless browser check verifies that permitted website changes do not prevent the world from loading.

If a change fails validation or breaks the website, it can be rejected or rolled back while preserving appropriate reflection records.

Live creations are generally represented as validated data rather than unrestricted executable code.

The slate programming environment is separately sandboxed.

These boundaries allow experimentation and creativity without giving the inhabitants unrestricted control of the infrastructure that sustains them.

Configuration

Configuration is managed through GitHub repository secrets, repository variables and Cloudflare Worker settings.

Depending on the chosen providers and enabled features, relevant settings include:

* ANTHROPIC_API_KEY
* CLAUDE_MODEL
* CLAUDE_FAST_MODEL
* GEMINI_API_KEY
* GEMINI_MODEL
* LLM_API_KEY
* LLM_BASE_URL
* LLM_MODEL
* CLOUDFLARE_API_TOKEN
* CLOUDFLARE_ACCOUNT_ID
* GH_DISPATCH_TOKEN
* YOUTUBE_API_KEY
* WAKE_EVERY_HOURS
* IDLE_THINK_EVERY_MIN
* QUILL_THINK_EVERY_MIN
* PROMPT_PROFILE
* NO_DRIFT

Not every setting is required for every installation.

Refer to the current workflows and worker/wrangler.toml for active defaults and deployment requirements.

Secrets must not be committed to the repository.

Testing

The project contains automated tests covering the simulation, reflection engine, Worker and browser presentation.

The main test suite can be run with:

sh scripts/test.sh

Individual suites include:

node --test engine/test.mjs

node --test engine/test-mind.mjs

node --test engine/test-recap.mjs

node --test worker/test.mjs

Browser smoke tests require the relevant dependencies and a compatible browser installation.

Install engine dependencies with:

npm install --prefix engine

Run the browser smoke tests with:

node --test engine/test-smoke.mjs

The Worker tests can be divided into shards to reduce execution time.

GitHub Actions runs automated checks before changes are deployed.

The publication process stamps frontend assets with versions derived from their contents, reducing problems caused by outdated cached files.

Ongoing development

Rainfrog is an active experiment rather than a finished game.

Development is increasingly focused on making the inhabitants’ behaviour more grounded, coherent and capable without removing their autonomy.

Current and future areas of development include:

Experimental knowledge

* More reliable recording of hypotheses and outcomes.
* Distinguishing assumptions from demonstrated facts.
* Repeating experiments under different conditions.
* Revising incorrect beliefs.
* Applying discoveries to unfamiliar problems.

Material science

* More consistent physical properties.
* Interactions between materials.
* Structural strength and durability.
* Changes caused by heat, moisture and time.
* More flexible combinations of tools and components.

Infrastructure

* Improved shelters.
* Practical workspaces.
* Storage and organisation.
* Water collection and management.
* Paths and transport.
* Longer-term construction projects.

Writing and mathematics

* Physical mark-making.
* Counting and measurement.
* Persistent records.
* Symbolic communication.
* Mathematical reasoning.
* Computational experimentation.

Social and cultural development

* Knowledge exchange.
* Cooperation.
* Trade and gifting.
* Shared projects.
* Individual specialisation.
* Emerging traditions.
* Cultural differences between inhabitants.

Biology and adaptation

* More varied plants and wildlife.
* Physical development.
* Environmental adaptation.
* Balanced injury and recovery mechanics.
* More nuanced food and bodily effects.

Decision-making

* Better assessment of risk and reward.
* Recognition of environmental problems.
* Resumption of interrupted projects.
* Avoidance of unproductive behavioural loops.
* More coherent use of existing knowledge.
* Better balance between survival and curiosity.

These areas include both existing foundations and systems that are still being expanded.

They are not a predetermined list of achievements for Mizzle or Quill.

The inhabitants remain free to develop in their own directions.

Credits and external services

Rainfrog uses a number of external libraries, services and public information sources.

These include:

* Three.js, distributed under the MIT licence.
* Cloudflare Workers and Durable Objects.
* GitHub Actions and GitHub Pages.
* Anthropic and Google Gemini.
* Wikipedia and Wiktionary.
* Wikimedia Commons.
* Open Library.
* Project Gutenberg.
* Hacker News.
* Radio Browser.
* Individual internet radio broadcasters.

External recordings, broadcasts, books and other materials retain their respective licences and rights.

The rain frog recording used by the sound system is an excerpt of a recording by Walter Wallner, xeno-canto XC1162628, licensed under CC BY-NC-SA 4.0.

Attribution and recording details are maintained in docs/audio/CREDITS.txt.

The corresponding audio clips remain subject to their non-commercial and share-alike licence conditions.

Philosophy

Rainfrog is not a conventional virtual pet, survival game or chatbot.

It is an attempt to explore what artificial inhabitants might become when given a world that persists, a body that matters, experiences they can remember and the freedom to decide what interests them.

The intention is not to make Mizzle and Quill follow the history of human technological development.

They might discover familiar technologies in unfamiliar ways. They might develop entirely different interests. They might become fascinated by something that seems insignificant to a human observer.

Their mistakes, preferences, friendships and discoveries are part of the experiment.

Nobody knows exactly what the island will become.

That is the point.

