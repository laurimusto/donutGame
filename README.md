# Donut Downhill

Pull a giant donut back in a slingshot, let go, and roll it down the street into
a cup of coffee. The donut starts out lumpy. You roll it round, or shape it with
your finger. A short school teaches it. Then come thirteen streets with their own
good and bad sides, one street that nobody talks about, ghosts to race, challenges,
time records, a new Daily Street every day, an Endless Run on a new street every time, a Road Trip without end, twelve
upgrades with fifteen levels each, and pastries that should not roll but do.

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

On a phone you choose how to steer, with the round button on the first screen:

- **Swipe:** the donut moves as far as your finger. Swipe up to jump.
- **Buttons:** hold left or right.
- **Tilt:** lean the phone, tap to jump.

Calm, Normal and Quick set how much one move does. `npx tsx tools/steering.ts`
measures how well a simulated person steers with each of them.
Keys: space = launch / fire soda, arrows = steer, arrow up = jump, enter = again.
Before the launch, drag to the side or use the arrows to look around.

To try the shop without paying, put `VITE_SHOP=test` in a file named `.env.local`.
`VITE_ADS=test` in the same file shows pretend ads.

## Counting where new players stop

The game can count four steps: loaded, tutorial done, first run, third run. It sends
only the name of the step. It is off until it has an address:

1. Put the folder `server/count` on any web hosting with PHP 7.4 or newer. PHP needs to be allowed to write in it.
2. On GitHub: Settings, Secrets and variables, Actions, Variables. Add `COUNT_URL` with the https address of that folder, with a slash at the end. The next build uses it.

Open the address in a browser to see the totals. Everybody who knows it can see them too.
`public/privacy.html` tells players about it.

## Two branches

`main` is what players see: every push to it puts a new version online. Work on
`dev`. GitHub tests every push there (workflow `dev.yml`) and changes nothing for
players. When a version is ready, open a pull request from `dev` to `main`.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Checks physics, streets, upgrades, points, saving and the shop |
| `npm run balance` | Bots play whole careers and road trips, and print how long everything takes. Add `-- streets`, `-- careers`, `-- trips`, `-- starts` or `-- challenges` for one part |
| `npm run ghosts` | Records Bagel, Pretzel and Croissant again. Do it after changing a street or a medal. Takes about 30 minutes; add a street, such as `-- moon-cake`, to do only that one |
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
| No ads | Non-Consumable | €2.99 | `donutdownhill.remove_ads` |
| Baker's box | Non-Consumable | €4.99 | `donutdownhill.bakers_box` |

| Game Center leaderboard | Kind | Id |
| --- | --- | --- |
| Daily Street | Recurring, every day at 00:00 UTC | `donutdownhill.score.daily` |
| Road Trip | Classic | `donutdownhill.score.road_trip` |
| Endless Run | Classic | `donutdownhill.score.endless` |
| Toy Room | Classic | `donutdownhill.score.toy_room` |
| Cloud Nine | Classic | `donutdownhill.score.cloud_nine` |
| Neon Arcade | Classic | `donutdownhill.score.neon_arcade` |
| Bakery Hill | Classic | `donutdownhill.score.bakery_hill` |
| Winter Market | Classic | `donutdownhill.score.winter_market` |
| Candy Forest | Classic | `donutdownhill.score.candy_forest` |
| Donut Beach | Classic | `donutdownhill.score.donut_beach` |
| Harbour Run | Classic | `donutdownhill.score.harbour_run` |
| Cinnamon Canyon | Classic | `donutdownhill.score.cinnamon_canyon` |
| Farm Road | Classic | `donutdownhill.score.farm_road` |
| Foggy Moor | Classic | `donutdownhill.score.foggy_moor` |
| Rainy Avenue | Classic | `donutdownhill.score.rainy_avenue` |
| Night Fair | Classic | `donutdownhill.score.night_fair` |
| Frozen Lake | Classic | `donutdownhill.score.frozen_lake` |
| Lava Peak | Classic | `donutdownhill.score.lava_cake_peak` |
| Moon Cake | Classic | `donutdownhill.score.moon_cake` |
| ? ? ? (Midnight Fridge) | Classic | `donutdownhill.score.midnight_fridge` |

All lists: whole number, high to low.

**2. Ads.** Leave them out of the first version. To switch them on later:

1. Open an AdMob account, add the app, and make one rewarded and one interstitial ad unit.
2. Publish a consent message for Europe in AdMob under Privacy & messaging.
3. Put AdMob's `app-ads.txt` at the top of your own website, and enter that website as the marketing address in App Store Connect.
4. On GitHub, under Settings > Secrets and variables > Actions > Variables, add `ADMOB_APP` (the id with `~`), `ADMOB_REWARD` and `ADMOB_BREAK` (the ids with `/`).

The next version has ads. Never tap the ads in your own game: Google closes accounts for that.
To see ads on an iPhone without any account, start the workflow "iOS app" by hand and tick
"sample ads".

**3. Send a version.** Put the four secrets named in
`.github/workflows/release.yml` into the GitHub environment `app-store`, then:

```bash
git tag v0.10.1 && git push origin v0.10.0
```

The workflow tests, builds, signs and sends it to TestFlight.

## Licences

Own work: all code, textures, models and sounds. The textures are drawn by the
code in `tools/textures`, the sounds by `src/audio/SoundKit.ts`.
Others: Three.js (MIT), Capacitor and its plugins (MIT), Native Purchases
(MPL-2.0, unchanged), Game Center plugin (MIT), AdMob plugin (MIT),
the font Bagel Fat One (SIL OFL 1.1).
