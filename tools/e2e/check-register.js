// 注册流程端到端：填表提交 → 自动登录 → 个人中心显示昵称
const { _electron: electron } = require('playwright')
const path = require('path')
const ELECTRON_DIR = path.join(__dirname, '..', '..', 'electron')
const BASE = 'http://127.0.0.1:3000'
const sleep = ms => new Promise(r => setTimeout(r, ms))

const results = []
const check = (name, ok, extra) => {
  const line = (ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : '')
  results.push(line)
  console.log(line)
}

async function main() {
  const app = await electron.launch({
    args: ['main.js'],
    cwd: ELECTRON_DIR,
    executablePath: path.join(ELECTRON_DIR, 'node_modules', 'electron', 'dist', 'electron.exe')
  })
  const page = await app.firstWindow()
  await page.waitForTimeout(4000)

  await page.goto(BASE + '/#/pages/register/register')
  await sleep(1800)

  const username = 'e2e' + Date.now().toString().slice(-8)
  const inputs = page.locator('.input-row')
  await inputs.nth(0).locator('input').fill(username)
  await inputs.nth(1).locator('input').fill('端到端同学')
  await inputs.nth(2).locator('input').fill('测试学院')
  // 第3行是性别 picker，跳过；第4/5行是密码
  await inputs.nth(4).locator('input').fill('123456')
  await inputs.nth(5).locator('input').fill('123456')
  await page.locator('.register-btn').click()
  await sleep(3200)

  const token = await page.evaluate(() => localStorage.getItem('token') || '')
  check('注册后自动登录', token.length > 20)

  await page.goto(BASE + '/#/pages/user/user')
  await sleep(2200)
  const body = await page.evaluate(() => document.body.innerText || '')
  check('个人中心显示新昵称', body.indexOf('端到端同学') > -1)
  check('跳转首页完成', (await page.url()).indexOf('user/user') > -1)

  console.log('REGISTERED-USERNAME: ' + username)
  await app.close()
  const fails = results.filter(r => r.indexOf('FAIL') === 0).length
  console.log('\n' + (fails === 0 ? 'ALL PASS' : fails + ' FAILED'))
  process.exit(fails === 0 ? 0 : 1)
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
