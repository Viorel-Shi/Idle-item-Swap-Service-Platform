// 校园置换 - Windows 桌面客户端入口
// 桌面端加载后端托管的 H5 页面（与网页端同一套代码）
const { app, BrowserWindow, shell } = require('electron')
const path = require('path')

// ═══════════════════════════════════════════════════════
// 后端服务器地址：
//  - 本机运行后端时用 http://127.0.0.1:3000（默认）
//  - 连接局域网服务器时改成 http://<服务器IP>:3000
//  - 也可通过环境变量 CAMPUS_SERVER 覆盖
// ═══════════════════════════════════════════════════════
const SERVER_URL = process.env.CAMPUS_SERVER || 'http://127.0.0.1:3000'

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 780,
    minWidth: 800,
    minHeight: 600,
    title: '校园置换',
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  })

  mainWindow.loadURL(SERVER_URL)

  // 外链用系统浏览器打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
