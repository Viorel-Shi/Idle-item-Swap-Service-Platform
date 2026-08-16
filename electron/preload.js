// 预加载脚本：桌面端预留能力（当前无需注入，保持 contextIsolation 安全配置）
const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('campusDesktop', {
  platform: process.platform,
  version: process.versions.electron
})
