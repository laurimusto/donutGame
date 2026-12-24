# Donut Downhill

Pull a giant donut back in a slingshot, let go, and roll it 1000 m down a hilly
street into a cup of coffee. Buy mods in the kitchen. Each mod changes a real
number in the physics.

TypeScript + Three.js, packaged as an iPhone app with Capacitor.
The plan and the class structure are in [PLAN.md](PLAN.md).

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the address it prints. To play on your iPhone, use the "Network" address
while the phone is on the same Wi-Fi.

Keys: space = launch / fire soda, arrows = steer, arrow up = hop, enter = again.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Checks the physics against formulas, plus level, mods and saving |
| `npm run balance` | A bot plays the whole game and prints how far each mod gets you |
| `npm run textures` | Bakes all textures again from code |
| `npm run build` | Makes the release build in `dist/` |
| `npm run ios:sync` | Builds and copies the game into the iOS project |

## Get it on an iPhone without a Mac

Apple's build tool only runs on a Mac, so GitHub lends you one.

**1. Build.** Push this folder to a GitHub repository, branch `main`. The
workflow `.github/workflows/ios.yml` runs the tests, builds the app and stores
`DonutDownhill-unsigned.ipa` under Actions > last run > Artifacts. Mac time is
free for public repositories. Private ones use up the monthly minutes ten times
faster.

**2. Install.** On Windows, open the `.ipa` in a sideloading tool such as
Sideloadly, with the iPhone on a cable. The tool signs the app with an Apple ID,
so use a spare one, not your main account. With a free Apple ID the app stops
after 7 days and must be installed again. iOS will also ask you to turn on
Developer Mode in Settings > Privacy & Security.

For TestFlight and the App Store you need a paid Apple Developer account.

## Licences

Own work: all code, textures, models and sounds. The textures are drawn by the
code in `tools/textures`, the sounds by `src/audio/SoundKit.ts`.
Others: Three.js (MIT), Capacitor (MIT), the font Bagel Fat One (SIL OFL 1.1).
