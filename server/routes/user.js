// 用户资料 / 统计
const express = require('express')
const bcrypt = require('bcryptjs')
const db = require('../db')
const { auth } = require('../utils/auth')

const router = express.Router()

// GET /api/user/stats  个人中心四个统计数字
router.get('/stats', auth, (req, res) => {
  const me = req.user.id
  const publish = db.prepare("SELECT COUNT(*) AS c FROM goods WHERE user_id = ? AND status != 'deleted'").get(me).c
  const favorite = db.prepare('SELECT COUNT(*) AS c FROM favorites WHERE user_id = ?').get(me).c
  const bought = db.prepare('SELECT COUNT(*) AS c FROM orders WHERE buyer_id = ?').get(me).c
  const sold = db.prepare('SELECT COUNT(*) AS c FROM orders WHERE seller_id = ?').get(me).c
  res.ok({ publish, favorite, bought, sold })
})

// PUT /api/user/profile  { nickname?, avatar?, college?, gender?, bio? }
router.put('/profile', auth, (req, res) => {
  const me = req.user.id
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(me)
  if (!user) return res.fail('用户不存在', 401, 401)

  const b = req.body || {}
  const nickname = b.nickname !== undefined ? String(b.nickname).trim() : user.nickname
  const avatar = b.avatar !== undefined ? String(b.avatar).trim() : user.avatar
  const college = b.college !== undefined ? String(b.college).trim() : user.college
  const gender = b.gender !== undefined ? String(b.gender).trim() : user.gender
  const bio = b.bio !== undefined ? String(b.bio).trim() : user.bio

  if (!nickname || nickname.length > 20) return res.fail('昵称需为1-20个字符')
  if (avatar && avatar.length > 200) return res.fail('头像地址不合法')
  if (bio.length > 120) return res.fail('个人简介不超过120字')

  db.prepare('UPDATE users SET nickname=?, avatar=?, college=?, gender=?, bio=? WHERE id=?')
    .run(nickname, avatar, college, gender, bio, me)

  res.ok(db.publicUser(me))
})

// PUT /api/user/password  { oldPassword, newPassword }
router.put('/password', auth, (req, res) => {
  const me = req.user.id
  const { oldPassword, newPassword } = req.body || {}
  const oldPwd = String(oldPassword || '')
  const newPwd = String(newPassword || '')
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(me)
  if (!user) return res.fail('用户不存在', 401, 401)
  if (!bcrypt.compareSync(oldPwd, user.password)) return res.fail('原密码不正确')
  if (newPwd.length < 6 || newPwd.length > 32) return res.fail('新密码长度需为 6-32 位')

  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(bcrypt.hashSync(newPwd, 10), me)
  res.ok(null)
})

module.exports = router
