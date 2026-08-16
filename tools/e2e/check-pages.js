// 补全页面覆盖：验证 e2e 未覆盖的 6 个页面渲染正常
const { _electron: electron } = require('playwright')
const path = require('path')
const ELECTRON_DIR = path.join(__dirname, '..', '..', 'electron')
const BASE = 'http://127.0.0.1:3000'
const SHOTS = path.join(__dirname, 'shots')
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
  const errors = []
  page.on('pageerror', err => errors.push('PAGE-ERROR: ' + String(err).slice(0, 160)))
  await page.waitForTimeout(4000)

  async function visit(path, wait = 2200) {
    await page.goto(BASE + '/#/' + path)
    await sleep(wait)
  }

  // 1. 搜索页（未登录也可用）
  await visit('pages/search/search')
  check('搜索页-输入框', (await page.locator('.search-header .input-box').count()) > 0)
  check('搜索页-热门词', (await page.locator('.chip').count()) >= 6, 'chips=' + await page.locator('.chip').count())
  await page.locator('.input-box input, .input-box uni-input input').first().fill('台灯').catch(() => {})
  await page.locator('.btn').click().catch(() => {})
  await sleep(2200)
  check('搜索页-结果列表', (await page.locator('.result-item').count()) >= 1, 'results=' + await page.locator('.result-item').count())
  await page.screenshot({ path: path.join(SHOTS, '11-search.png') })

  // 2. 注册页
  await visit('pages/register/register')
  check('注册页-标题', (await page.evaluate(() => document.body.innerText.indexOf('注册校园账号') > -1)))
  check('注册页-表单字段', (await page.locator('.input-row').count()) >= 5, 'rows=' + await page.locator('.input-row').count())
  await page.screenshot({ path: path.join(SHOTS, '12-register.png') })

  // 3. 登录 xiaolin
  await visit('pages/login/login', 1600)
  await page.locator('input').first().fill('xiaolin')
  await page.locator('input').nth(1).fill('123456')
  await page.locator('.login-btn').click()
  await sleep(2800)
  check('登录 xiaolin', (await page.evaluate(() => (localStorage.getItem('token') || '').length > 20)))

  // 4. 消息列表（新库无会话 → 空状态）
  await visit('pages/chat-list/chat-list')
  const convOrEmpty = (await page.locator('.conv-item').count()) > 0 || (await page.locator('.empty').count()) > 0
  check('消息列表页渲染', convOrEmpty, 'conv=' + await page.locator('.conv-item').count() + ' empty=' + await page.locator('.empty').count())
  await page.screenshot({ path: path.join(SHOTS, '13-chatlist.png') })

  // 5. 我的收藏（新库为空 → 空状态）
  await visit('pages/my-favorites/my-favorites')
  const favOrEmpty = (await page.locator('.item').count()) > 0 || (await page.locator('.empty').count()) > 0
  check('我的收藏页渲染', favOrEmpty)
  await page.screenshot({ path: path.join(SHOTS, '14-favorites.png') })

  // 6. 我卖出的（新库为空 → 空状态）
  await visit('pages/my-sold/my-sold')
  const soldOrEmpty = (await page.locator('.item').count()) > 0 || (await page.locator('.empty').count()) > 0
  check('我卖出的页渲染', soldOrEmpty)
  await page.screenshot({ path: path.join(SHOTS, '15-sold.png') })

  // 7. 编辑资料
  await visit('pages/profile-edit/profile-edit')
  check('编辑资料-头像卡', (await page.locator('.avatar-card').count()) > 0)
  check('编辑资料-昵称回填', (await page.evaluate(() => {
    const inputs = Array.from(document.querySelectorAll('input'))
    return inputs.some(i => i.value === '林小满')
  })))
  check('编辑资料-修改密码区', (await page.evaluate(() => document.body.innerText.indexOf('修改密码') > -1)))
  await page.screenshot({ path: path.join(SHOTS, '16-profile.png') })

  check('无页面级 JS 错误', errors.length === 0, errors.slice(0, 3).join(' ; '))
  await app.close()
  const fails = results.filter(r => r.indexOf('FAIL') === 0).length
  console.log('\n总计: ' + results.length + ' 项, 失败: ' + fails)
  process.exit(fails === 0 ? 0 : 1)
}
main().catch(e => { console.error('FATAL:', e); process.exit(2) })
