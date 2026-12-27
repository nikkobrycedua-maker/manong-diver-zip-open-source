# Manong Diver

A free, open source 3D ocean diving game. You start on a small boat, check your gear, jump in, and swim down through the real ocean: 178 real animals, each at the depth where it lives, all the way to 10,935 m.

It runs in your browser or as a Windows app. It has no account, no ads and no online play, and it works without internet once you have downloaded it.

![The boat you start on](docs/pictures/boat.jpg)

| | |
| --- | --- |
| ![A green sea turtle over the seagrass](docs/pictures/turtle.jpg) | ![A whale shark next to the diver](docs/pictures/whale-shark.jpg) |
| ![The sunken jeepney with corals](docs/pictures/jeepney.jpg) | ![A giant squid in the lights of the submarine](docs/pictures/squid.jpg) |
| ![The bow of the Titanic](docs/pictures/titanic.jpg) | ![The bathyscaphe Trieste](docs/pictures/trieste.jpg) |
| ![Rescuing Unsinkable Sam](docs/pictures/sam.jpg) | ![The Customize screen](docs/pictures/customize.jpg) |

## Download

Both downloads are on the **[Releases page](../../releases/latest)**.

| Download | Size | For |
| --- | --- | --- |
| **[Manong-Diver-Windows.zip](../../releases/latest/download/Manong-Diver-Windows.zip)** | 258 MB | Playing on a Windows 10 or 11 computer (64-bit). The easiest way |
| **[manong-diver.zip](../../releases/latest/download/manong-diver.zip)** | 112 MB | The game itself, to play in a browser, put on a website, or change |

### Play on Windows

1. Download **Manong-Diver-Windows.zip**.
2. Right-click the zip and choose **Extract All**. Don't start the game from inside the zip.
3. Open the new folder and double-click **Manong Diver.exe**.

The app isn't signed, because a signature costs money every year, so Windows may show "Windows protected your PC". If you downloaded it from this page, click **More info**, then **Run anyway**.

To remove the game, delete the folder. Your progress is in `%APPDATA%\Manong Diver`.

### Play in a browser (Windows, Mac or Linux)

1. Download **manong-diver.zip** and extract it.
2. Open a terminal in that folder and start a small web server. With [Python](https://www.python.org/downloads/) installed, that is:

       python3 -m http.server

   On Windows, type `python -m http.server`.
3. Open http://localhost:8000 in Chrome, Edge or Firefox.

Opening `index.html` with a double click does not work, because a browser does not let such a page load its own files.

### Get the source code

Click the green **Code** button at the top of this page, then **Download ZIP**. Or use git, with the address that the same button shows. It holds everything in `manong-diver.zip`, plus the scripts that made the 3D models and the Windows app.

### Put it on a website

Upload the contents of `manong-diver.zip` to any host for static websites, with `index.html` at the top. There is nothing to build and no server program or database. Keep the file names exactly as they are, because many hosts tell capital and small letters apart. Read `CREDITS.md` first: it has notes about the sounds, the moves and three portraits.

## What you can do

- **Dive as far as your gear allows.** Every kind of gear has its own limit, and reaching it unlocks the next.
- **Meet 178 real animals** at their real depths and sizes. Each one you find goes into the logbook on your laptop, with a photo, facts and the source.
- **Drive a submarine**, walk around inside it, and use its sonar to find things far below.
- **Find history:** Ahmed Gabr at 332 m, the Titanic at 3,800 m, USS Johnston at 6,460 m, the Trieste with Jacques Piccard and Don Walsh at 9,426 m, and James Cameron's Deepsea Challenger at 10,898 m. You can talk to the crews by radio. These talks are made up for the game.
- **Rescue Unsinkable Sam**, a ship's cat on broken planks far out at sea, and bring him on board.
- **Customize:** two divers, their equipment, heavy suits and submarines. Some have to be found first.

| Gear | Deepest |
| --- | --- |
| Scuba | 200 m |
| Old heavy suit ADS-04 (lies in the shipwreck, 20 m deep: collect it, then equip it in Customize) | 183 m |
| Deep suit | 610 m |
| Submarine | 10,935 m |

To see everything right away, press "Unlock all gear now".

## Controls

| Key | What it does |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Space, C | Up, down |
| Hold C near the sand | Stand up and walk on the sea floor. Space swims again |
| Shift | Fast |
| E | Check gear, jump in, use |
| F | Flashlight |
| V | First or third person |
| L | Logbook |
| M | Map. Drag it, zoom, and tap a spot to set a marker to swim to |
| B | Back to the boat |
| 1 to 5 | Your items. In the submarine, 2 sends a sonar pulse and goes to the next target. With Sam: 1 pet, 2 play, 3 cuddle, E stop |
| R, or the mouse wheel | How far the sonar reaches: 75, 150 or 300 m, or off |
| N | Sound on or off |
| H | Show or hide the list of keys |
| O | Settings, where you can also pick your own keys |

Phones get a stick and buttons.

## Good to know

- **Loading:** the menu comes first, and the deep sea gets ready behind it. A line in the menu shows how far it is.
- **Slow computer?** The game lowers its own picture quality until it runs smoothly. You can also choose the quality in Settings.
- **Privacy:** the game sends nothing anywhere. Your settings and progress stay on your own computer.

## Change the game

It is plain JavaScript with [three.js](https://threejs.org), without a build step: change a file and reload the page. [docs/FILES.md](docs/FILES.md) says what each file does, and [windows-app](windows-app) shows how the Windows app is made.

## License and credits

The code is open source under the [MIT license](LICENSE). Some parts come from others and have their own terms: the animal photos, the sounds and voices (made with [ElevenLabs](https://elevenlabs.io)), and the diver's moves that were worked out from Mixamo animations. The sounds and those moves belong to the game and may not be handed on by themselves. [CREDITS.md](CREDITS.md) lists everything.

The idea was inspired by [The Deep Sea](https://neal.fun/deep-sea/) by Neal Agarwal. No code, art or text from that page is used.
