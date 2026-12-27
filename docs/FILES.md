# What is in each file

The game is plain JavaScript modules with three.js. There is no build step: change a file, reload the page.

- `js/main.js`: the game loop, controls, cameras
- `js/human.js`: the diver: his model (`models/diver.glb`, made by `model-source/human`), his bones, and how they reach, bend and hold. `js/act.js` decides what he does (standing, walking, diving, swimming, with or without the light), and one set of poses serves both views. `js/frames.js` holds the poses from the picture sheets, `js/gait.js` keeps his feet where they stand
- `js/diver.js`: his gear (mask, regulator, tank, fins, flashlight, wrist computer), and a simple diver until the real one is loaded
- `js/rigs.js`: the three kinds of gear
- `js/data.js`, `js/data2.js`: every animal, with its depth, fact and source
- `js/creatures.js`, `js/creatures2.js`: the shape of every animal
- `js/crusta.js`, `js/soft.js`: the amphipods, prawns, snailfish, comb jellies and sea cucumbers of the trenches
- `js/life.js`: when and where animals appear
- `js/laptop.js`, `models/laptop.js`, `css/laptop.css`: the 3D laptop that opens in front of you, and the look of its screen
- `js/logbook.js`: what is on the screen: map, animals and history
- `js/atlas.js`, `photos/places.jpg`: the map, painted from the same formulas as the sea floor, and pictures of the places you can find
- `js/history.js`: the history pages of the logbook (Titanic, USS Johnston, Jacques Piccard and Don Walsh, Ahmed Gabr, James Cameron), with pictures, facts and sources
- `js/sonar.js`: the sonar, which follows one of them (or the stern of the Titanic) and says which way, how far and how deep
- `js/hadal.js`: sunken wood and dead fish on the deep sea floor, and how the small animals around them walk, eat, swim off and flee
- `js/sam.js`: Unsinkable Sam, from the first weak sonar signal on. `js/rescue.js` is the rescue, seen from outside: nine moments in one quick movement of about seven seconds, with a live target for every hand. `js/hold.js` is how you hold him: where your palms lie on his body, where his paws hold on to you, and movements that keep their speed when they get a new target. `js/cuddle.js` is the cuddle in the submarine, seen from outside: twelve moments, from kneeling down at his blanket to laying him down on it again. `js/raft.js` is his raft, the burning warship and the wreckage around him, `js/castaway.js` what he does out there, `js/samhome.js` his life in the submarine and what you can do with him. `js/cat.js` and `js/catbody.js` are his body, fur and eyes (`model-source/sam` makes the shape), `js/catmoves.js` his poses and `js/catalive.js` how he goes from one to the next, walks, breathes, blinks and looks
- `js/gabr.js`, `js/ships.js`, `js/titanic.js`, `js/trieste.js`, `js/challenger.js`: Ahmed Gabr, the wreck of USS Johnston, the two halves of the Titanic with what lies around them, the Trieste, and the Deepsea Challenger
- `js/photos.js`, `photos/p*.js`: the photos of the animals, four to a file (`model-source/tools/pack-photos.mjs` makes them)
- `js/jeep.js`, `js/jeepreef.js`, `models/jeepney.glb`: the sunken jeepney, and the corals, weed and stones on and around it
- `js/shoal.js`: how reef fish live: hovering, feeding, hiding, schooling
- `js/reeffish.js`: the shapes and paintings of the reef fish
- `js/world.js`, `js/boat.js`: ocean, boat
- `js/pace.js`: keeps the game smooth: it tests the computer, starts at a quality it can keep up with, and goes down (or up again) while you play. `js/preload.js` makes the menu ready first and the rest of the sea behind it, `js/post.js` finishes each picture
- `js/sound.js`, `js/sounds.js`, `sounds/*.mp3`: the sounds, many to a file (`model-source/pack_sounds.py` cuts and packs them). `js/plainsound.js`, `js/songs.js` and `js/voices.js` make a simple version of every sound in the browser, for when the files can't be loaded. You can delete the `sounds` folder and the game still works
- `js/talks.js`: what Jacques Piccard, Don Walsh and James Cameron say on the radio, what you can ask, and what is remembered. `js/radio.js` runs a talk (who speaks, your choices, ending it, calling again), `js/airwaves.js` plays the voices, and `js/replay.js` lets you hear them again in the logbook. `sounds/radio-*.mp3` has all lines of one submarine and `js/talktimes.js` says where each line and each word begins (`model-source/pack_voices.py` gives the clips their radio sound and packs them). Without these files a talk still works, with only the words on the screen
- `js/models.js`, `models/boat.glb`: the detailed boat and gear
- `js/sub.js`, `models/sub.glb`: the submarine from outside, 10 m long (`model-source/submarine` makes its shape and paint)
- `js/helm.js`: the submarine as a machine: its weight, the drag of the water, thrusters, bumps, battery, air, lights and sonar. All numbers you may want to change are at the top
- `js/panels.js`: the displays in the cockpit. Everything on them comes from `js/helm.js`
- `js/hatch.js`, `js/boarding.js`: how close and how deep you can get in and out, and the white picture between the two
- `js/suit.js`, `models/suit.glb`: the metal suit: its body, joints and thrusters, its lights and screens, and how it walks, dives and swims (`js/wade.js` gives it its heavy steps; `model-source/suit` makes its shape and paint)
- `js/heavy.js`, `models/old.glb`: the old heavy suit ADS-04: its weight and ballast, its gauges, the crane that puts you down, and the abandoned one in the shipwreck
- `js/custom.js`: Customize in the main menu: characters, diving equipment, heavy suits and submarines. `js/gail.js` is Gail and `js/fleet.js` holds what is different about each submarine
- `js/cabin.js`, `js/fittings.js`, `models/cabin.glb`, `pictures/cab-*.jpg`: walking around inside, the seat, the ladder, and how the cabin looks (`model-source/cabin` makes the shapes, the surfaces and the light)
- `model-source/`: the Blender and Python scripts that make the models. The game does not need them to run
- `windows-app/`: the small program around the game that makes it a Windows app
- `docs/`: this list, and the pictures of the README
