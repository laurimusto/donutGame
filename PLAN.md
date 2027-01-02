# Plan

The marketing and income plan is a separate document. This file is about the game.

## The game

Launch, roll, earn coins, fix what annoyed you, get further. You start with a
lumpy donut and a weak slingshot. Every street ends in a giant cup of coffee.
A run takes 15 to 100 seconds.

| Part | What it does for the player |
| --- | --- |
| Donut School | The first street of every new player, about one minute. It shows one thing at a time: steer, icing, power-up, jump, lucky door, syrup, coffee. Nobody can get stuck there, and it can be skipped |
| Seventeen streets | Each one has its own good and bad sides, and the street list shows them: snow is slippery but forgives a crash, sand grips but rolls slowly, lava burns, fog and rain hide what is coming, the lake is pure ice. Bronze opens the next one. The last street is secret |
| Challenges | Three on every street, shown in the street list. One of them is always a race against the clock |
| Time records | The best time on every street, with the gap to it at 25, 50 and 75 % of the way |
| Soft or hard start | A hard pull gives top speed. A soft one gives up to 50 % more points, up to 60 % more for coins, easier steering and quicker jumps |
| Steering | Swipe, two buttons, or tilting, each in Calm, Normal or Quick. All three choose where the donut goes, not how hard it is pushed, and it straightens itself. So it does not swing |
| Harder on the way down | The further you roll, the more stands in the way: parked cars, oncoming ones, rolling pins that sweep across, sticky syrup. Every street is harder than the one before. A way past everything always stays open |
| Special roads | Red ones are risky: an upper floor without rails, with holes that only a jump clears. Some have one big gap, some are hardly broader than the donut. Reaching the end pays 40 coins, a hole 12 to 26, and the last piece has two rows of coins. Mint ones are safe: a bridge with rails. Purple ones are pure luck: three doors, and nobody knows what is behind them. Luck never costs coins or money |
| Daily Street | New every day at midnight UTC. Everyone gets the same street **and the same donut**, so money cannot buy a place |
| Endless Run | Twelve worlds in a random order, joined by tunnels: more than 30 km. Your own donut, no medals. Every world is fuller, narrower and flatter than the last. Whoever reaches the end gets the Infinity Donut, a secret look; the only hint is "Endless may not be endless" |
| Flying and swinging | Saucers, storm clouds, bees, gulls, ghosts, snowballs, tumbleweed and balls on ropes. Each kind belongs to certain streets |
| Tunnels | Hollow Swiss rolls with party lights: coins from wall to wall, or rolling pins |
| Hidden treasure | Under about half of the bridges stands a chest with 60 coins. No sign points to it |
| Narrow passages | On harder streets the road is full from house to house, three times in a row, except for one gap of about two metres |
| Road Trip | No end. Every street is random and has a twist: traffic, fog, low gravity, a giant donut. After every cup you take one of three recipes along. Three donuts, then the trip is over. Again the same donut for everyone |
| Ghosts | Bagel, Pretzel and Croissant roll next to you on every street. Beat all three, and you race your own best run. On a Road Trip you see your last try |
| Golden crumbs | Three are hidden on every street: on the pavement, high in the air, behind something parked, or on an upper floor. Each one can be found once |
| Points | Metres, coins, smashes, near misses, flights. Quick feats in a row multiply up to 5x |
| Rivals | Bagel, Pretzel and Croissant hold bronze, silver and gold. They are characters, not fake players |
| Missions | 43 small goals, three open at a time. After the last one come new ones without end |
| Pink icing | Pushes the donut while it rolls on it. The arrows show where to |
| Power-ups | Six kinds in bubbles: espresso (speed), honey magnet (coins), sugar glass shield (one free crash), giant (flattens cars), marshmallow (big jump), double sugar (points). Which one hangs where changes with every run |
| Shape | Roll the lumps out with the rolling pin, or draw your own outline with a finger. Round rolls best, a star hops |
| Upgrades | 11 upgrades with 10 levels: 8 for the donut, 3 for the slingshot. Each one fixes one annoying thing |
| Looks | 20 icings, 13 toppings, 11 trails. For coins, medals, golden crumbs, or cups on a Road Trip. They never change how the donut rolls |
| Pastries | Bagel, cookie, cinnamon roll and three secret ones. Each is better than the donut at one thing and worse at another |
| Secrets | Three strange things to do, one street behind 12 golden crumbs, and jokes on the loading, result and waiting screens |

Why come back? Each of these gives another reason:

- **For one more run:** the next score to pass counts down on the screen, and the
  ghost is right there in front of you.
- **For another evening:** no two Road Trips are the same. 21 recipes and 11 twists
  come in another order every time.
- **For weeks:** 51 medals, 51 golden crumbs, 51 challenges, a new Daily Street and new missions.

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
             challenges, Secrets, TimeBook, StartStyle      small books and rules
             outings/*                                      a street, the Daily Street or a trip:
                                                            which donut, whose ghosts, what counts
             trip/*                                         one class per recipe and per twist
             ghosts/*                                       runs written down and played again
             states/*                                       one state per screen
  ads/       Ads, AdBreaks                                  when an ad may come, and who shows it
  shop/      Product and its subclasses, Shop, Till         knows nothing about coins on screen
  render/    GameScene, StreetSet, themes/*, scenery/*      reads the physics, never changes it
  ui/  audio/  input/  save/  platform/
tools/       textures, balance bot, clip studio
tests/       more than 700 tests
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
- **New good or bad side of a street** = one line in `TRAITS` in `level/traits.ts`. It reads the numbers of the street, so the list cannot lie.
- **New challenge** = one line in `CHALLENGES` in `game/challenges.ts`. Check it with `npm run balance -- challenges`.
- **New pastry** = one entry in `looks/bodies.ts` with something good and something bad, and one builder in `render/bodies.ts`.
- **New secret** = one entry in `game/Secrets.ts`. **New joke** = one line in `game/quips.ts`.
- **When an ad may come** = only `ads/AdBreaks.ts` decides.
- **New way to steer** = one subclass of `Control` in `input/controls/`. It asks the `Helmsman` for a place or a speed to the side. Never steer with the force itself: that made the donut swing by 5 to 7 metres.
- **New product** = new subclass of `Product` + one line in `PRODUCTS`.
- **New mission** = one line in `missions/catalogue.ts`, or in `EndlessMissions.ts` for one that comes back.
- **New force** = new class with `apply()`. The solver stays untouched.
- `physics/` never imports from `render/`, `ui/` or `game/`.

## Balance

`npm run balance` lets a bot play a whole career. Last result:

| Player | Moon Cake reached | All medals |
| --- | --- | --- |
| Good | after 21 minutes | after 88 minutes |
| Average | after 32 minutes | after 4.1 hours |
| Average, with double coins | after 39 minutes | after 2.5 hours |
| Beginner | after 83 minutes | 30 of 42 after 6.7 hours |

This is time on the road, without the menus. The bot never gets tired and never
looks away, so expect real people to need longer. One lucky run can move these
numbers by a third.

A soft start against full power, on all streets together:

| Player | Pull | Cups | Points | Coins | Crashes |
| --- | --- | --- | --- | --- | --- |
| Average | full | 9 of 84 | 28,500 | 444 | 2.2 |
| Average | half | 12 of 84 | 30,400 | 502 | 1.8 |
| Beginner | full | 0 of 84 | 3,000 | 77 | 1.1 |
| Beginner | half | 0 of 84 | 2,400 | 66 | 0.5 |

So a soft start pays a bit more, for those who can steer. A beginner with a weak
slingshot still gets further with full power.

Medals run out after a few hours. The Road Trip does not. The middle one of 24 trips:

| Player | Cups | Time | From worst to best trip |
| --- | --- | --- | --- |
| Good | 13 | 10 minutes | 2 to 29 cups |
| Average | 4 | 4 minutes | 1 to 10 cups |
| Beginner | 1 | 2 minutes | 0 to 3 cups |

Nothing is locked behind money. A bag of coins saves time, it does not open anything.

## Keeping players

The median mobile game sees 22 % of its players again the next day, the best tenth
40 % (GameAnalytics 2026). So the first minutes decide. What the game does about it:

- **Time to think.** The world runs at 82 % of its clock, the school at 70 %, and fades softly into slow motion for each text of the school (`TEMPO` in `RollState`, `SlowMotion`). All times and records use the clock of the game, so the tempo can change without breaking them.
- **No loss in the lesson.** `staysUp` in `HouseRules` keeps the donut on its edge and jumps for the player.
- **Every run ends with progress.** Coins, share of the way, points to the next street, and the upgrade that would have helped.
- **Always one more level.** Upgrades have 15 levels. From 11 on each one gives half as much.

- **Few things at once.** The first testers said: too much text, too much going on, too hard to control. Since 0.10.0 a run shows one message at a time and only numbers for feats. Until three runs are done there are no rivals, missions, looks or shop, and the HUD has only the score, the way and the jump button (`Newcomer`).
- **A hand on the wheel.** In the first three runs the donut stays upright and survives three crashes. `Guide` steers softly around cars. That help and the slower clock fade out until the eighth run.
- **A quiet first street.** Nothing stands in the middle of the first 300 m of Bakery Hill.
- **A quick start.** 4.9 s instead of 6.8 s until the first pull, and 1.9 MB instead of 3.6 MB, measured with 9 Mbit/s and without a graphics card. Not measured on a phone yet.
- **Counting the first steps.** `StepCounter` sends the name of a step once: loaded, school done, first run, third run. No ids. It is off until the build gets an address, see the README.

Next: three testers who have never seen the game. Sources are in the marketing plan.

## Earning money

| What | How | Rule |
| --- | --- | --- |
| Rewarded ad | "Watch an ad, get these coins again" after a run | The player always chooses. From the fourth run on |
| Ad between runs | Every fourth run, never twice within 3 minutes | From the eighth run on. Never after a medal, a record or a secret, and never on a Road Trip |
| No ads, €2.99 | Ends the ads between runs. The one the player chooses stays | |
| Baker's box, €4.99 | No ads, double coins, and the pastries that cost coins or medals | |
| Coins, upgrade box, double coins | €0.99 to €4.99 | Any purchase also ends the ads |

Ads are not personalised and rated for everybody, because children play too. So
Apple's tracking question is not needed. In Europe Google's consent form comes first.

**Start without ads.** The first version for the App Store should have none: ads pay
about €2 a day for every 100 daily players, and they can cost ratings that a new game
needs. Switch them on when 100 people play every day. That takes two ids, not new code.

## To the App Store

| Step | Time | Cost |
| --- | --- | --- |
| Apple Developer account | Apple names no time. People report two days to several weeks | €99 a year |
| D-U-N-S number, only for a company account | Often a few days | Free |
| Agreements, bank and tax forms, 7 products, 16 leaderboards | One evening | Free |
| First upload to TestFlight, then a week with 5 to 10 friends | 8 days | Free |
| App Review | Apple aims at 90 % within 48 hours. Plan for one rejection | Free |

Together **3 to 5 weeks**, and **€99 in the first year**. GitHub builds the app, so no
Mac is needed. AdMob, Game Center and hosting are free. Apple keeps 15 % of the sales
in its programme for small businesses. The account is the slow part, so open it first.

With ads or purchases you count as a trader in the EU, and Apple shows your contact
details in the store. A private account shows your address too, a company account only
phone and email.

## Next phases

`main` is the game that players see. Work happens on `dev` and GitHub tests every
push there. When the "done when" line is true, open a pull request from `dev` to `main`.

| Phase | Done when |
| --- | --- |
| 1 to 4. Streets, shop, shape, replay, special roads | Done |
| 5. School, traits, challenges, records, tilt, pastries, ads | Done on `dev`: version 0.6.0. Goes to `main` after you have tried it on a phone |
| 6. Feel on a real iPhone | 60 frames per second on the oldest phone you can borrow, and 5 new people pass the school without a word from you |
| 7. App Store, without ads | TestFlight build accepted, and one test purchase works in the sandbox |
| 8. Web portals | The game is live on CrazyGames, and at least 20 of 100 players come back the next day |
| 9. Ads on | 100 players a day |
| 10. Clips on autopilot | A clip is posted every day for two weeks without you |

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
- Speed, sound, vibration and tilting on a real iPhone.
- Real ads: there is no AdMob account yet, so only the pretend ones have been seen.
