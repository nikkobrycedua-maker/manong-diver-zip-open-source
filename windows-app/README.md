# Windows app

The Windows app is the web game inside [Electron](https://www.electronjs.org) 45.8.2. These files are the whole program around it. It opens only its own game files, has no access to the internet, and keeps your progress in `%APPDATA%\Manong Diver`.

To run it from the source, with [Node.js](https://nodejs.org) installed:

1. Make a folder `game` in this folder, and copy the game into it: `index.html`, `css`, `js`, `models`, `photos`, `pictures`, `sounds`, `LICENSE` and `CREDITS.md`.
2. In this folder, run `npm install --no-save electron@45.8.2`.
3. Run `npx electron .`

The Windows version is the official Electron for Windows with these files, and the `game` folder, in `resources/app`.
