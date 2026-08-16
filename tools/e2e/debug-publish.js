// 调试发布页 DOM 状态
const { _electron: electron } = require('playwright')
const path = require('path')
const ELECTRON_DIR = path.join(__dirname, '..', '..', 'electron')
const BASE = 'http://127.0.0.1:3000'
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function main() {
  const app = await electron.launch({
    args: ['main.js'],
    cwd: ELECTRON_DIR,
    executablePath: path.join(ELECTRON_DIR, 'node_modules', 'electron', 'dist', 'electron.exe')
  })
  const page = await app.firstWindow()
  page.on('console', msg => console.log('CONSOLE[' + msg.type() + ']', msg.text().slice(0, 160)))
  page.on('pageerror', err => console.log('PAGE-ERROR:', String(err).slice(0, 300)))
  await page.waitForTimeout(3500)

  await page.goto(BASE + '/#/pages/login/login')
  await sleep(1400)
  await page.locator('input').first().fill('xiaolin')
  await page.locator('input').nth(1).fill('123456')
  await page.locator('.login-btn').click()
  await sleep(2600)

  // 直接走 switchTab 的方式进入发布页
  await page.goto(BASE + '/#/pages/publish/publish')
  await sleep(3500)
  console.log('URL:', await page.url())
  console.log('BODY:', (await page.evaluate(() => document.body.innerText || '')).replace(/\n/g, ' | ').slice(0, 300))
  const info = await page.evaluate(() => {
    const inputs = Array.from(document.querySelectorAll('input')).map(i => i.placeholder)
    const tas = Array.from(document.querySelectorAll('textarea')).map(t => t.placeholder)
    return JSON.stringify({ inputs: inputs, textareas: tas, imgCells: document.querySelectorAll('.img-cell').length, masks: document.querySelectorAll('.uni-mask').length })
  })
  console.log('INFO:', info)
  await app.close()
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
