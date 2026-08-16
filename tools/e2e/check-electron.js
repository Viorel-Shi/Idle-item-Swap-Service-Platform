// 完整端到端验证（Playwright 驱动 Electron，加载后端托管的 H5）
const { _electron: electron } = require('playwright')
const path = require('path')
const { spawn } = require('child_process')

const BASE = 'http://127.0.0.1:3000'
const ELECTRON_DIR = path.join(__dirname, '..', '..', 'electron')
const SERVER_DIR = path.join(__dirname, '..', '..', 'server')
const SHOTS = path.join(__dirname, 'shots')

const results = []
const check = (name, ok, extra) => {
  const line = (ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : '')
  results.push(line)
  console.log(line)
}
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function step(name, fn) {
  try {
    await fn()
  } catch (e) {
    check(name, false, 'exception: ' + String(e).slice(0, 160).replace(/\n/g, ' '))
  }
}

function watch(page, label) {
  page.on('console', msg => {
    const t = msg.text()
    if (msg.type() === 'error' && t.indexOf('Electron Security Warning') === -1 && t.indexOf('401') === -1) {
      console.log('CONSOLE-ERROR [' + label + '] ' + t.slice(0, 160))
    }
  })
  page.on('pageerror', err => console.log('PAGE-ERROR [' + label + '] ' + String(err).slice(0, 160)))
}

async function main() {
  const app = await electron.launch({
    args: ['main.js'],
    cwd: ELECTRON_DIR,
    executablePath: path.join(ELECTRON_DIR, 'node_modules', 'electron', 'dist', 'electron.exe')
  })
  const page = await app.firstWindow()
  watch(page, 'main')
  await page.waitForTimeout(4000)

  await step('首页瀑布流卡片', async () => {
    const cards = await page.locator('.card').count()
    check('首页瀑布流卡片', cards >= 8, 'cards=' + cards)
  })
  await step('分类导航 8 项', async () => {
    const cats = await page.locator('.cat-item').count()
    check('分类导航 8 项', cats === 8, 'cats=' + cats)
  })
  await step('TabBar 渲染', async () => {
    check('TabBar 渲染', (await page.locator('uni-tabbar').count()) > 0)
  })
  await step('首页截图', async () => {
    await page.screenshot({ path: path.join(SHOTS, '01-home.png') })
  })

  await step('只看置换筛选', async () => {
    await page.locator('.f-item.ex').click()
    await sleep(1500)
    const exCards = await page.locator('.badge-ex').count()
    check('只看置换筛选', exCards >= 3, '置换卡片=' + exCards)
    await page.locator('.f-item.ex').click()
    await sleep(1000)
  })

  await step('详情页', async () => {
    await page.locator('.card').first().click()
    await page.waitForSelector('.gallery', { timeout: 12000 })
    await sleep(1800)
    const t = await page.locator('.title').first().textContent().catch(() => '')
    check('详情页加载', t.length > 2, '标题=' + t.slice(0, 12))
    check('底部操作栏', (await page.locator('.bottom-bar').count()) > 0)
    const d = await page.locator('.desc').textContent().catch(() => '')
    check('物品描述展示', d.length > 0)
    await page.screenshot({ path: path.join(SHOTS, '02-detail.png') })
    await page.goBack()
    await sleep(1200)
  })

  await step('登录 xiaolin', async () => {
    await page.goto(BASE + '/#/pages/login/login')
    await sleep(1600)
    await page.locator('input').first().fill('xiaolin')
    await page.locator('input').nth(1).fill('123456')
    await page.locator('.login-btn').click()
    await sleep(2800)
    const token = await page.evaluate(() => localStorage.getItem('token') || '')
    check('登录成功写入 token', token.length > 20, 'token=' + token.slice(0, 14) + '...')
    await page.screenshot({ path: path.join(SHOTS, '03-login.png') })
  })

  await step('个人中心', async () => {
    await page.goto(BASE + '/#/pages/user/user')
    await sleep(2200)
    const nick = await page.locator('.profile-card .nick').textContent().catch(() => '')
    check('个人中心昵称', nick.indexOf('林小满') > -1, 'nick=' + nick)
    const nums = await page.locator('.stat .num').allTextContents()
    check('统计四格', nums.length === 4 && nums.every(s => /^\d+$/.test(s)), nums.join('/'))
    await page.screenshot({ path: path.join(SHOTS, '04-user.png') })
  })

  // WS 接收端（mumu 身份）
  const wsProc = spawn('node', ['scripts/ws-receiver.js', 'mumu', '123456'], { cwd: SERVER_DIR })
  let wsOut = ''
  wsProc.stdout.on('data', d => { wsOut += d.toString() })
  await sleep(1200)

  await step('聊天室与实时推送', async () => {
    await page.goto(BASE + '/#/pages/chat/chat?userId=7&goodsId=5')
    await sleep(2600)
    check('聊天室关联物品条', (await page.locator('.goods-bar').count()) > 0)
    const msgText = '你好，护眼台灯还在吗？e2e-' + Date.now()
    await page.locator('.input-bar input').fill(msgText)
    await page.locator('.send-btn').click()
    await sleep(2500)
    const bubbles = await page.locator('.bubble.mine').allTextContents()
    check('消息气泡上屏', bubbles.some(b => b.indexOf('台灯') > -1), (bubbles.pop() || '').slice(0, 18))
    await sleep(1500)
    check('WS 实时推送给对方', wsOut.indexOf('WS-MESSAGE') > -1 && wsOut.indexOf('台灯') > -1, wsOut.replace(/\n/g, ' ').slice(0, 90))
    await page.screenshot({ path: path.join(SHOTS, '05-chat.png') })
  })
  try { wsProc.kill() } catch (e) {}

  await step('收藏切换', async () => {
    await page.goto(BASE + '/#/pages/detail/detail?id=9')
    await sleep(2200)
    const before = (await page.locator('.act-text').first().textContent()).trim()
    await page.locator('.act').first().click()
    await sleep(1800)
    const after = (await page.locator('.act-text').first().textContent()).trim()
    check('收藏切换', before !== after, before + ' -> ' + after)
  })

  // 清理历史订单，保证可重复运行
  await step('API清理历史订单', async () => {
    const loginRes = await fetch(BASE + '/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'xiaolin', password: '123456' })
    })
    const loginJson = await loginRes.json()
    const t = loginJson.data && loginJson.data.token
    const boughtRes = await fetch(BASE + '/api/orders/bought', { headers: { Authorization: 'Bearer ' + t } })
    const bought = await boughtRes.json()
    const orders = bought.data || []
    for (const o of orders) {
      if (o.goods_id === 9 && (o.status === 'pending' || o.status === 'accepted')) {
        await fetch(BASE + '/api/orders/' + o.id + '/status', {
          method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
          body: JSON.stringify({ action: 'cancel' })
        })
      }
    }
    check('API清理历史订单', true)
  })

  await step('我想要→订单', async () => {
    await page.locator('.want-btn').click()
    await sleep(1600)
    const modalInput = page.locator('.uni-modal__textarea').first()
    const modalOpened = (await modalInput.count()) > 0
    check('求购弹窗打开', modalOpened)
    if (modalOpened) {
      await modalInput.fill('我是林小满，想买')
      await page.locator('.uni-modal__btn_primary').last().click()
      await sleep(3200)
    }
    const url = await page.url()
    check('意向发送并跳转聊天', url.indexOf('/pages/chat/chat') > -1, url.slice(-40))
    await page.screenshot({ path: path.join(SHOTS, '06-want.png') })
  })

  await step('我买到的列表', async () => {
    await page.goto(BASE + '/#/pages/my-bought/my-bought')
    await sleep(2200)
    check('我买到的列表', (await page.locator('.item').count()) >= 1)
    await page.screenshot({ path: path.join(SHOTS, '07-bought.png') })
  })

  await step('发布物品（图片上传+表单）', async () => {
    await page.goto(BASE + '/#/pages/publish/publish')
    await sleep(1800)
    const chooserPromise = page.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null)
    await page.locator('.img-cell.add').click()
    const chooser = await chooserPromise
    let uploaded = false
    if (chooser) {
      await chooser.setFiles(path.join(SERVER_DIR, 'public', 'placeholders', 'img-3.png'))
      await sleep(3000)
      uploaded = (await page.locator('.img-cell .img').count()) >= 1
    }
    check('图片选择上传', uploaded)
    await page.locator('.field').filter({ hasText: '物品名称' }).locator('input').fill('e2e测试台灯' + Date.now())
    await page.locator('.field').filter({ hasText: '分类' }).locator('uni-picker').click()
    await sleep(1300)
    await page.evaluate(label => {
      const containers = Array.from(document.querySelectorAll('.uni-picker-container'))
      const open = containers.filter(c => {
        const r = c.getBoundingClientRect()
        return r.width > 0 && r.height > 0
      })
      const box = open[0] || document
      const target = Array.from(box.querySelectorAll('.uni-picker-item')).find(i => i.textContent.trim() === label)
      if (target) target.click()
      const btn = box.querySelector('.uni-picker-action-confirm')
      if (btn) btn.click()
    }, '生活用品')
    await sleep(800)
    await page.locator('.seg-item').nth(1).click()
    await sleep(400)
    await page.locator('.field').filter({ hasText: '想换什么' }).locator('input').fill('想换一个蓝牙音箱')
    await page.locator('uni-textarea textarea').fill('端到端测试发布的置换物品')
    await page.locator('.submit-btn').click()
    await sleep(3200)
    const afterUrl = await page.url()
    const bodyHasToast = await page.evaluate(() => document.body.innerText.indexOf('发布成功') > -1)
    check('发布成功', afterUrl.indexOf('#/') > -1 && afterUrl.indexOf('publish') === -1 || bodyHasToast, afterUrl.slice(-30))
    await page.screenshot({ path: path.join(SHOTS, '08-publish.png') })
  })

  await step('我的发布列表', async () => {
    await page.goto(BASE + '/#/pages/my-posts/my-posts')
    await sleep(2200)
    check('我的发布列表', (await page.locator('.item').count()) >= 1)
    const titles = await page.locator('.title').allTextContents()
    check('新发布物品可见', titles.some(t => t.indexOf('e2e测试台灯') > -1))
    await page.screenshot({ path: path.join(SHOTS, '09-myposts.png') })
  })

  await step('管理后台', async () => {
    await page.evaluate(() => localStorage.clear())
    await page.goto(BASE + '/#/pages/login/login')
    await sleep(1500)
    await page.locator('input').first().fill('admin')
    await page.locator('input').nth(1).fill('admin123')
    await page.locator('.login-btn').click()
    await sleep(2800)
    await page.goto(BASE + '/#/pages/admin/admin')
    await sleep(2600)
    const nums = await page.locator('.stat .num').allTextContents()
    check('后台统计', nums.length === 4 && nums.every(s => /^\d+$/.test(s)), nums.join('/'))
    const rows = await page.locator('.item').count()
    check('后台物品列表', rows >= 5, 'rows=' + rows)

    const targetRow = page.locator('.item').filter({ hasText: 'e2e测试台灯' }).first()
    if (await targetRow.count() > 0) {
      await targetRow.locator('.btn.danger').click()
      await sleep(1600)
      const mi = page.locator('.uni-modal__textarea').first()
      if (await mi.count() > 0) {
        await mi.fill('测试违规下架')
        await page.locator('.uni-modal__btn_primary').last().click()
        await sleep(3000)
      }
      const rowText = await targetRow.textContent()
      check('违规下架操作', rowText.indexOf('已下架') > -1, rowText.slice(0, 40).replace(/\n/g, ' '))
    } else {
      check('违规下架操作', false, '未找到测试物品')
    }
    await page.screenshot({ path: path.join(SHOTS, '10-admin.png') })
  })

  await step('清理测试数据', async () => {
    const loginRes = await fetch(BASE + '/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'xiaolin', password: '123456' })
    })
    const loginJson = await loginRes.json()
    const t = loginJson.data && loginJson.data.token
    const myRes = await fetch(BASE + '/api/goods/my', { headers: { Authorization: 'Bearer ' + t } })
    const my = await myRes.json()
    for (const g of (my.data || [])) {
      if (String(g.title).indexOf('e2e测试台灯') === 0) {
        await fetch(BASE + '/api/goods/' + g.id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + t } })
      }
    }
    check('清理测试数据', true)
  })

  await app.close()
  const fails = results.filter(r => r.indexOf('FAIL') === 0).length
  console.log('\n总计: ' + results.length + ' 项, 失败: ' + fails)
  process.exit(fails === 0 ? 0 : 1)
}

main().catch(e => {
  console.error('FATAL:', e)
  process.exit(2)
})
