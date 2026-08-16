// 换号登录 WS 身份回归：持久化旧 token 启动 → 换号登录 mumu → WS 消息身份必须为 mumu(id=7)
const { _electron: electron } = require('playwright')
const path = require('path')
const { spawn } = require('child_process')
const ELECTRON_DIR = path.join(__dirname, '..', '..', 'electron')
const SERVER_DIR = path.join(__dirname, '..', '..', 'server')
const BASE = 'http://127.0.0.1:3000'
const sleep = ms => new Promise(r => setTimeout(r, ms))

const results = []
const check = (name, ok, extra) => {
  const line = (ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : '')
  results.push(line)
  console.log(line)
}

async function main() {
  // xiaolin 作为 WS 接收端
  const wsProc = spawn('node', ['scripts/ws-receiver.js', 'xiaolin', '123456'], { cwd: SERVER_DIR })
  let wsOut = ''
  wsProc.stdout.on('data', d => { wsOut += d.toString() })
  await sleep(1200)

  // 启动应用（localStorage 中可能残留上一次运行的 token，模拟"换号登录"场景）
  const app = await electron.launch({
    args: ['main.js'],
    cwd: ELECTRON_DIR,
    executablePath: path.join(ELECTRON_DIR, 'node_modules', 'electron', 'dist', 'electron.exe')
  })
  const page = await app.firstWindow()
  await page.waitForTimeout(4000)

  // 换号登录 mumu
  await page.goto(BASE + '/#/pages/login/login')
  await sleep(1600)
  await page.locator('input').first().fill('mumu')
  await page.locator('input').nth(1).fill('123456')
  await page.locator('.login-btn').click()
  await sleep(3000)
  check('mumu 登录成功', (await page.evaluate(() => (localStorage.getItem('token') || '').length > 20)))

  // 给 xiaolin(id=2) 发消息
  await page.goto(BASE + '/#/pages/chat/chat?userId=2')
  await sleep(2600)
  const msgText = '换号身份测试-' + Date.now()
  await page.locator('.input-bar input').fill(msgText)
  await page.locator('.send-btn').click()
  await sleep(4000)

  const bubbles = await page.locator('.bubble.mine').allTextContents()
  check('消息气泡上屏', bubbles.some(b => b.indexOf('换号身份测试') > -1))

  await sleep(1200)
  const m = wsOut.match(/"from_id":(\d+)/)
  check('WS 消息身份为 mumu(id=7)', !!m && m[1] === '7', 'from_id=' + (m ? m[1] : '?'))
  check('xiaolin 实时收到', wsOut.indexOf('WS-MESSAGE') > -1)

  // ── 退出登录流程 + 未读角标 ──
  await page.goto(BASE + '/#/pages/user/user')
  await sleep(1800)
  const logoutBtn = page.locator('.logout-btn')
  check('退出登录按钮存在', (await logoutBtn.count()) > 0)
  await logoutBtn.click()
  await sleep(1200)
  // 确认弹窗
  const confirmBtn = page.locator('.uni-modal__btn_primary').last()
  if (await confirmBtn.count() > 0) await confirmBtn.click()
  await sleep(1800)
  check('退出后 token 清空', (await page.evaluate(() => localStorage.getItem('token'))) === null)

  // 换回 xiaolin，查看未读角标
  await page.goto(BASE + '/#/pages/login/login')
  await sleep(1400)
  await page.locator('input').first().fill('xiaolin')
  await page.locator('input').nth(1).fill('123456')
  await page.locator('.login-btn').click()
  await sleep(2800)
  await page.goto(BASE + '/#/pages/chat-list/chat-list')
  await sleep(2500)
  const badges = await page.locator('.badge').allTextContents()
  check('未读角标显示', badges.length >= 1 && badges[0].trim() === '1', 'badge=' + badges.join(','))

  try { wsProc.kill() } catch (e) {}
  await app.close()
  const fails = results.filter(r => r.indexOf('FAIL') === 0).length
  console.log('\n' + (fails === 0 ? 'ALL PASS' : fails + ' FAILED'))
  process.exit(fails === 0 ? 0 : 1)
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
