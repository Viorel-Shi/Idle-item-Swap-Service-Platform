// 登录鉴权中间件 + JWT 签发
const jwt = require('jsonwebtoken')
const config = require('../config')

function sign(user) {
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, config.JWT_SECRET, { expiresIn: config.TOKEN_EXPIRES })
}

function auth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return res.fail('请先登录', 401, 401)
  try {
    const payload = jwt.verify(token, config.JWT_SECRET)
    req.user = { id: payload.id, username: payload.username, role: payload.role }
    next()
  } catch (e) {
    return res.fail('登录已过期，请重新登录', 401, 401)
  }
}

// 可选鉴权：有 token 就解析，没有也放行
function authOptional(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (token) {
    try {
      const payload = jwt.verify(token, config.JWT_SECRET)
      req.user = { id: payload.id, username: payload.username, role: payload.role }
    } catch (e) {}
  }
  next()
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.fail('无管理员权限', 403, 403)
  next()
}

module.exports = { sign, auth, authOptional, adminOnly }
