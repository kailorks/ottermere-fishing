# Ottermere

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kailorks/ottermere-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kailorks/ottermere-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**A fishing day, dawn to lamplight.** Bramble the otter rows the skiff *Pebble* out on Ottermere and fishes from 05:00 until the pier lamps go out at 23:30. Everything is drawn and synthesised in code: no image or sound files, no network.

![Dusk at the Sunken Bridge: a Needle Pike leaps on the line, the day's ledger beside the water](screenshots/1-fight.jpg)

## How it plays

- **Cast:** hold the mouse to swing the power meter, release to throw. The rod sets the reach (a marked band on the water), the lure sets how deep and how far off fish notice it.
- **Read the float:** nibbles only twitch it. Strike (click or Space) when it **plunges** under a bold **!**. Strike early and the fish spooks; too late and it steals the bait.
- **Fight:** a hooked fish alternates **runs**, **rests** and **head-shakes**. Near the surface a fish may **leap** clear of the water: hold on, don't crank. Every run is telegraphed: the fish **turns** and thrashes for half a second first (an orange cue and a tick). Hold to reel while it rests; let go on the turn and through the run, or the line snaps (cranking against a run doubles the strain, and only the heron rod can take it); leave the line idle while it rests and it throws the hook. The tension gauge, the rod's bend and the line's colour all show the strain.
- **Spots and times:** four spots (Reedbank Shallows, Sunken Bridge, Coldspring Deep, Lantern Pier), each with its own depth, bed and fish. Ten species feed at their own hours: pike at dawn and dusk, trout in the cold morning, eels and the rare Moonscale only by lamplight. The map (M) shows rowing times and a feeding chart.
- **Weather:** each day draws its weather, forecast on the evening's market board. **Overcast** keeps the pike hunting all day; **drizzle** rings the water and brings trout up all day; **lake mist** wakes the eels and catfish by daylight and lets the glow jig shine as if it were night. The map's feeding chart marks who the weather has woken.
- **Depth:** W/S (or the wheel) sets the hook depth on the dial at the edge of the water; each species swims its own band.
- **Gear:** Heron & Hook Tackle (T) sells three rods (reach, line strength, reel speed, flex) and five lures (worm, honey dough, silver spoon, mayfly, glow jig), each loved by different fish.
- **Orders:** each morning the fishmonger posts two wanted fish with a minimum weight ("Needle Pike ≥ 3.5 kg") and pays a bonus on top of the market price when you land one. They sit in the ledger beside the water, so a day has a goal: pick the spot, hour, lure and depth for that fish.
- **The day's worth:** every fish lands with a catch card (weight, length, market price) and goes into the catch ledger beside the water. At 23:30 the market board sells the day: coins by the hour, best catch, days so far. The journal (J) records every species.
- **Kept between visits:** the purse, tackle, journal, past days and tomorrow's weather are saved in the browser; a return visit picks the run up on the morning of its day (Delete on the title starts afresh, `?fresh` ignores the save).

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Hand-in for make.fun: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
Screenshots: `node tools/shoot.mjs` renders the game's own `?shot=` scenes; `node tools/playtest.mjs` plays it with real input in headless Chrome.

## Source map

| Folder | Job |
| --- | --- |
| `game/src/session.js` | the day clock and the cast, wait, strike, fight, land loop |
| `game/src/save.js` | keeps a run between visits |
| `game/src/fish/` | species table, fish behaviour (cruise, notice, nibble, bite), the fight model |
| `game/src/gear/` | rods and lures, the cast and how a lure sinks |
| `game/src/economy/` | catch ledger, fishmonger's orders, tackle shop |
| `game/src/world/` | spots, day-clock palette, day weather |
| `game/src/render/` | sky, water, lake bed, shoreline, otter and skiff, line and float, fish painter, particles, rain and mist |
| `game/src/ui/` | HUD, ledger panel, catch card, map, shop, journal, day summary, title, weather icon |
| `game/src/audio/` | Web Audio sound synthesis |

MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
