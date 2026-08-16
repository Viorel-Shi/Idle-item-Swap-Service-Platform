// 调试 uni-h5 picker 结构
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
  await page.waitForTimeout(3500)
  await page.goto(BASE + '/#/pages/login/login')
  await sleep(1400)
  await page.locator('input').first().fill('xiaolin')
  await page.locator('input').nth(1).fill('123456')
  await page.locator('.login-btn').click()
  await sleep(2600)

  await page.goto(BASE + '/#/pages/publish/publish')
  await sleep(3200)

  // 点击分类 picker
  await page.locator('.field').filter({ hasText: '分类' }).locator('uni-picker').click()
  await sleep(1500)
  const info = await page.evaluate(() => {
    const pickers = Array.from(document.querySelectorAll('uni-picker, [class*="picker"]'))
    const items = Array.from(document.querySelectorAll('.uni-picker-item, [class*="picker-item"]')).slice(0, 12).map(e => e.textContent.trim())
    return JSON.stringify({ pickers: pickers.map(p => p.className), items: items })
  })
  console.log('PICKER-INFO:', info)
  const html = await page.evaluate(() => {
    const m = document.querySelector('uni-picker-view-column, [class*="picker-view"]')
    return m ? m.outerHTML.slice(0, 800) : 'none'
  })
  console.log('PICKER-HTML:', html)
  await app.close()
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
