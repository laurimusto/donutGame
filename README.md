# Donut Downhill

Pull a giant donut back in a slingshot, let go, and roll it down the street into
a cup of coffee. The donut starts out lumpy. You roll it round, or shape it with
your finger. Ten streets that get harder the further you roll, with upper floors
and lucky doors, ghosts to race and gold to find, a new Daily Street every day, a Road Trip without end, highscores, eleven upgrades with ten levels
each, and far too many kinds of icing.

TypeScript + Three.js, packaged as an iPhone app with Capacitor.
How the game works inside is in [PLAN.md](PLAN.md).

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the address it prints. To play on your iPhone, use the "Network" address
while the phone is on the same Wi-Fi.

On a phone: slide to steer, swipe up or tap the arrow button to jump.
Keys: space = launch / fire soda, arrows = steer, arrow up = jump, enter = again.
Before the launch, drag to the side or use the arrows to look around.

To try the shop without paying, put `VITE_SHOP=test` in a file named `.env.local`.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Checks physics, streets, upgrades, points, saving and the shop |
| `npm run balance` | Bots play whole careers and road trips, and print how long everything takes. Add `-- streets`, `-- careers` or `-- trips` for one part |
| `npm run ghosts` | Records Bagel, Pretzel and Croissant again. Do it after changing a street or a medal. Takes about 20 minutes; add a street, such as `-- moon-cake`, to do only that one |
| `npm run clip` | Films a vertical clip of today's Daily Street, with sound. Needs Chrome and ffmpeg |
| `npm run pictures` | Takes the small pictures for the menus again |
| `npm run textures` | Bakes all textures again from code |
| `npm run build` | Makes the release build in `dist/` |
| `npm run ios:sync` | Builds and copies the game into the iOS project |

## The web version

Every push to `main` puts the newest version on
https://laurimusto.github.io/donutGame/ (workflow `pages.yml`). Anyone with the
address can play. The shop is closed there.

## Put it on a game portal

`npm run build`, then zip what is **inside** `dist/` and upload it. The shop is
closed there by itself, because portals do not allow other payments.

## Try it on an iPhone without a Mac

Apple's build tool only runs on a Mac, so GitHub lends you one.

**1. Build.** Push this folder to a GitHub repository, branch `main`. The
workflow `ios.yml` runs the tests, builds the app and stores
`DonutDownhill-unsigned.ipa` under Actions > last run > Artifacts. Mac time is
free for public repositories. Private ones use up the monthly minutes ten times
faster.

**2. Install.** On Windows, open the `.ipa` in a sideloading tool such as
Sideloadly, with the iPhone on a cable. The tool signs the app with an Apple ID,
so use a spare one, not your main account. With a free Apple ID the app stops
after 7 days and must be installed again. iOS will also ask you to turn on
Developer Mode in Settings > Privacy & Security. Shop and highscore lists stay
closed in this version.

## Release it on the App Store

Needs a paid Apple Developer account, and the Paid Apps agreement with your bank
and tax details in App Store Connect.

**1. Create this in App Store Connect.** The app has the bundle ID
`io.github.laurimusto.donutdownhill`. The ids below must match exactly.

| In-App Purchase | Type | Price | Id |
| --- | --- | --- | --- |
| Bag of coins | Consumable | €0.99 | `donutdownhill.coins_small` |
| Bucket of coins | Consumable | €1.99 | `donutdownhill.coins_medium` |
| Truck of coins | Consumable | €4.99 | `donutdownhill.coins_large` |
| Double coins | Non-Consumable | €1.99 | `donutdownhill.double_coins` |
| Upgrade box | Consumable | €0.99 | `donutdownhill.upgrade_box` |

| Game Center leaderboard | Kind | Id |
| --- | --- | --- |
| Daily Street | Recurring, every day at 00:00 UTC | `donutdownhill.score.daily` |
| Road Trip | Classic | `donutdownhill.score.road_trip` |
| Bakery Hill | Classic | `donutdownhill.score.bakery_hill` |
| Winter Market | Classic | `donutdownhill.score.winter_market` |
| Candy Forest | Classic | `donutdownhill.score.candy_forest` |
| Harbour Run | Classic | `donutdownhill.score.harbour_run` |
| Cinnamon Canyon | Classic | `donutdownhill.score.cinnamon_canyon` |
| Farm Road | Classic | `donutdownhill.score.farm_road` |
| Rainy Avenue | Classic | `donutdownhill.score.rainy_avenue` |
| Night Fair | Classic | `donutdownhill.score.night_fair` |
| Lava Peak | Classic | `donutdownhill.score.lava_cake_peak` |
| Moon Cake | Classic | `donutdownhill.score.moon_cake` |

All lists: whole number, high to low.

**2. Send a version.** Put the four secrets named in
`.github/workflows/release.yml` into the GitHub environment `app-store`, then:

```bash
git tag v0.5.1 && git push origin v0.5.1
```

The workflow tests, builds, signs and sends it to TestFlight.

## Licences

Own work: all code, textures, models and sounds. The textures are drawn by the
code in `tools/textures`, the sounds by `src/audio/SoundKit.ts`.
Others: Three.js (MIT), Capacitor and its plugins (MIT), Native Purchases
(MPL-2.0, unchanged), Game Center plugin (MIT), the font Bagel Fat One (SIL OFL 1.1).
