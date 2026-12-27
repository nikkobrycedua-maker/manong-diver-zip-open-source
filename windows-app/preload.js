// What the game may ask of its own window. Nothing else of the computer reaches the page.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
let full = ipcRenderer.sendSync('full?');
const onFull = new Set(), onSize = new Set();
ipcRenderer.on('full', (e, on) => { full = on; for (const f of onFull) f(); });
ipcRenderer.on('size', (e, size, box) => { for (const f of onSize) f(size, box); });
contextBridge.exposeInMainWorld('desktop', {
  isFull: () => full,
  window: (on, size, box) => ipcRenderer.send('window', !!on, String(size), box && { x: +box.x, y: +box.y, w: +box.w, h: +box.h }),
  onFull: (f) => { onFull.add(f); },
  onSize: (f) => { onSize.add(f); }, // the player dragged the window's edge, or pressed the button that makes it as big as the screen
  ready: (what, about) => ipcRenderer.send('ready', String(what), String(about || '').slice(0, 300)), // 'menu': the menu is there. 'all': the whole game is ready
  quit: () => ipcRenderer.send('quit'),
});
