// 校园置换平台 H5 端到端自动化验证（Playwright）
const { chromium } = require('playwright')
const BASE = 'http://127.0.0.1:3000'

const results = []
const check = (name, ok, extra) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : ''))

async function collectConsole(page, label) {
  page.on('console', msg => {
    if (msg.type() === 'error') results.push('CONSOLE-ERROR [' + label + '] ' + msg.text().slice(0, 200))
  })
  page.on('pageerror', err => {
    results.push('PAGE-ERROR [' + label + '] ' + String(err).slice(0, 200))
  })
  page.on('requestfailed', req => {
    const url = req.url()
    if (url.indexOf(BASE) === 0 && url.indexOf('/ws') === -1) {
      results.push('REQ-FAIL [' + label + '] ' + req.failure() && req.failure().errorText + ' ' + url.slice(0, 120))
    }
  })
}

async function main() {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await ctx.newPage()
  collectConsole(page, 'home')

  // 1. 首页加载
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForSelector('.goods-card, .card', { timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(2500)
  const cards = await page.locator('.card').count()
  check('首页渲染物品卡片', cards >= 6, 'card数=' + cards)
  const imgsLoaded = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('.cover'))
    return imgs.filter(i => i.complete && i.naturalWidth > 0).length + '/' + imgs.length
  })
  check('卡片图片加载', imgsLoaded.split('/')[0] === imgsLoaded.split('/')[1] && imgsLoaded.split('/')[0] > 0, imgsLoaded)
  const cardW = await page.evaluate(() => {
    const c = document.querySelector('.card')
    return c ? Math.round(c.getBoundingClientRect().width) : 0
  })
  check('rpx 转换后卡片宽度合理(150-200px)', cardW >= 140 && cardW <= 210, 'cardW=' + cardW + 'px')
  const catCount = await page.locator('.cat-item').count()
  check('分类导航渲染', catCount === 8, '分类数=' + catCount)
  await page.screenshot({ path: 'shots/home.png', fullPage: false })

  // 2. 筛选：只看置换
  await page.locator('.f-item.ex').click()
  await page.waitForTimeout(1200)
  const exBadges = await page.locator('.badge-ex').count()
  check('只看置换筛选生效', exBadges > 0, '置换徽标=' + exBadges)
  await page.locator('.f-item.ex').click()
  await page.waitForTimeout(800)

  // 3. 详情页
  await page.locator('.card').first().click()
  await page.waitForSelector('.gallery', { timeout: 10000 })
  await page.waitForTimeout(1500)
  const title = await page.locator('.title').first().textContent()
  check('详情页加载', !!title && title.length > 2, '标题=' + (title || '').slice(0, 14))
  const hasPrice = await page.locator('.price-row .price, .price-row .price-ex').count()
  check('详情页价格/置换标识', hasPrice > 0)
  const bottomBtns = await page.locator('.bottom-bar').count()
  check('详情页底部操作栏', bottomBtns > 0)
  await page.screenshot({ path: 'shots/detail.png' })

  // 4. 登录流程（学生）
  await page.goto(BASE + '/#/pages/login/login', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  await page.locator('.demo-tip').nth(1).click()
  await page.waitForTimeout(300)
  const u = await page.locator('input').first().inputValue()
  check('演示账号填入', u === 'xiaolin', 'username=' + u)
  await page.locator('.login-btn').click()
  await page.waitForTimeout(2500)
  const loggedIn = await page.evaluate(() => {
    const s = localStorage.getItem('uni-app-x') || ''
    return !!localStorage.getItem('token')
  })
  check('登录成功存储 token', loggedIn)
  await page.screenshot({ path: 'shots/login.png' })

  // 5. 我的页面
  await page.goto(BASE + '/#/pages/user/user', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1800)
  const nick = await page.locator('.profile-card .nick').textContent().catch(() => '')
  check('个人中心显示昵称', (nick || '').indexOf('林小满') > -1, 'nick=' + nick)
  const stats = await page.locator('.stat .num').allTextContents()
  check('个人统计渲染', stats.length === 4 && stats.every(s => /^\d+$/.test(s)), stats.join('/'))

  // 6. 聊天：用户A(xiaolin) 与 用户B(mumu) 实时收发
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const pageB = await ctxB.newPage()
  collectConsole(pageB, 'userB')
  await pageB.goto(BASE + '/#/pages/login/login', { waitUntil: 'networkidle' })
  await pageB.waitForTimeout(1200)
  await pageB.locator('.demo-tip').first().click().catch(() => {})
  // mumu 登录：填表
  await pageB.evaluate(() => {
    const inputs = document.querySelectorAll('input')
    if (inputs[0]) { inputs[0].value = 'mumu' }
    if (inputs[1]) { inputs[1].value = '123456' }
  })
  await pageB.locator('input').first().fill('mumu')
  await pageB.locator('input').nth(1).fill('123456')
  await pageB.locator('.login-btn').click()
  await pageB.waitForTimeout(2200)

  // B 打开消息列表页（保持在线接收）
  await pageB.goto(BASE + '/#/pages/chat-list/chat-list', { waitUntil: 'networkidle' })
  await pageB.waitForTimeout(1500)

  // A 打开与 mumu 的聊天室（mumu id=7）
  await page.goto(BASE + '/#/pages/chat/chat?userId=7&goodsId=5', { waitUntil: 'networkidle' })
  await page.waitForTimeout(2000)
  const goodsBar = await page.locator('.goods-bar').count()
  check('聊天室关联物品条', goodsBar > 0)
  const text = '你好，台灯还在吗？测试' + Date.now()
  await page.locator('.input-bar input').fill(text)
  await page.locator('.send-btn').click()
  await page.waitForTimeout(2000)
  const sent = await page.locator('.bubble.mine').last().textContent()
  check('消息发送成功', (sent || '').indexOf('台灯') > -1, 'sent=' + (sent || '').slice(0, 20))

  // B 端应实时收到（WS 推送）
  await pageB.waitForTimeout(2000)
  const bConv = await pageB.locator('.conv-item').count()
  const bBadge = await pageB.locator('.badge').count()
  check('B 端实时收到会话', bConv >= 1, '会话数=' + bConv)
  check('B 端未读角标', bBadge >= 1)
  await pageB.screenshot({ path: 'shots/chat-list.png' })
  await page.screenshot({ path: 'shots/chat.png' })

  // 7. 发布页
  await page.goto(BASE + '/#/pages/publish/publish', { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  const imgCells = await page.locator('.img-cell').count()
  check('发布页渲染（图片位）', imgCells >= 1, 'cells=' + imgCells)
  await page.screenshot({ path: 'shots/publish.png' })

  // 8. 管理后台（admin）
  const ctxC = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const pageC = await ctxC.newPage()
  collectConsole(pageC, 'admin')
  await pageC.goto(BASE + '/#/pages/login/login', { waitUntil: 'networkidle' })
  await pageC.waitForTimeout(1200)
  await pageC.locator('input').first().fill('admin')
  await pageC.locator('input').nth(1).fill('admin123')
  await pageC.locator('.login-btn').click()
  await pageC.waitForTimeout(2200)
  await pageC.goto(BASE + '/#/pages/admin/admin', { waitUntil: 'networkidle' })
  await pageC.waitForTimeout(2000)
  const adminStats = await pageC.locator('.stat .num').allTextContents()
  check('后台统计渲染', adminStats.length === 4, adminStats.join('/'))
  const adminRows = await pageC.locator('.item').count()
  check('后台物品列表', adminRows >= 5, '行数=' + adminRows)
  await pageC.screenshot({ path: 'shots/admin.png' })

  // 9. 宽屏桌面布局检查
  const ctxW = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const pageW = await ctxW.newPage()
  await pageW.goto(BASE, { waitUntil: 'networkidle' })
  await pageW.waitForTimeout(2200)
  const bodyW = await pageW.evaluate(() => {
    const b = document.querySelector('uni-page-body')
    return b ? Math.round(b.getBoundingClientRect().width) : 0
  })
  check('宽屏居中容器(820px)', bodyW === 820, 'bodyW=' + bodyW)
  await pageW.screenshot({ path: 'shots/desktop.png' })

  await browser.close()

  console.log(results.join('\n'))
  const fails = results.filter(r => r.indexOf('FAIL') === 0 || r.indexOf('ERROR') > -1).length
  console.log('\n总计: ' + results.length + ' 项, 失败: ' + fails)
  process.exit(fails === 0 ? 0 : 1)
}

main().catch(e => { console.error('FATAL:', e); process.exit(2) })
