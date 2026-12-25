# Plan

The marketing and income plan is a separate document. This file is about the game.

## The game

Launch, roll, earn coins, fix what annoyed you, get further. You start with a
lumpy donut and a weak slingshot. Every street ends in a giant cup of coffee.
A run takes 15 to 100 seconds.

| Part | What it does for the player |
| --- | --- |
| Ten streets | Each one feels different: dry road, snow, chocolate, harbour planks, sand, gravel, rain, night fair, lava, moon. Bronze opens the next one |
| Harder on the way down | The further you roll, the more stands in the way: parked cars, oncoming ones, rolling pins that sweep across, sticky syrup. Every street is harder than the one before. A way past everything always stays open |
| Special roads | Red ones are risky: an upper floor without rails, with holes and many coins. Mint ones are safe: a bridge with rails. Purple ones are pure luck: three doors, and nobody knows what is behind them. Luck never costs coins or money |
| Daily Street | New every day at midnight UTC. Everyone gets the same street **and the same donut**, so money cannot buy a place |
| Road Trip | No end. Every street is random and has a twist: traffic, fog, low gravity, a giant donut. After every cup you take one of three recipes along. Three donuts, then the trip is over. Again the same donut for everyone |
| Ghosts | Bagel, Pretzel and Croissant roll next to you on every street. Beat all three, and you race your own best run. On a Road Trip you see your last try |
| Golden crumbs | Three are hidden on every street: on the pavement, high in the air, behind something parked, or on an upper floor. Each one can be found once |
| Points | Metres, coins, smashes, near misses, flights. Quick feats in a row multiply up to 5x |
| Rivals | Bagel, Pretzel and Croissant hold bronze, silver and gold. They are characters, not fake players |
| Missions | 43 small goals, three open at a time. After the last one come new ones without end |
| Pink icing | Pushes the donut while it rolls on it. The arrows show where to |
| Power-ups | Six kinds in bubbles: espresso (speed), honey magnet (coins), sugar glass shield (one free crash), giant (flattens cars), marshmallow (big jump), double sugar (points) |
| Shape | Roll the lumps out with the rolling pin, or draw your own outline with a finger. Round rolls best, a star hops |
| Upgrades | 11 upgrades with 10 levels: 8 for the donut, 3 for the slingshot. Each one fixes one annoying thing |
| Looks | 20 icings, 13 toppings, 11 trails. For coins, medals, golden crumbs, or cups on a Road Trip. They never change how the donut rolls |

Why come back? Each of these gives another reason:

- **For one more run:** the next score to pass counts down on the screen, and the
  ghost is right there in front of you.
- **For another evening:** no two Road Trips are the same. 21 recipes and 11 twists
  come in another order every time.
- **For weeks:** 30 medals, 30 golden crumbs, a new Daily Street and new missions.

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

The donut is a solid torus: 1.1 m across, 69 kg. Its outline is a list of 60
radii, so it can have any shape.

| Effect | Formula | Upgrade that changes it |
| --- | --- | --- |
| Slingshot | E = ½·k·x² | Liquorice band raises k, bigger posts raise x |
| Launch without sliding | The band presses a little above the middle, at I / (m·R). Then the donut leaves already rolling | None |
| Lumps | The road pushes at the lowest point of the outline. If that is not under the middle, the donut hops and brakes. Above 7 m/s dough is too soft to feel all of it | Rolling pin makes the outline rounder |
| Friction | F ≤ μ·N | Sprinkle studs raise μ and win back lost grip on snow and icing |
| Rolling resistance | F = c·N | Butter glaze and dense dough lower c |
| Falling flat | F = μ·N with a lower μ on the sides | Butter glaze: slides on instead of stopping |
| Wind | F = ½·ρ·C·A·v² | Dense dough: same wind, more mass |
| Landing | Only the lowest point of the ring touches first. The rest of the speed stays | Jelly core bounces more |
| Jump | h = v² / 2g. Every donut can jump 0.9 m, which clears every hole at 55 km/h | Jelly core: up to 2.6 m, over a car |
| Crash | bounces over the roof with part of its speed | Crispy crust |
| Soda jet, caramel, pink icing, espresso | constant push | Fizz bottle, caramel runway |
| Floating | Archimedes | None. Dough is lighter than coffee |

The clock runs 1.35 times faster than real life (`PLAY_SPEED` in `Run.ts`),
because a donut this big looks slow on a small screen.

Steering only turns and leans the donut. The road pushes it sideways through
friction, so every surface steers differently without any special rules.

Every street goes down in steps: a steep hill (28 to 37 %), a flat part, then a
short climb with icing on it. The donut always ends lower than it started.

## Structure (OOP)

```
src/
  physics/   DonutBody, Contact, PhysicsWorld, forces/*     no graphics, no game rules
  level/     Level, StreetDesigner, pieces/*, streets/*     a street is only data
  mods/      DonutMod and its subclasses, ModLoadout        one class per upgrade
             ShapeBench                                     the outline the player draws
  looks/     Cosmetic, catalogue, Wardrobe
  game/      Game, Run, PlayerProfile, Coach, missions/*    rules
             powerups/*                                     one class per power-up
             outings/*                                      a street, the Daily Street or a trip:
                                                            which donut, whose ghosts, what counts
             trip/*                                         one class per recipe and per twist
             ghosts/*                                       runs written down and played again
             states/*                                       one state per screen
  shop/      Product and its subclasses, Shop, Till         knows nothing about coins on screen
  render/    GameScene, StreetSet, themes/*, scenery/*      reads the physics, never changes it
  ui/  audio/  input/  save/  platform/
tools/       textures, balance bot, clip studio
tests/       more than 500 tests
```

Rules that keep it clean:

- **New upgrade** = new subclass of `DonutMod` + one line in `MOD_CATALOGUE`.
- **New street** = one file in `level/streets/`. A new look = one file in `render/themes/`.
- **New power-up** = new subclass of `PowerUp` + one line in `POWER_UPS`, and a kind in `PowerUpField.ts`.
- **New recipe** for the Road Trip = new subclass of `Recipe` + one line in `RECIPES`, and a picture in `ui/recipeIcons.ts`.
- **New special road** = new subclass of `StreetPiece` in `pieces/special.ts` + one line in `SPECIAL_ROADS`.
- **New thing behind a lucky door** = new subclass of `Fortune` in `level/fortunes.ts`.
- **How hard a street is** = one number, its grade, in `troubleOf()` in `TroubleMaker.ts`. `WayFinder` keeps a way open.
- **New twist** = new subclass of `Twist` + one line in `TWISTS`.
- **Changed street or medal** = record its ghosts again with `npm run ghosts`. A test tells when they do not fit any more.
- **New product** = new subclass of `Product` + one line in `PRODUCTS`.
- **New mission** = one line in `missions/catalogue.ts`, or in `EndlessMissions.ts` for one that comes back.
- **New force** = new class with `apply()`. The solver stays untouched.
- `physics/` never imports from `render/`, `ui/` or `game/`.

## Balance

`npm run balance` lets a bot play a whole career. Last result:

| Player | All ten streets open | All 30 medals |
| --- | --- | --- |
| Good | after 15 minutes | after 2.4 hours |
| Average | after 31 minutes | after 5.4 hours |
| Average, with double coins | after 28 minutes | after 6.1 hours |
| Beginner | after 1.6 hours | 20 of 30 after 6.1 hours |

This is time on the road, without the menus. The bot never gets tired and never
looks away, so expect real people to need longer. One lucky run can move these
numbers by a third, which is why double coins show no clear win here.

Medals run out after a few hours. The Road Trip does not. The middle one of 24 trips:

| Player | Cups | Time | From worst to best trip |
| --- | --- | --- | --- |
| Good | 13 | 10 minutes | 2 to 29 cups |
| Average | 4 | 4 minutes | 1 to 10 cups |
| Beginner | 1 | 2 minutes | 0 to 3 cups |

Nothing is locked behind money. A bag of coins saves time, it does not open anything.

## Next phases

One branch per phase. Commit when a small part works and the tests pass. Merge
into `main` when the "done when" line is true. Every push to `main` builds the app.

| Phase | Branch | Done when |
| --- | --- | --- |
| 1. Streets, points, shop | `feature/streets-and-shop` | Done |
| 2. Speed, shape, power-ups, slingshot | `feature/speed-and-shape` | Done |
| 3. Reasons to play again | `feature/replay` | Done |
| 4. Harder streets, special roads | `feature/harder-roads` | Done: this version |
| 5. Feel on a real iPhone | `feature/feel` | 60 frames per second on the oldest phone you can borrow, and 5 friends reach 100 m without help |
| 6. Web portals | `feature/portals` | The game is live on itch.io and CrazyGames, and at least 20 of 100 players come back the next day |
| 7. App Store | `release/1.0` | TestFlight build accepted, and one test purchase works in the sandbox |
| 8. Clips on autopilot | `feature/auto-posts` | A clip is posted every day for two weeks without you |

## Known limits

- A player who closes the app in the middle of a bad roll on a Road Trip gets that
  donut back. Taking it away would also punish everyone who gets a phone call.
- The Daily Street comes from the date of the phone. Somebody who changes the date
  can practise the street of tomorrow. Stopping that needs a server.
- Coins live on the phone. Double coins can be restored on a new phone, coins cannot.

## Not checked yet

- The TestFlight upload: it needs your Apple Developer account and has never run.
  The unsigned iPhone build works on GitHub since 25 December 2026, but nobody has
  opened it on an iPhone yet.
- Real purchases and Game Center: tested against stand-ins, never against Apple.
- Speed, sound and vibration on a real iPhone.
