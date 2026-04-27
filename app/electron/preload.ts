import { contextBridge, ipcRenderer } from "electron";
import { EyevaCommand, EyevaStatus, IPC_CHANNELS } from "./ipc";

const api = {
  sendCommand: (command: EyevaCommand): void => {
    ipcRenderer.send(IPC_CHANNELS.command, command);
  },
  onStatus: (handler: (status: EyevaStatus) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, status: EyevaStatus) => {
      handler(status);
    };

    ipcRenderer.on(IPC_CHANNELS.status, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.status, listener);
    };
  }
};

contextBridge.exposeInMainWorld("eyeva", api);
