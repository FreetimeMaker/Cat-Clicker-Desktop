# Cat Clicker Desktop

An offline Cat Clicker for Windows and Linux. Electron runs a new local interface; the app does not ship or load the Next.js website, and it does not use Playgama, ads, or online leaderboards. Chromium and Node.js are included in the installers.

## Run from source

Use Node.js 24 LTS or newer and npm:

```sh
npm ci
npm test
npm start
```

Click the cat, buy upgrades in the shop, and collect all 20 cats. Progress and mute settings are saved in `save-v1.json` under Electron's app data directory. Saves are local to the desktop app; browser saves are not imported. Autoclickers pause while the window is minimized and do not earn Cats when the app is closed.

## Build x64 packages

- Windows: `npm run dist:win` builds an NSIS installer (`.exe`). Without a signing certificate the installer is unsigned.
- Linux: `npm run dist:linux` builds `.deb` and `.rpm` packages. Install the Linux `rpm` tools on the build machine.
- Linux with Snapcraft: `npm run dist:snap` builds a `.snap`. Building it does not publish it to the Snap Store.

Output goes to `dist/`. The **Desktop packages** GitHub Actions workflow builds on Windows and Ubuntu and uploads separate downloadable artifacts.

## Source and license

The game economy, cat photos, and sound files are adapted or reused from [Cat-Clicker-Web](https://github.com/FreetimeMaker/Cat-Clicker-Web/tree/20d6b26b8916cdeb1dd25d02a54abb62d20623a7). See [LICENSE](LICENSE).
