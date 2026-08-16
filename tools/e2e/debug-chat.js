// 聊天页调试：登录 xiaolin 后打开与 mumu 的聊天室，输出诊断信息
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
  page.on('console', msg => console.log('CONSOLE[' + msg.type() + ']', msg.text().slice(0, 220)))
  page.on('pageerror', err => console.log('PAGE-ERROR:', String(err).slice(0, 300)))
  await page.waitForTimeout(3500)

  // 登录
  await page.goto(BASE + '/#/pages/login/login')
  await page.waitForTimeout(1500)
  await page.locator('input').first().fill('xiaolin')
  await page.locator('input').nth(1).fill('123456')
  await page.locator('.login-btn').click()
  await page.waitForTimeout(2500)
  console.log('token:', (await page.evaluate(() => localStorage.getItem('token') || 'NONE')).slice(0, 20))

  // 打开聊天室
  await page.goto(BASE + '/#/pages/chat/chat?userId=7&goodsId=5')
  await page.waitForTimeout(4000)
  console.log('URL:', await page.url())
  const text = await page.evaluate(() => (document.body.innerText || '').replace(/\n/g, ' | ').slice(0, 500))
  console.log('BODY:', text)
  console.log('input count:', await page.locator('input').count())
  console.log('uni-input count:', await page.locator('uni-input').count())
  console.log('goods-bar count:', await page.locator('.goods-bar').count())
  console.log('msg-list count:', await page.locator('.msg-list').count())
  await app.close()
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
