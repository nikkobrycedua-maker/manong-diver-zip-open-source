// Gail's deep-diving suit: the ADS-X7 "Abyssal Marauder" (models/ads.glb, made after the design sheet by the scripts in model-source/marauder). js/suit.js moves it with the same rules as the first metal suit.
// Here is only what is different: its size, its lamps, its four thrusters, and how it lies in the water. She swims with her head up, reaches ahead with one arm and then the other, and the pack on her back does the work.
export const ADS = {
  name: 'gail', scale: 1.184, // the model is drawn on the skeleton of the first suit: this makes it 2.25 m tall and 1.15 m wide
  eyes: [0, 1.716, 0.078], up: 0.771, x: 0.116, // where her eyes are, from the middle of the soles; how high over the hips; half the way between the legs
  lens: [0.212, 1.640, 0.118], open: 1.55, neck: 0.40, // the lamps beside her collar; how far her fingers open; how far the helmet turns up before only her head does
  // from standing to swimming, in degrees, like DIVE in js/suit.js: hips over, back on from there, thigh, knee, toes, arm in front, arm out, elbow
  dive: [[0, 3, 3, 3, 7, 2, 5, 17, 20], [0.16, 12, 12, 24, 30, 6, 34, 18, 28], [0.34, 28, 20, 40, 50, 10, 74, 17, 30], [0.52, 42, 11, 10, 50, 28, 96, 17, 30], [0.68, 50, 5, 4, 38, 34, 98, 17, 34], [0.84, 55, 2, 1, 28, 36, 92, 17, 38], [1, 58, 0, 0, 22, 38, 86, 17, 40]],
  rise: [[0, 3, 3, 3, 7, 2, 5, 17, 20], [0.35, 24, 3, 12, 34, 20, 34, 20, 40], [0.7, 44, 0, 5, 30, 32, 66, 18, 40], [1, 58, 0, 0, 22, 38, 86, 17, 40]],
  reach: 36, // how far one arm goes ahead of the other while she swims, in degrees
  thrusters: [['thruster', [0.42, -0.50, -0.76]], ['jet', [0.34, -0.62, -0.71]]], flame: [0.050, 0.62, 0.080], // two on each side, and where the water leaves them; the light behind each: its width, its length, how far behind the joint it starts
  // off the boat, by the place in the step (js/frames.js): arm in front, arm out, elbow, and how hard the thrusters push. She crouches with the pack already firing, spreads her arms in the air, and goes in feet first
  jump: [[1, -4, 20, 28, 0], [1.5, -16, 28, 50, 0.45], [2.25, -2, 42, 40, 0.9], [3, 8, 60, 32, 1], [4, 4, 56, 30, 0.9], [5.2, 10, 44, 40, 0.5], [8, 8, 28, 36, 0]],
  tilt: (f, go) => -0.50 * f + 0.22 * go * (1 - f), // they turn down toward her feet when she lies in the water
};
