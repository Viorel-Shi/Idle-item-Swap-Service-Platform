// DOM 冒烟验证：用 Electron 无头加载 H5 页面，输出渲染结果与控制台错误
const { app, BrowserWindow } = require('electron')
const fs = require('fs')
const path = require('path')

const BASE = process.env.CAMPUS_SERVER || 'http://127.0.0.1:3000'
const SHOT_DIR = path.join(__dirname, '..', '..', 'tools', 'e2e', 'shots')

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 390, height: 844 })
  const errors = []
  win.webContents.on('console-message', (e, level, message) => {
    const line = 'console[' + level + '] ' + String(message).slice(0, 300)
    errors.push(line)
    console.log('CONSOLE: ' + line)
  })
  win.webContents.on('did-fail-load', (e, code, desc, url) => {
    console.log('LOAD-FAIL: ' + code + ' ' + desc + ' ' + url)
  })

  await win.loadURL(BASE)
  await new Promise(r => setTimeout(r, 5000))

  let innerText = ''
  try {
    innerText = await win.webContents.executeJavaScript('document.body ? document.body.innerText.slice(0, 400) : "NO BODY"')
  } catch (e) {
    innerText = 'executeJavaScript failed: ' + String(e).slice(0, 200)
  }
  console.log('PAGE-TEXT: ' + String(innerText).replace(/\n/g, ' | '))

  let info = '{}'
  try {
    info = await win.webContents.executeJavaScript('JSON.stringify({ cards: document.querySelectorAll(".card").length, cats: document.querySelectorAll(".cat-item").length, tabbar: !!document.querySelector("uni-tabbar"), title: document.title })')
  } catch (e) {
    info = 'eval failed'
  }
  console.log('DOM-INFO: ' + info)

  try {
    if (!fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR, { recursive: true })
    const shot = await win.webContents.capturePage()
    fs.writeFileSync(path.join(SHOT_DIR, 'electron-home.png'), shot.toPNG())
    console.log('SHOT saved')
  } catch (e) {
    console.log('SHOT failed: ' + String(e).slice(0, 100))
  }

  app.exit(0)
}).catch(e => {
  console.error('FATAL:', e)
  app.exit(2)
})
