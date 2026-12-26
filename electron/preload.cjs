const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('marquedipityDesktop', {
  isDesktop: true,
  platform: process.platform,
  isFrameless: process.platform === 'darwin',
  savePdf: (payload) => ipcRenderer.invoke('marquedipity:save-pdf', payload),
  saveBothPdfs: (payload) => ipcRenderer.invoke('marquedipity:save-both-pdfs', payload),
  savePng: (payload) => ipcRenderer.invoke('marquedipity:save-png', payload),
  showInFolder: (targetPath) => ipcRenderer.invoke('marquedipity:show-in-folder', targetPath),
  setStudioTheme: (theme) => ipcRenderer.send('marquedipity:set-theme', theme),
});
