// 图片上传（multer）
const express = require('express')
const multer = require('multer')
const path = require('path')
const config = require('../config')
const { auth } = require('../utils/auth')

const router = express.Router()

const ALLOWED = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.UPLOAD_DIR),
  filename: (req, file, cb) => {
    let ext = (path.extname(file.originalname) || '.jpg').toLowerCase()
    if (!['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) ext = '.jpg'
    cb(null, Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED.includes(file.mimetype))
})

// POST /api/upload  form-data: file
router.post('/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.fail('请选择图片文件（jpg/png/gif/webp，10MB以内）')
  res.ok({ url: 'uploads/' + req.file.filename })
})

module.exports = router
