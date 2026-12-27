// Where every sound begins in the sound files, and how long it is, in seconds. Written by model-source/pack_sounds.py, so change it there.
// A name with more than one entry has several versions, and the game never plays the same one twice in a row. The 1 at the end: this sound goes on without a gap.
export const MARK = 0.20005; // each file starts with a short tick at this moment
export const PACKS = {
  'sounds/effects.mp3': { mb: 0.51, clips: [
    ["ui-click", [[0.504, 0.3]]],
    ["ui-switch", [[0.984, 0.26]]],
    ["ui-start", [[1.424, 1.466]]],
    ["found-small", [[3.07, 1.066]]],
    ["found-big", [[4.316, 2.526]]],
    ["gear-check", [[7.022, 0.156]]],
    ["splash-big", [[7.3579, 2.506]]],
    ["splash-small", [[10.0439, 1.2]]],
    ["breath-in", [[11.4239, 1.6], [13.2039, 1.59]]],
    ["breath-out", [[14.9739, 2.48], [17.6339, 2.53]]],
    ["helmet-in", [[20.3439, 1.64]]],
    ["helmet-out", [[22.1639, 1.21]]],
    ["steps-wood", [[23.5539, 0.17], [23.9039, 0.186], [24.2699, 0.266]]],
    ["steps-metal", [[24.7159, 0.366], [25.2619, 0.286], [25.7279, 0.316], [26.2239, 0.316]]],
    ["steps-sand", [[26.7198, 0.396], [27.2958, 0.356], [27.8318, 0.296]]],
    ["thump-soft", [[28.3078, 0.366]]],
    ["thump-wood", [[28.8538, 0.34]]],
    ["thump-metal", [[29.3738, 0.58]]],
    ["sonar-ping", [[30.1338, 1.88]]],
    ["hull-creak", [[32.1938, 3.386]]],
    ["hatch", [[35.7598, 0.976]]],
    ["laptop-open", [[36.9158, 0.756]]],
    ["laptop-close", [[37.8517, 0.15]]]
  ] },
  'sounds/animals.mp3': { mb: 0.64, clips: [
    ["tern", [[0.504, 0.716], [1.4, 0.406]]],
    ["booby", [[1.986, 0.386]]],
    ["dolphin-whistle", [[2.552, 2.086], [4.8179, 0.506], [5.5039, 0.816]]],
    ["dolphin-click", [[6.4999, 2.956]]],
    ["dolphin-squeak", [[9.6359, 0.236], [10.0519, 0.186], [10.4179, 0.186], [10.7839, 0.196], [11.1598, 0.206]]],
    ["dolphin-chatter", [[11.5458, 2.686]]],
    ["orca-call", [[14.4118, 0.726], [15.3178, 1.726]]],
    ["orca-click", [[17.2238, 2.156]]],
    ["pilotwhale", [[19.5598, 0.976]]],
    ["narwhal", [[20.7158, 4.836]]],
    ["spermwhale", [[25.7317, 0.166]]],
    ["cuviers", [[26.0777, 0.496]]],
    ["humpback", [[26.7537, 7.246], [34.1797, 6.036]]],
    ["bowhead", [[40.3957, 6.476]]],
    ["bluewhale", [[47.0517, 8.726]]]
  ] },
  'sounds/background.mp3': { mb: 0.82, clips: [
    ["loop-sea", [[0.504, 12.54946]], 1],
    ["loop-underwater", [[13.6334, 12.57537]], 1],
    ["loop-deep", [[26.7888, 12.25401]], 1],
    ["loop-submarine", [[39.6228, 6.37952]], 1],
    ["loop-suit", [[46.5824, 6.34531]], 1]
  ] },
  'sounds/cat.mp3': { mb: 0.39, clips: [
    ["hatch-wheel", [[0.504, 1.6]]],
    ["hatch-shut", [[2.284, 1.386]]],
    ["cat-fear", [[3.85, 1.256], [5.286, 1.176], [6.642, 1.056], [7.8779, 0.926]]],
    ["cat-meow", [[8.9839, 0.886]]],
    ["cat-shiver", [[10.0499, 0.466], [10.6959, 0.346]]],
    ["cat-eat", [[11.2219, 2.3066], [13.7084, 2.391], [16.2795, 1.99]]],
    ["cat-purr", [[18.4495, 7.51986]], 1],
    ["loop-wreck", [[26.5493, 6.60197]], 1]
  ] },
};
