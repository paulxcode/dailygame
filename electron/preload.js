const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  platform: process.platform,
  scheduleReminder: (state) => ipcRenderer.send('reminder:schedule', state),
  reportPending: (count, title) => ipcRenderer.send('reminder:pending', count, title),
  testNotification: () => ipcRenderer.send('reminder:test'),
  setTitleBar: (colors) => ipcRenderer.send('theme:titlebar', colors),
  getAutostart: () => ipcRenderer.invoke('app:autostart:get'),
  setAutostart: (enabled) => ipcRenderer.invoke('app:autostart:set', enabled),
  onNavigate: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('nav:today', listener);
    return () => ipcRenderer.removeListener('nav:today', listener);
  },
});
