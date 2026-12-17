const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('catClicker', {
  load: () => ipcRenderer.invoke('game:load'),
  click: () => ipcRenderer.invoke('game:click'),
  buy: index => ipcRenderer.invoke('game:buy', index),
  mute: () => ipcRenderer.invoke('game:mute'),
  onState: listener => ipcRenderer.on('game:state', (_event, state) => listener(state)),
});
