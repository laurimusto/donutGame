# Donut Downhill

Pull a giant donut back in a slingshot, let go, and roll it down the street into
a cup of coffee. Five streets, a new Daily Street every day, highscores, eight
upgrades with ten levels each, and far too many kinds of icing.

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

Keys: space = launch / fire soda, arrows = steer, arrow up = hop, enter = again.

To try the shop without paying, put `VITE_SHOP=test` in a file named `.env.local`.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Checks physics, streets, upgrades, points, saving and the shop |
| `npm run balance` | A bot plays a whole career and prints how long everything takes |
| `npm run clip` | Films a vertical clip of today's Daily Street, with sound. Needs Chrome and ffmpeg |
| `npm run pictures` | Takes the small pictures for the menus again |
| `npm run textures` | Bakes all textures again from code |
| `npm run build` | Makes the release build in `dist/` |
| `npm run ios:sync` | Builds and copies the game into the iOS project |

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
| Bakery Hill | Classic | `donutdownhill.score.bakery_hill` |
| Winter Market | Classic | `donutdownhill.score.winter_market` |
| Harbour Run | Classic | `donutdownhill.score.harbour_run` |
| Farm Road | Classic | `donutdownhill.score.farm_road` |
| Night Fair | Classic | `donutdownhill.score.night_fair` |

All lists: whole number, high to low.

**2. Send a version.** Put the four secrets named in
`.github/workflows/release.yml` into the GitHub environment `app-store`, then:

```bash
git tag v0.2.0 && git push origin v0.2.0
```

The workflow tests, builds, signs and sends it to TestFlight.

## Licences

Own work: all code, textures, models and sounds. The textures are drawn by the
code in `tools/textures`, the sounds by `src/audio/SoundKit.ts`.
Others: Three.js (MIT), Capacitor and its plugins (MIT), Native Purchases
(MPL-2.0, unchanged), Game Center plugin (MIT), the font Bagel Fat One (SIL OFL 1.1).
