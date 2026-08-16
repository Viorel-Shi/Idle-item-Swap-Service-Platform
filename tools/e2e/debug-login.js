// 登录调试：观察请求响应与点击行为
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
  page.on('console', msg => console.log('CONSOLE[' + msg.type() + ']', msg.text().slice(0, 180)))
  page.on('response', res => {
    if (res.url().indexOf('/api/') > -1) console.log('RESP', res.status(), res.url())
  })
  await page.waitForTimeout(3500)

  await page.goto(BASE + '/#/pages/login/login')
  await page.waitForTimeout(1500)

  const i1 = page.locator('input').first()
  const i2 = page.locator('input').nth(1)
  await i1.fill('xiaolin')
  await i2.fill('123456')
  await sleep(300)
  console.log('values after fill:', await i1.inputValue(), await i2.inputValue())

  // 点击登录按钮
  const btn = page.locator('.login-btn')
  console.log('btn count:', await btn.count())
  await btn.click()
  await sleep(3000)
  console.log('URL after click:', await page.url())
  console.log('token:', await page.evaluate(() => localStorage.getItem('token') || 'NONE'))
  console.log('body:', (await page.evaluate(() => document.body.innerText || '')).replace(/\n/g, ' | ').slice(0, 260))

  // 再试 Enter 提交
  await i2.fill('123456')
  await i2.press('Enter')
  await sleep(3000)
  console.log('URL after enter:', await page.url())
  console.log('token:', await page.evaluate(() => localStorage.getItem('token') || 'NONE'))
  await app.close()
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
