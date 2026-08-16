// 注册 / 登录
const express = require('express')
const bcrypt = require('bcryptjs')
const db = require('../db')
const { sign, auth } = require('../utils/auth')

const router = express.Router()

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/

// POST /api/auth/register  { username, password, nickname, college?, gender? }
router.post('/register', (req, res) => {
  const { username, password, nickname, college, gender } = req.body || {}
  const name = String(username || '').trim()
  const pwd = String(password || '')
  const nick = String(nickname || '').trim()

  if (!USERNAME_RE.test(name)) return res.fail('学号/用户名需为3-20位字母、数字或下划线')
  if (pwd.length < 6 || pwd.length > 32) return res.fail('密码长度需为 6-32 位')
  if (!nick || nick.length > 20) return res.fail('请填写昵称（20字以内）')

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(name)
  if (exists) return res.fail('该学号/用户名已注册')

  const info = db.prepare('INSERT INTO users (username, password, nickname, college, gender) VALUES (?,?,?,?,?)')
    .run(name, bcrypt.hashSync(pwd, 10), nick, String(college || '').trim(), String(gender || '保密'))

  const user = db.publicUser(info.lastInsertRowid)
  res.ok({ token: sign(user), user })
})

// POST /api/auth/login  { username, password }
router.post('/login', (req, res) => {
  const { username, password } = req.body || {}
  const name = String(username || '').trim()
  const pwd = String(password || '')
  if (!name || !pwd) return res.fail('请输入用户名和密码')

  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(name)
  if (!row || !bcrypt.compareSync(pwd, row.password)) return res.fail('用户名或密码错误')

  const user = db.publicUser(row.id)
  res.ok({ token: sign(user), user })
})

// GET /api/auth/me  当前登录用户
router.get('/me', auth, (req, res) => {
  const user = db.publicUser(req.user.id)
  if (!user) return res.fail('用户不存在', 401, 401)
  res.ok(user)
})

module.exports = router
