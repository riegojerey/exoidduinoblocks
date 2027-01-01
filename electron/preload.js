// Preload script: the only bridge between the renderer (index.html/app.js) and
// the main process. The renderer runs with contextIsolation and without Node,
// so it can only reach the IPC channels listed here.
const { contextBridge, ipcRenderer } = require('electron');

const INVOKE_CHANNELS = ['list-ports', 'detect-board', 'upload-code', 'install-library', 'install-board', 'open-port', 'write-port', 'close-port'];
const SEND_CHANNELS = ['renderer-ready'];
const RECEIVE_CHANNELS = ['serial-data', 'serial-closed', 'main-acknowledge'];

contextBridge.exposeInMainWorld('exoBridge', {
    isElectron: true,
    invoke(channel, ...args) {
        if (!INVOKE_CHANNELS.includes(channel)) {
            return Promise.reject(new Error(`IPC channel not allowed: ${channel}`));
        }
        return ipcRenderer.invoke(channel, ...args);
    },
    send(channel, ...args) {
        if (SEND_CHANNELS.includes(channel)) {
            ipcRenderer.send(channel, ...args);
        }
    },
    on(channel, listener) {
        if (!RECEIVE_CHANNELS.includes(channel)) return () => {};
        const wrapped = (_event, ...args) => listener(...args);
        ipcRenderer.on(channel, wrapped);
        return () => ipcRenderer.removeListener(channel, wrapped);
    }
});
