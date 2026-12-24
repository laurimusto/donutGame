# Plan

## The game

Launch, roll, earn coins, buy mods, get further. The goal of level 1 is the
coffee cup at 1000 m. A run takes 15 to 90 seconds. In bot tests a good player
needs about 8 runs, an average one about 16.

What makes it different from other launch games: after each run you see
**what slowed you down** (rolling, wind, sliding, crashes). You use that to
choose the next mod.

## Decisions

| Decision | Why |
| --- | --- |
| TypeScript + Three.js, not Swift | Swift needs Xcode, and Xcode needs a Mac. This runs on Windows, and you see a change on the phone in a second. |
| Capacitor 8, not 9 | Version 9 needs Xcode 27. The standard GitHub Mac image uses Xcode 26. |
| Own physics, not an engine | A donut is one simple shape. Own code gives exact formulas, 240 steps per second, and tests you can read. |
| Textures from code | No licences to worry about, and `npm run textures` can change them all. |

## Physics

The donut is a solid torus: 1.1 m across, 69 kg.

| Effect | Formula | Mod that changes it |
| --- | --- | --- |
| Slingshot | E = ½·k·x² | Liquorice band raises k |
| Friction | F ≤ μ·N | Butter glaze lowers μ, sprinkle studs raise it |
| Rolling resistance | F = c·N | Butter glaze and dense dough lower c |
| Wind | F = ½·ρ·C·A·v² | Dense dough: same wind, more mass |
| Spin | v = v₀ / (1 + β), β = I / (m·r²) = 0.52 | None. Starting to spin costs a third of the launch speed |
| Hop | h = v² / 2g | Jelly core |
| Soda jet | constant push for 0.9 s | Fizz bottle |
| Floating | Archimedes | None. Dough is lighter than coffee |

The clock runs 1.35 times faster than real life (`PLAY_SPEED` in `Run.ts`),
because a donut this big looks slow on a small screen.

Steering only turns and leans the donut. The road pushes it sideways through
friction. So a slippery donut is faster **and** harder to steer. That trade-off
is not scripted, it follows from the formulas.

## Structure (OOP)

```
src/
  physics/   DonutBody, Contact, PhysicsWorld, forces/*   no graphics, no game rules
  level/     Level, StreetGround, Ramp, IcingLane, Prop   a level is only data: bakeryHill.ts
  mods/      DonutMod and its subclasses, ModLoadout      one class per mod
  game/      Game, Run, PlayerProfile, states.ts          rules, one state per screen
  render/    GameScene and the views                      reads the physics, never changes it
  ui/  audio/  input/  save/  platform/
tools/       texture baking and the balance bot
tests/       45 tests
```

Rules that keep it clean:

- **New mod** = new subclass of `DonutMod` + one line in `MOD_CATALOGUE`.
- **New level** = new `LevelPlan`. No new code.
- **New force** = new class with `apply()`. The solver stays untouched.
- `physics/` never imports from `render/`, `ui/` or `game/`.

## Next phases

One branch per phase. Commit when a small part works and the tests pass. Merge
into `main` when the "done when" line is true. Every push to `main` builds the app.

| Phase | Branch | Done when |
| --- | --- | --- |
| 1. Playable core | `main` | Done: this version |
| 2. Feel on a real iPhone | `feature/feel` | 60 frames per second, and 5 friends pass 100 m without help |
| 3. Second street | `feature/level-2` | A new `LevelPlan` works without touching `physics/` |
| 4. Toppings | `feature/toppings` | Choose one of four donuts, and none of them always wins in `npm run balance` |
| 5. App Store | `release/1.0` | TestFlight build accepted. Needs a paid Apple Developer account |

## Not checked yet

- The iOS build itself: it needs GitHub's Mac. The workflow file passes a syntax
  check, but it has never run.
- Speed, sound and vibration on a real iPhone.
