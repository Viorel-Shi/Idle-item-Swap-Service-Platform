// 校园智能物联闲置置换服务平台 - 后端入口
const fs = require('fs')
const path = require('path')
const express = require('express')
const cors = require('cors')
const http = require('http')
const config = require('./config')
const db = require('./db')
const { attachWebSocket } = require('./ws')

const app = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))

// 统一响应格式 res.ok / res.fail
app.use((req, res, next) => {
  res.ok = data => res.json({ code: 0, msg: 'ok', data })
  res.fail = (msg = '操作失败', code = 1, status = 200) => res.status(status).json({ code, msg, data: null })
  next()
})

// 静态资源：用户上传 + 内置占位图
app.use('/uploads', express.static(config.UPLOAD_DIR))
app.use('/placeholders', express.static(path.join(config.PUBLIC_DIR, 'placeholders')))

// 业务路由
app.use('/api/auth', require('./routes/auth'))
app.use('/api/user', require('./routes/user'))
app.use('/api/goods', require('./routes/goods'))
app.use('/api/orders', require('./routes/orders'))
app.use('/api/chat', require('./routes/chat'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api', require('./routes/upload'))

app.use('/api', (req, res) => res.fail('接口不存在', 404, 404))

// 托管 H5 构建产物（frontend 构建后自动生效）
const h5 = config.H5_DIST
if (fs.existsSync(path.join(h5, 'index.html'))) {
  app.use(express.static(h5))
  app.use((req, res) => {
    if (req.method !== 'GET') return res.fail('接口不存在', 404, 404)
    res.sendFile(path.join(h5, 'index.html'))
  })
  console.log('[h5] 已托管前端页面：http://127.0.0.1:' + config.PORT)
}

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('[error]', err)
  if (res.headersSent) return next(err)
  res.status(500).json({ code: 500, msg: '服务器内部错误', data: null })
})

// 内置图片资源（占位图/头像/TabBar图标/Logo）缺失时自动生成
const placeholdersDir = path.join(config.PUBLIC_DIR, 'placeholders')
if (!fs.existsSync(path.join(placeholdersDir, 'logo.png'))) {
  try {
    require('./scripts/gen-images').generateAll()
  } catch (e) {
    console.warn('[warn] 内置图片生成失败，可手动执行 npm run gen-images：', e.message)
  }
}

const server = http.createServer(app)
attachWebSocket(server)

server.listen(config.PORT, config.HOST, () => {
  console.log('')
  console.log('✅ 校园智能物联闲置置换服务平台 后端已启动')
  console.log('   本机访问：http://127.0.0.1:' + config.PORT)
  console.log('   局域网访问（手机/真机调试）：http://<本机IP>:' + config.PORT)
  console.log('')
})
