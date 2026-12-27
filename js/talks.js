// What you can say over the radio to the people in the two submarines, and what they answer. Only words and rules are here: radio.js runs the talk.
// The talks are made up for this game. The facts in them are real, and history.js says where they come from.
export const WHO = {
  piccard: { name: 'Jacques Piccard', role: 'Pilot of the Trieste', of: 'trieste', face: 0 },
  walsh: { name: 'Don Walsh', role: 'In command of the Trieste', of: 'trieste', face: 1 },
  cameron: { name: 'James Cameron', role: 'Pilot of the Deepsea Challenger', of: 'challenger', face: 2 },
};

// every line that is spoken: who says it, and the words. The name is also the name of the sound clip
export const LINES = {
  // ---- the Trieste
  tCall: ['walsh', "Trieste to the diver outside. We can see your light. Call us when you're ready."],
  tHello: ['walsh', "Hello, unidentified diver. Do you read us? This is the bathyscaphe Trieste. We weren't expecting another explorer down here."],
  tWelcome: ['piccard', 'Ah, another visitor to the deep! Welcome, my friend. You have traveled a very long way to reach this place.'],
  tAsk: ['walsh', "It's incredible to see another explorer down here. What brings you to the deepest parts of the ocean?"],
  tExplore: ['piccard', 'An admirable ambition! There is still so much about our oceans that humanity has yet to discover.'],
  tFirst: ['walsh', 'Jacques and I made history aboard the Trieste in nineteen sixty. We were the first humans to reach Challenger Deep.'],
  tBottom: ['piccard', 'An extraordinary experience. The darkness, the pressure, the silence. It was unlike anything we had ever experienced.'],
  tJoin: ['walsh', 'Stay close, explorer. There is plenty to discover down here. Just remember to be careful.'],
  tAbout: ['piccard', 'My father, Auguste, designed her. Above our heads is a great float full of gasoline, because gasoline is lighter than water. The two of us sit below it, in a small steel sphere.'],
  tDeep: ['walsh', 'All the way to the floor of Challenger Deep, close to eleven thousand meters. It took us almost five hours to get down, and we had twenty minutes on the bottom.'],
  tFound: ['piccard', 'Life! Even there, under all that water. I believed I saw a flat fish on the bottom. Many scientists do not believe me.'],
  tDanger: ['walsh', 'An outer window cracked on the way down, at about nine thousand meters. It made a terrific bang. We checked every instrument, everything held, and we kept going.'],
  tDangerSilence: ['walsh', 'Jacques told you about the silence? It broke once. An outer window cracked on the way down, with a terrific bang. We checked everything, it held, and we kept going.'],
  tLeft: ['piccard', 'Almost everything! We have better maps of the Moon than of the floor of the sea. That is why the world needs explorers like you.'],
  tAfter: ['walsh', 'Nobody, for fifty-two years. Then one man came down, all by himself. Keep your eyes open when you go deeper.'],
  tSaw: ['walsh', '[chuckles] Not much! We stirred up so much mud that it was like looking into a bowl of milk. It never cleared while we were there.'],
  tLook: ['piccard', 'Look for the small things, my friend. Point your light at the mud, and be patient. Even here, something is always moving.'],
  tUp: ['walsh', 'We drop iron shot, tons of it. Then the gasoline lifts us home. The way up took a little more than three hours.'],
  tAfraid: ['walsh', 'Not really. If that sphere had failed, it would have been over before we knew it. So we trusted the engineers, and did our job.'],
  tFish: ['walsh', "[chuckles] I thought I saw something too. Let's say people are still arguing about it."],
  tMet: ['walsh', 'So you met the man in the green submarine? He came down here all alone. There are two of us in here, and believe me, it is crowded enough.'],
  tMore1: ['walsh', 'Jacques could talk about this all day. Go ahead, ask him something else.'],
  tMore2: ['piccard', 'You ask good questions. You think like a scientist.'],
  tBack: ['walsh', 'Welcome back, explorer. Trieste reads you loud and clear.'],
  tFriend: ['piccard', 'Ah, our friend returns! What else would you like to know?'],
  tStill: ['walsh', 'Still here, explorer. Go ahead.'],
  tAll: ['piccard', 'My friend, you have asked us everything! Now go, and see it with your own eyes.'],
  tOnceW: ['walsh', 'Sure. Let me say that again.'],
  tQuiet: ['walsh', "Take your time. We're not going anywhere."],
  tAround: ['walsh', 'Take your time looking around. This little machine has quite a history.'],
  tStay: ['piccard', "Remarkable, isn't it? Even after all this time, the deep ocean remains full of mysteries."],
  tLeave: ['walsh', 'Moving on, explorer? Watch your depth, and good luck out there.'],
  tLost: ['walsh', "We're losing your signal. Come closer if you still read us."],
  tBye: ['piccard', 'Goodbye, my friend. May the sea be kind to you.'],
  tOut: ['walsh', 'Safe travels, explorer. Trieste, out.'],
  // ---- the Deepsea Challenger
  cCall: ['cameron', 'Deepsea Challenger to the diver outside. I can see your lights. Call me if you hear this.'],
  cHello: ['cameron', "Hello down there! Can you hear me? This is the Deepsea Challenger. I have to say, it's quite a surprise to see another explorer at this depth."],
  cPlace: ['cameron', "We're down at Challenger Deep. It's hard to describe what this place looks like. The darkness is almost absolute."],
  cAsk: ['cameron', 'So, what brings you all the way down here, explorer?'],
  cExplore: ['cameron', "That's fantastic. There is something incredible about seeing a part of our planet that so few people have ever experienced."],
  cHow: ['cameron', 'The Deepsea Challenger was specially engineered for this journey. Its buoyancy system, pressure-resistant pilot sphere, and propulsion systems made the expedition possible.'],
  cReach: ['cameron', "Surreal. You're surrounded by complete darkness, and yet there's an entire world waiting to be discovered."],
  cFound: ['cameron', 'We explored the seafloor, filmed the environment, and collected samples. Every observation helps us understand more about the deepest parts of our planet.'],
  cJoin: ['cameron', "Absolutely. Take a look around. There's always something fascinating waiting to be discovered."],
  cBye: ['cameron', 'Good luck with your exploration. Stay safe down there.'],
  cLook: ['cameron', 'Go slow, and look close to the mud. It seems empty, almost like the Moon. Then something small swims through your light.'],
  cSmall: ['cameron', "Tight! The sphere is about a hundred and nine centimeters across. I can't stretch my legs, but I have a window, cameras, and a pretty good view."],
  cTime: ['cameron', 'About two and a half hours. She stands upright and drops like a torpedo. The way up is faster, a little over an hour.'],
  cWrong: ['cameron', 'A few things. Oil leaked from the arm, and then the thrusters on one side quit. I came up after about three hours, instead of five.'],
  cAlive: ['cameron', 'Yes, but small. Amphipods, a bit like shrimp. The samples went up to the scientists, so they could look for life nobody has seen before.'],
  cWall: ['cameron', 'Follow the wall of the trench. Keep your lights on the rock, and mind your distance. It comes up fast.'],
  cMet: ['cameron', "So you've talked to the Trieste? Then you've met the first two people who ever came down here. That was in nineteen sixty."],
  cMore1: ['cameron', 'Good question. I like how you think.'],
  cMore2: ['cameron', 'I could talk about this for hours. What else?'],
  cBack: ['cameron', "Hey, you're back! Good to hear you again. What do you want to know?"],
  cStill: ['cameron', 'Still on the line. Go ahead.'],
  cAll: ['cameron', "I think you've asked me everything. Now go and see it for yourself."],
  cOnce: ['cameron', 'Sure. One more time.'],
  cQuiet: ['cameron', 'No rush. Take your time.'],
  cAround: ['cameron', "Take a good look at her. She's built to stand up straight in the water."],
  cStay: ['cameron', "Quiet, isn't it? You could stay and look at this for hours."],
  cLeave: ['cameron', 'Heading off on another adventure? Good luck, explorer.'],
  cLost: ['cameron', "You're breaking up. Come a little closer if you can hear me."],
};
export const words = (id) => LINES[id][1].replace(/\[[^\]]*\]\s*/g, ''); // what is written on the screen: without the notes for the voice

/* ---------- the two talks ---------- */
// call: when you come close. first: when you talk for the first time. back: on a later dive. still: when you call again at the same meeting. topics: what you can say or ask, and the answer.
// after: this question only shows up once you have asked that one. main: comes before the rest. lines can be a function of what you asked before
export const TALKS = {
  trieste: {
    name: 'Trieste', place: 'Bathyscaphe Trieste', who: ['walsh', 'piccard'], call: 'tCall', first: ['tHello', 'tWelcome', 'tAsk'], back: ['tBack', 'tFriend'], still: 'tStill', met: 'tMet', all: 'tAll', quiet: 'tQuiet', around: 'tAround', stay: 'tStay', leave: 'tLeave', lost: 'tLost',
    more: { piccard: ['tMore1', 'tMore2'], walsh: ['tMore2', 'tMore1'] }, once: { walsh: 'tOnceW' }, bye: ['tBye', 'tOut'],
    topics: [
      { id: 'explore', start: true, say: 'I wanted to explore the deepest parts of the ocean.', lines: ['tExplore'] },
      { id: 'first', start: true, say: 'Are you the first explorers to reach this depth?', lines: ['tFirst'] },
      { id: 'bottom', start: true, say: 'What was it like reaching the bottom?', lines: ['tBottom'] },
      { id: 'join', start: true, say: 'Can I explore with you?', lines: ['tJoin'] },
      { id: 'about', main: true, say: 'Tell me about the Trieste.', lines: ['tAbout'] },
      { id: 'deep', main: true, say: 'How deep did you travel?', lines: ['tDeep'] },
      { id: 'found', main: true, say: 'What did you discover?', lines: ['tFound'] },
      { id: 'danger', main: true, say: 'How dangerous was the expedition?', lines: (asked) => (asked.includes('bottom') ? ['tDangerSilence'] : ['tDanger']) },
      { id: 'left', after: 'explore', say: 'What is there left to discover?', lines: ['tLeft'] },
      { id: 'after', after: 'first', say: 'Who came here after you?', lines: ['tAfter'] },
      { id: 'saw', after: 'bottom', say: 'What did you see down there?', lines: ['tSaw'] },
      { id: 'look', after: 'join', say: 'What should I look for?', lines: ['tLook'] },
      { id: 'up', after: 'about', say: 'How do you get back up?', lines: ['tUp'] },
      { id: 'fish', after: 'found', say: 'Don, did you see that fish too?', lines: ['tFish'] },
      { id: 'afraid', after: 'danger', say: 'Were you afraid?', lines: ['tAfraid'] },
    ],
  },
  challenger: {
    name: 'Deepsea Challenger', place: 'Deepsea Challenger', who: ['cameron'], call: 'cCall', first: ['cHello', 'cPlace', 'cAsk'], back: ['cBack'], still: 'cStill', met: 'cMet', all: 'cAll', quiet: 'cQuiet', around: 'cAround', stay: 'cStay', leave: 'cLeave', lost: 'cLost',
    more: { cameron: ['cMore1', 'cMore2'] }, once: { cameron: 'cOnce' }, bye: ['cBye'],
    topics: [
      { id: 'explore', start: true, say: "I'm exploring the ocean and discovering its mysteries.", lines: ['cExplore'] },
      { id: 'how', start: true, say: 'How did you manage to get this deep?', lines: ['cHow'] },
      { id: 'reach', start: true, say: 'What was it like reaching Challenger Deep?', lines: ['cReach'] },
      { id: 'found', start: true, say: 'What did you discover down here?', lines: ['cFound'] },
      { id: 'join', start: true, say: 'Can I explore with you?', lines: ['cJoin'] },
      { id: 'look', after: 'explore', say: 'What should I look for?', lines: ['cLook'] },
      { id: 'small', after: 'how', say: 'How big is it in there?', lines: ['cSmall'] },
      { id: 'time', after: 'how', say: 'How long did it take to get down?', lines: ['cTime'] },
      { id: 'wrong', after: 'reach', say: 'Did anything go wrong?', lines: ['cWrong'] },
      { id: 'alive', after: 'found', say: 'Did you find anything alive?', lines: ['cAlive'] },
      { id: 'wall', after: 'join', say: 'Where should I go first?', lines: ['cWall'] },
    ],
  },
};
export const other = (id) => (id === 'trieste' ? 'challenger' : 'trieste');
export const blankTalk = () => ({ times: 0, begun: false, asked: [], heard: [], met: false, all: false }); // what is remembered of one of the talks, in your saved game
export const tidy = (s) => { const o = {}; for (const id in TALKS) { const w = { ...blankTalk(), ...(s?.[id] || {}) }, T = TALKS[id]; w.asked = [...new Set(w.asked)].filter((k) => T.topics.some((q) => q.id === k)); w.heard = [...new Set(w.heard)].filter((k) => LINES[k] && WHO[LINES[k][0]].of === id); w.times = Math.max(0, w.times | 0); o[id] = w; } return o; }; // also when the saved game is an old one, or was changed by hand
export const answer = (q, asked) => (typeof q.lines === 'function' ? q.lines(asked) : q.lines);
export const every = (id) => [...new Set([...TALKS[id].first, ...TALKS[id].topics.flatMap((q) => [...answer(q, []), ...answer(q, ['bottom'])])])]; // every line that belongs to a question
