# Plan

The marketing and income plan is a separate document. This file is about the game.

## The game

Launch, roll, earn coins, fix what annoyed you, get further. Every street ends in
a giant cup of coffee. A run takes 15 to 90 seconds.

| Part | What it does for the player |
| --- | --- |
| Five streets | Each one feels different: dry road, snow, harbour planks, gravel, night fair. Bronze opens the next one |
| Daily Street | New every day at midnight UTC. Everyone gets the same street **and the same donut**, so money cannot buy a place |
| Points | Metres, coins, smashes, near misses, flights. Quick feats in a row multiply up to 5x |
| Rivals | Bagel, Pretzel and Croissant hold bronze, silver and gold. They are characters, not fake players |
| Missions | 30 small goals, three open at a time |
| Upgrades | 8 upgrades with 10 levels. Each one fixes one annoying thing |
| Looks | 17 icings, 11 toppings, 9 trails. For coins or medals. They never change how the donut rolls |

After each run the sheet shows who is next on the list, what slowed the donut
down, and the one upgrade that would have helped most.

What is left out on purpose: streaks that punish a day off, countdown sales,
random boxes and notifications. They work for a week and then cost ratings, and
regulators in Europe are going after them.

## Decisions

| Decision | Why |
| --- | --- |
| TypeScript + Three.js, not Swift | Swift needs Xcode, and Xcode needs a Mac. This runs on Windows, and you see a change on the phone in a second. |
| Capacitor 8, not 9 | Version 9 needs Xcode 27. The standard GitHub Mac image uses Xcode 26. |
| Own physics, not an engine | A donut is one simple shape. Own code gives exact formulas, 240 steps per second, and tests you can read. |
| Textures and sounds from code | No licences to worry about, and `npm run textures` can change them all. |
| Game Center, not an own server | Free, Apple handles names and cheating, and there is no personal data to protect. |
| StoreKit 2 straight, no payment service | One player pays at most a few euros. A middleman adds an account, a fee and a privacy text. |

## Physics

The donut is a solid torus: 1.1 m across, 69 kg.

| Effect | Formula | Upgrade that changes it |
| --- | --- | --- |
| Slingshot | E = ½·k·x² | Liquorice band raises k |
| Friction | F ≤ μ·N | Sprinkle studs raise μ and win back lost grip on snow and icing |
| Rolling resistance | F = c·N | Butter glaze and dense dough lower c |
| Falling flat | F = μ·N with a lower μ on the sides | Butter glaze: slides on instead of stopping |
| Wind | F = ½·ρ·C·A·v² | Dense dough: same wind, more mass |
| Spin | v = v₀ / (1 + β), β = I / (m·r²) = 0.52 | None. Starting to spin costs a third of the launch speed |
| Hop | h = v² / 2g | Jelly core |
| Crash | bounces over the roof with part of its speed | Crispy crust |
| Soda jet, caramel arrows | constant push | Fizz bottle |
| Floating | Archimedes | None. Dough is lighter than coffee |

The clock runs 1.35 times faster than real life (`PLAY_SPEED` in `Run.ts`),
because a donut this big looks slow on a small screen.

Steering only turns and leans the donut. The road pushes it sideways through
friction, so every surface steers differently without any special rules.

## Structure (OOP)

```
src/
  physics/   DonutBody, Contact, PhysicsWorld, forces/*     no graphics, no game rules
  level/     Level, StreetDesigner, pieces/*, streets/*     a street is only data
  mods/      DonutMod and its subclasses, ModLoadout        one class per upgrade
  looks/     Cosmetic, catalogue, Wardrobe
  game/      Game, Run, PlayerProfile, Coach, missions/*    rules
             states/*                                       one state per screen
  shop/      Product and its subclasses, Shop, Till         knows nothing about coins on screen
  render/    GameScene, StreetSet, themes/*, scenery/*      reads the physics, never changes it
  ui/  audio/  input/  save/  platform/
tools/       textures, balance bot, clip studio
tests/       more than 270 tests
```

Rules that keep it clean:

- **New upgrade** = new subclass of `DonutMod` + one line in `MOD_CATALOGUE`.
- **New street** = one file in `level/streets/`. A new look = one file in `render/themes/`.
- **New product** = new subclass of `Product` + one line in `PRODUCTS`.
- **New mission** = one line in `missions/catalogue.ts`.
- **New force** = new class with `apply()`. The solver stays untouched.
- `physics/` never imports from `render/`, `ui/` or `game/`.

## Balance

`npm run balance` lets a bot play a whole career. Last result:

| Player | All streets open | All 15 medals |
| --- | --- | --- |
| Good | after 13 minutes | after 1 hour |
| Average | after 22 minutes | after 2.4 hours |
| Average, with double coins | after 14 minutes | after 1.4 hours |
| Beginner | after 35 minutes | not within 3.5 hours |

Nothing is locked behind money. A bag of coins saves time, it does not open anything.

## Next phases

One branch per phase. Commit when a small part works and the tests pass. Merge
into `main` when the "done when" line is true. Every push to `main` builds the app.

| Phase | Branch | Done when |
| --- | --- | --- |
| 1. Streets, points, shop | `feature/streets-and-shop` | Done: this version |
| 2. Feel on a real iPhone | `feature/feel` | 60 frames per second on the oldest phone you can borrow, and 5 friends reach 100 m without help |
| 3. Web portals | `feature/portals` | The game is live on itch.io and CrazyGames, and at least 20 of 100 players come back the next day |
| 4. App Store | `release/1.0` | TestFlight build accepted, and one test purchase works in the sandbox |
| 5. Clips on autopilot | `feature/auto-posts` | A clip is posted every day for two weeks without you |

## Known limits

- The Daily Street comes from the date of the phone. Somebody who changes the date
  can practise the street of tomorrow. Stopping that needs a server.
- Coins live on the phone. Double coins can be restored on a new phone, coins cannot.

## Not checked yet

- The iOS build and the TestFlight upload: they need GitHub's Mac, and the upload
  needs your Apple Developer account. Both have never run.
- Real purchases and Game Center: tested against stand-ins, never against Apple.
- Speed, sound and vibration on a real iPhone.
