// 宽屏布局检查（桌面浏览器/Electron 窗口）
const { app, BrowserWindow } = require('electron')
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1440, height: 900 })
  await win.loadURL('http://127.0.0.1:3000')
  await new Promise(r => setTimeout(r, 4500))
  const info = await win.webContents.executeJavaScript('JSON.stringify({ winW: window.innerWidth, bodyW: document.querySelector("uni-page-body") ? Math.round(document.querySelector("uni-page-body").getBoundingClientRect().width) : 0, tabW: document.querySelector("uni-tabbar") ? Math.round(document.querySelector("uni-tabbar").getBoundingClientRect().width) : 0, cols: getComputedStyle(document.querySelector(".waterfall")).columnCount })')
  console.log('WIDE-INFO: ' + info)
  app.exit(0)
})
