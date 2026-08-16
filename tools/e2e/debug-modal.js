// 调试 uni.showModal(editable) 的 DOM 结构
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

  await page.goto(BASE + '/#/pages/detail/detail?id=9')
  await sleep(2400)
  await page.locator('.want-btn').click()
  await sleep(2000)

  const info = await page.evaluate(() => {
    const modal = document.querySelector('uni-modal')
    if (!modal) return JSON.stringify({ modal: false })
    const inputs = Array.from(modal.querySelectorAll('input')).map(i => ({ ph: i.placeholder, cls: i.className }))
    const btns = Array.from(modal.querySelectorAll('[class*="btn"]')).map(b => b.className + '|' + b.textContent.trim())
    return JSON.stringify({ modal: true, cls: modal.className, inputs: inputs, btns: btns, html: modal.outerHTML.slice(0, 600) })
  })
  console.log('MODAL-INFO:', info)
  await app.close()
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
