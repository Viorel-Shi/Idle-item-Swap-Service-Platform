// 服务端全局配置
const path = require('path')

module.exports = {
  // 服务端口（0.0.0.0 监听，便于手机/局域网访问）
  PORT: Number(process.env.PORT || 3000),
  HOST: process.env.HOST || '0.0.0.0',
  // JWT 密钥（生产环境请通过环境变量覆盖）
  JWT_SECRET: process.env.JWT_SECRET || 'campus-swap-jwt-secret-2024',
  TOKEN_EXPIRES: '7d',
  // SQLite 数据库文件
  DB_PATH: path.join(__dirname, 'data', 'campus-swap.db'),
  // 上传图片目录（运行时生成，已 gitignore）
  UPLOAD_DIR: path.join(__dirname, 'uploads'),
  // 内置占位图片目录
  PUBLIC_DIR: path.join(__dirname, 'public'),
  // H5 构建产物（由 frontend 构建后托管）
  H5_DIST: path.join(__dirname, '..', 'frontend', 'dist', 'build', 'h5')
}
