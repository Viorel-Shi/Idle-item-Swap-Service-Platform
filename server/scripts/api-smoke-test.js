// 全链路 API 冒烟测试（24 项检查，含数据自清理，可重复运行）
const BASE = 'http://127.0.0.1:3000'

async function req(method, path, body, token) {
  const hasBody = body && (method === 'POST' || method === 'PUT' || method === 'DELETE')
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: hasBody ? JSON.stringify(body) : undefined
  })
  const json = await res.json()
  return { status: res.status, json }
}

async function main() {
  const results = []
  const check = (name, ok, extra) => {
    results.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : ''))
  }

  // 1. 登录
  const login = await req('POST', '/api/auth/login', { username: 'xiaolin', password: '123456' })
  check('学生登录', login.json.code === 0 && login.json.data.token, 'token=' + String(login.json.data && login.json.data.token ? 'ok' : 'none'))
  const token = login.json.data.token

  // 2. 错误密码
  const bad = await req('POST', '/api/auth/login', { username: 'xiaolin', password: 'wrong' })
  check('错误密码拒绝', bad.json.code !== 0)

  // 3. 发布物品
  const pub = await req('POST', '/api/goods', {
    title: '测试物品-蓝牙音箱', category: 'digital', mode: 'sell', price: 66,
    description: '冒烟测试物品', images: ['placeholders/img-1.png'], location: '图书馆一楼'
  }, token)
  check('发布物品', pub.json.code === 0, 'id=' + (pub.json.data && pub.json.data.id))
  const goodsId = pub.json.data.id

  // 4. 列表筛选（只看置换）
  const exList = await req('GET', '/api/goods?exchangeOnly=1&pageSize=50')
  const allEx = exList.json.data.list.every(g => g.mode === 'exchange')
  check('只看置换筛选', exList.json.code === 0 && allEx, 'count=' + exList.json.data.total)

  // 5. 搜索
  const search = await req('GET', '/api/goods?keyword=' + encodeURIComponent('蓝牙'))
  check('关键词搜索', search.json.code === 0 && search.json.data.list.length >= 1)

  // 6. 收藏
  const fav = await req('POST', '/api/goods/' + goodsId + '/favorite', {}, token)
  check('收藏', fav.json.code === 0 && fav.json.data.favorited === true)
  const unfav = await req('POST', '/api/goods/' + goodsId + '/favorite', {}, token)
  check('取消收藏', unfav.json.code === 0 && unfav.json.data.favorited === false)

  // 7. 编辑
  const upd = await req('PUT', '/api/goods/' + goodsId, {
    title: '测试物品-蓝牙音箱(改)', category: 'digital', mode: 'sell', price: 88,
    description: '编辑后的描述', images: ['placeholders/img-2.png'], location: '第二食堂'
  }, token)
  check('编辑物品', upd.json.code === 0)

  // 8. 另一位用户发起订单
  const login2 = await req('POST', '/api/auth/login', { username: 'mumu', password: '123456' })
  const token2 = login2.json.data.token
  const order = await req('POST', '/api/orders', { goodsId, type: 'buy', message: '便宜点？' }, token2)
  check('发起购买意向', order.json.code === 0, 'orderId=' + (order.json.data && order.json.data.id))

  // 9. 自己不能买自己的
  const selfOrder = await req('POST', '/api/orders', { goodsId, type: 'buy' }, token)
  check('禁止自买', selfOrder.json.code !== 0)

  // 10. 卖家接受并完成
  const accept = await req('PUT', '/api/orders/' + order.json.data.id + '/status', { action: 'accept' }, token)
  check('卖家接受订单', accept.json.code === 0)
  const done = await req('PUT', '/api/orders/' + order.json.data.id + '/status', { action: 'done' }, token)
  check('卖家完成交易', done.json.code === 0)
  const soldDetail = await req('GET', '/api/goods/' + goodsId)
  check('物品标记已售出', soldDetail.json.code === 0 && soldDetail.json.data.status === 'sold')

  // 11. 聊天消息（HTTP）
  const msg = await req('POST', '/api/chat/messages', { to: 2, content: '你好，物品还在吗？', goodsId }, token2)
  check('发送私信', msg.json.code === 0)

  // 12. 会话列表 + 未读
  const convs = await req('GET', '/api/chat/conversations', {}, token)
  check('会话列表', convs.json.code === 0 && convs.json.data.length >= 1, '会话数=' + convs.json.data.length)
  const unread = await req('GET', '/api/chat/unread-total', {}, token)
  check('未读计数', unread.json.code === 0 && unread.json.data >= 1, 'unread=' + unread.json.data)
  const hist = await req('GET', '/api/chat/messages/7', {}, token)
  check('聊天记录', hist.json.code === 0 && hist.json.data.list.length >= 1)

  // 13. 后台
  const adminLogin = await req('POST', '/api/auth/login', { username: 'admin', password: 'admin123' })
  const adminToken = adminLogin.json.data.token
  const stats = await req('GET', '/api/admin/stats', {}, adminToken)
  check('后台统计', stats.json.code === 0 && stats.json.data.goods >= 12)
  const off = await req('PUT', '/api/admin/goods/' + goodsId + '/status', { status: 'off', reason: '测试违规下架' }, adminToken)
  check('管理员下架', off.json.code === 0)
  const offNoReason = await req('PUT', '/api/admin/goods/1/status', { status: 'off' }, adminToken)
  check('下架需填原因', offNoReason.json.code !== 0)
  const forbidden = await req('GET', '/api/admin/stats', {}, token)
  check('普通用户无后台权限', forbidden.json.code !== 0)

  // 14. 用户中心统计
  const ustats = await req('GET', '/api/user/stats', {}, token)
  check('个人统计', ustats.json.code === 0 && typeof ustats.json.data.publish === 'number')

  // 15. 修改资料
  const prof = await req('PUT', '/api/user/profile', { nickname: '林小满', bio: '测试简介' }, token)
  check('修改资料', prof.json.code === 0 && prof.json.data.bio === '测试简介')

  // 16. 修改密码（改→新密码可登录→旧密码失效→改回）
  const pwdChange = await req('PUT', '/api/user/password', { oldPassword: '123456', newPassword: 'test123456' }, token)
  check('修改密码', pwdChange.json.code === 0)
  const loginNew = await req('POST', '/api/auth/login', { username: 'xiaolin', password: 'test123456' })
  check('新密码可登录', loginNew.json.code === 0 && !!loginNew.json.data.token)
  const loginOld = await req('POST', '/api/auth/login', { username: 'xiaolin', password: '123456' })
  check('旧密码已失效', loginOld.json.code !== 0)
  const pwdRestore = await req('PUT', '/api/user/password', { oldPassword: 'test123456', newPassword: '123456' }, token)
  check('密码改回', pwdRestore.json.code === 0)
  const wrongOld = await req('PUT', '/api/user/password', { oldPassword: 'wrong-old', newPassword: 'abc123456' }, token)
  check('原密码错误拒绝', wrongOld.json.code !== 0)

  // 17. 图片上传：非法文件类型拒绝 + 未登录拒绝
  const badFd = new FormData()
  badFd.append('file', new Blob(['not-an-image'], { type: 'text/plain' }), 'evil.txt')
  const upBad = await fetch(BASE + '/api/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: badFd })
  const upBadJson = await upBad.json()
  check('非法文件类型拒绝', upBadJson.code !== 0)
  const upNoAuth = await fetch(BASE + '/api/upload', { method: 'POST', body: badFd })
  const upNoAuthJson = await upNoAuth.json()
  check('未登录上传拒绝', upNoAuthJson.code !== 0)

  // 18. 清理本次测试产生的物品（软删除）
  await req('DELETE', '/api/goods/' + goodsId, null, token)
  const myAfter = await req('GET', '/api/goods/my', {}, token)
  const cleaned = myAfter.json.code === 0 && myAfter.json.data.every(g => g.id !== goodsId)
  check('测试数据清理', cleaned)

  console.log(results.join('\n'))
  const fails = results.filter(r => r.startsWith('FAIL')).length
  console.log('\n' + (fails === 0 ? 'ALL PASS ✔' : fails + ' FAILED ✘'))
  process.exit(fails === 0 ? 0 : 1)
}

main().catch(e => { console.error(e); process.exit(1) })
