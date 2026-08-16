// H5 专用 PostCSS 插件：把 rpx 按 750 设计稿换算为固定 px（1rpx = 0.5px）
// 目的：H5 端在宽屏/桌面浏览器上保持手机版式、不会随窗口放大失真
module.exports = function rpxToPxPlugin() {
  return {
    postcssPlugin: 'rpx-to-px',
    Declaration(decl) {
      if (decl.value && decl.value.indexOf('rpx') !== -1) {
        decl.value = decl.value.replace(/(-?\d+(?:\.\d+)?)rpx/g, function (m, num) {
          return 'calc(' + num + ' * 0.5px)'
        })
      }
    }
  }
}
module.exports.postcss = true
