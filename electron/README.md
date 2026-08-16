# Electron 桌面端

将 H5 前端以 Windows 桌面程序的形式运行。

## 目录说明

- `main.js`：主进程，创建窗口并加载后端托管的 H5 页面
- `preload.js`：预加载脚本
- `build/icon.png` / `build/icon.ico`：应用图标（由 `server/scripts/gen-images.js` 生成）

## 使用步骤

1. 确保后端已启动（默认 http://127.0.0.1:3000），且 H5 已构建
2. `npm install`（首次，会下载 Electron，较大）
3. `npm start` 开发预览
4. `npm run dist` 打包：
   - `dist/campus-swap-setup-1.0.0.exe`（NSIS 安装包）
   - `dist/campus-swap-portable-1.0.0.exe`（绿色免安装版）

## 连接远程服务器

- 方式一：修改 `main.js` 顶部的 `SERVER_URL`
- 方式二：`set CAMPUS_SERVER=http://192.168.x.x:3000 && npm start`

## 常见问题

- **打包时报 `Cannot create symbolic link ... 客户端没有所需的特权`**：这是 Windows 符号链接权限限制。
  解决办法（任选其一）：① 系统设置开启「开发者模式」；② 以管理员身份运行终端再打包。
- **下载 Electron 慢**：可设置镜像后重试：
  `set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/`
  `set ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/`
