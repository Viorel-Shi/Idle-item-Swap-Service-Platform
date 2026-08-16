# 校园智能物联闲置置换服务平台

> 一套基于 **Vue3 + Uni-App + Express + SQLite** 的校园闲置物品置换平台。
> 一次维护前端代码，同时产出 **H5 网页端 / Windows 桌面程序 / 安卓 APP**。

面向在校大学生，支持二手物品出售、**以物换物置换**，模仿闲鱼简洁 UI 风格，实现物品发布、搜索浏览、私信聊天、个人中心、后台管理等完整功能。

- ✅ H5 网页端：浏览器直接访问
- ✅ Windows 客户端：Electron 打包桌面程序
- ✅ Android APP：Uni-App 编译安卓安装包
- ✅ 置换模式：不交易金钱，学生互相交换闲置物品
- ✅ 即时私信：WebSocket 实时聊天

---

## 一、技术栈

| 层 | 技术 |
| --- | --- |
| 前端 | Vue 3 + Uni-App（Vite 构建，一套代码多端运行） |
| 后端 | Node.js + Express |
| 数据库 | SQLite（better-sqlite3，自动降级 node:sqlite） |
| 实时通信 | WebSocket（ws） |
| 桌面端 | Electron + electron-builder |
| 移动端 | Uni-App 编译为安卓 APK（HBuilderX 云打包） |

## 二、界面预览

实际运行截图（H5 端，完整截图见 `tools/e2e/shots/` 目录）：

| 首页瀑布流 | 物品详情 | 聊天室 |
| --- | --- | --- |
| ![首页](tools/e2e/shots/01-home.png) | ![详情](tools/e2e/shots/02-detail.png) | ![聊天](tools/e2e/shots/05-chat.png) |

| 发布闲置 | 个人中心 | 管理后台 |
| --- | --- | --- |
| ![发布](tools/e2e/shots/08-publish.png) | ![我的](tools/e2e/shots/04-user.png) | ![后台](tools/e2e/shots/10-admin.png) |

## 三、功能清单

- **用户模块**：注册登录（学号）、个人中心、头像昵称、学院资料、修改密码
- **物品发布**：多图上传、名称、分类、价格 / 置换模式（以物换物）、描述、校园位置标签、编辑、下架、删除
- **首页**：瀑布流列表、分类导航、搜索框、筛选（最新 / 价格升降序 / 只看置换）
- **物品详情**：大图轮播、物品信息、发布者信息、收藏、私聊、我想要 / 我想置换
- **聊天模块**：WebSocket 即时私信、会话列表、未读角标、关联物品跳转
- **交易意向**：我买到的 / 我卖出的（购买与置换两种类型），接受 / 完成 / 拒绝
- **基础后台**：数据统计、发布列表查看、**违规物品下架（需填写原因）**、恢复上架

## 四、目录结构

```
校园智能物联闲置置换服务平台/
├── README.md                  # 本文档
├── package.json               # 根脚本（一键启动各端）
├── .gitignore
│
├── server/                    # ── 后端 Express + SQLite ──
│   ├── app.js                 # 服务入口（同时托管 H5 构建产物）
│   ├── config.js              # 端口 / JWT / 路径配置
│   ├── db.js                  # 建表 + 演示数据初始化
│   ├── ws.js                  # WebSocket 即时聊天
│   ├── utils/auth.js          # JWT 鉴权中间件
│   ├── routes/
│   │   ├── auth.js            # 注册 / 登录 / me
│   │   ├── user.js            # 资料 / 密码 / 统计
│   │   ├── goods.js           # 列表 / 详情 / 发布 / 收藏 / 状态
│   │   ├── orders.js          # 交易意向（我想要 / 我想置换）
│   │   ├── chat.js            # 会话 / 历史消息 / 已读
│   │   ├── upload.js          # 图片上传（multer）
│   │   └── admin.js           # 后台统计 / 违规下架
│   ├── scripts/
│   │   ├── gen-images.js      # 生成占位图 / TabBar 图标 / 应用图标（缺失时后端自动补生成）
│   │   ├── api-smoke-test.js  # 后端全链路自测（31 项，含数据自清理）
│   │   ├── ws-send-test.js    # WebSocket 发送通道测试（6 项）
│   │   ├── ws-ping-check.js   # WS 通道在线 ping/pong 快速验证（无副作用）
│   │   └── ws-receiver.js     # WS 接收端测试工具
│   ├── public/placeholders/   # 内置占位图片（种子数据用）
│   ├── data/                  # SQLite 数据库（运行时生成，已忽略）
│   └── uploads/               # 用户上传图片（运行时生成，已忽略）
│
├── frontend/                  # ── 前端 Uni-App（Vue3）──
│   ├── package.json
│   ├── vite.config.js         # H5 代理 + rpx 处理
│   ├── rpx-to-px.js           # H5 端 rpx→px 插件（桌面不失真）
│   ├── index.html
│   ├── static/tabbar/         # TabBar 图标
│   └── src/
│       ├── main.js / App.vue / uni.scss
│       ├── manifest.json      # 多端配置（安卓打包用）
│       ├── pages.json         # 页面路由 + TabBar
│       ├── config.js          # ★ 服务器地址配置（安卓端改这里）
│       ├── api/               # 接口封装（auth/goods/orders/chat/user/admin）
│       ├── store/auth.js      # 登录状态
│       ├── utils/             # ws 连接 / 格式化 / 常量 / 图片地址
│       ├── components/GoodsCard.vue
│       └── pages/             # 15 个页面
│           ├── index/         # 首页瀑布流
│           ├── search/        # 搜索
│           ├── detail/        # 物品详情
│           ├── publish/       # 发布 / 编辑
│           ├── login/ register/
│           ├── chat-list/ chat/       # 消息列表 / 聊天室
│           ├── user/ profile-edit/
│           ├── my-posts/ my-favorites/ my-bought/ my-sold/
│           └── admin/         # 管理后台
│
├── electron/                  # ── Electron 桌面端 ──
│   ├── main.js                # 主进程（加载 H5 页面）
│   ├── preload.js
│   ├── package.json           # 含 electron-builder 打包配置
│   └── build/icon.png / icon.ico
│
└── tools/e2e/                  # ── 自动化测试 ──
    ├── check-electron.js       # E2E 主流程 26 项（Electron 驱动真实 UI）
    ├── check-pages.js          # 页面覆盖 13 项
    ├── check-register.js       # 注册流程 3 项
    └── shots/                  # 运行截图 17 张
```

## 五、环境要求

- Node.js **18+**（推荐 20/22 LTS，本文档在 Node 24 验证）
- npm（随 Node 安装）
- [HBuilderX](https://www.dcloud.io/hbuilderx.html)（仅打包安卓 APK 需要）
- Android 手机（真机调试 / 安装 APK，可选）

## 六、快速开始

### 1. 启动后端

```bash
cd server
npm install        # 首次安装依赖
npm start          # 启动，默认 http://127.0.0.1:3000
```

首次启动自动建表并写入演示数据：

| 账号 | 密码 | 角色 |
| --- | --- | --- |
| admin | admin123 | 管理员（可进入管理后台） |
| xiaolin / xiaoyu / chenqiang / wangxuejie / laowang / mumu | 123456 | 学生 |

> 内置占位图在首次安装/启动前由 `npm run gen-images`（或根目录 `npm run gen-images`）生成，后端启动时若缺失会自动补生成。

### 2. 启动 H5 网页端（开发模式）

```bash
cd frontend
npm install        # 首次安装依赖
npm run dev:h5     # 浏览器打开 http://localhost:5173
```

开发模式已配置代理：`/api`、`/uploads`、`/placeholders`、`/ws` 全部转发到后端 3000 端口，无需改代码。

### 3. 构建 H5 并一体化部署（推荐）

```bash
cd frontend
npm run build:h5      # 产物在 frontend/dist/build/h5
```

构建完成后（重新）启动后端，Express 会自动托管前端产物：

- 浏览器访问 **http://127.0.0.1:3000** 即为完整网页端
- 同一局域网内手机浏览器访问 **http://<电脑IP>:3000** 也可使用

## 七、Electron 打包 Windows 桌面客户端

桌面客户端直接加载后端托管的 H5 页面，**无需重复开发**。

```bash
# 1. 先构建 H5 并启动后端（见上）
cd frontend && npm run build:h5 && cd ..

# 2. 安装 Electron 依赖（首次，下载较大）
cd electron
npm install

# 3. 开发预览
npm start

# 4. 打包发布
npm run dist
```

打包产物位于 `electron/dist/`：

- `campus-swap-setup-1.0.0.exe` —— NSIS 安装包（可自定义安装目录、创建桌面快捷方式）
- `campus-swap-portable-1.0.0.exe` —— 绿色免安装版

**修改服务器地址**：编辑 `electron/main.js` 顶部 `SERVER_URL`，或设置环境变量 `CAMPUS_SERVER=http://服务器IP:3000`。

**更换图标**：替换 `electron/build/icon.png` 与 `icon.ico`（ico 需 256x256 及以上）。

## 八、Uni-App 打包安卓 APK

### 方式 A：HBuilderX 云打包（推荐，无需 Android Studio）

1. 安装 [HBuilderX](https://www.dcloud.io/hbuilderx.html) 并注册登录 DCloud 账号
2. **文件 → 导入 → 从本地目录导入**，选择本项目 `frontend` 目录
3. 修改 **`frontend/src/config.js`** 中 `#ifdef APP-PLUS` 段落的服务器地址：
   ```js
   BASE_URL = 'http://192.168.1.100:3000/api'   // 改成你电脑的局域网 IP
   ORIGIN   = 'http://192.168.1.100:3000'
   WS_URL   = 'ws://192.168.1.100:3000/ws'
   ```
   （后端监听 0.0.0.0，手机与电脑连同一 WiFi，防火墙放行 3000 端口）
4. 在 HBuilderX 中打开 `manifest.json` → 基础配置 → 点击「重新获取」得到 AppID
5. 运行调试：`运行 → 运行到手机或模拟器`
6. 打包：`发行 → 原生App-云打包 → Android`，选择「使用公共测试证书」（正式发布请自备证书），勾选 armeabi-v7a 与 arm64-v8a，点击打包
7. 打包完成后下载 APK 安装到手机

### 方式 B：命令行构建（可选）

```bash
cd frontend
npm run build:app    # 产出 dist/build/app 资源包（已验证可编译通过）
```

产物可导入 HBuilderX 运行调试，或继续走方式 A 的云打包流程生成 APK。

### 安卓 9+ 明文 HTTP 说明

默认后端为 HTTP。若真机提示无法访问网络，请在 HBuilderX 的 manifest.json 可视化界面：
**App 常用其它设置 → 勾选「允许 Webview 使用明文 HTTP 协议」**，或使用 HTTPS 部署后端。

## 九、常见问题

**Q：端口被占用？**
修改 `server/config.js` 中 `PORT`，并同步修改前端 `vite.config.js` 代理、`manifest.json` 代理与 `src/config.js`。

**Q：better-sqlite3 安装失败？**
服务端已内置自动降级：Node 22.5+ 环境会自动使用 `node:sqlite` 内置模块，功能不变。

**Q：H5 页面在宽屏电脑上太大？**
已内置 rpx→px 适配（`frontend/rpx-to-px.js`），桌面浏览器自动居中为手机版式，最大宽度 820px。

**Q：手机 APP 连不上后端？**
检查：① 手机与电脑同一 WiFi；② 电脑防火墙放行 3000 端口；③ `config.js` 中 IP 是否为电脑局域网 IP（`ipconfig` 查看）；④ manifest 已允许明文 HTTP。

**Q：想换学校名称 / 校园位置？**
- 学校名：`frontend/src/config.js` 的 `CAMPUS_NAME`
- 位置标签：`frontend/src/utils/constants.js` 的 `locations`

## 十、后端 API 概览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | /api/auth/register | 注册（自动登录） |
| POST | /api/auth/login | 登录 |
| GET | /api/auth/me | 当前用户 |
| PUT | /api/user/profile | 修改资料 |
| PUT | /api/user/password | 修改密码 |
| GET | /api/user/stats | 个人统计 |
| GET | /api/goods | 商品列表（keyword/category/sort/exchangeOnly/page） |
| GET | /api/goods/my | 我的发布 |
| GET | /api/goods/favorites | 我的收藏 |
| GET | /api/goods/:id | 详情（自动计数浏览） |
| POST | /api/goods | 发布 |
| PUT | /api/goods/:id | 编辑 |
| PUT | /api/goods/:id/status | 上架/下架/售出 |
| DELETE | /api/goods/:id | 删除 |
| POST | /api/goods/:id/favorite | 收藏/取消 |
| POST | /api/upload | 图片上传 |
| POST | /api/orders | 发起交易意向（我想要/我想置换） |
| GET | /api/orders/bought · sold | 我买到的 / 我卖出的 |
| PUT | /api/orders/:id/status | 接受/完成/取消 |
| GET | /api/chat/conversations | 会话列表 |
| GET | /api/chat/messages/:userId | 聊天记录 |
| POST | /api/chat/messages | 发送消息（HTTP 兜底） |
| GET | /api/chat/unread-total | 未读总数 |
| WS | /ws?token=xxx | 即时消息推送 |
| GET | /api/admin/stats · goods | 后台统计 / 列表 |
| PUT | /api/admin/goods/:id/status | 违规下架（需原因）/恢复 |

## 十一、自动化测试

项目内置 6 套自测脚本（共 86 项检查），均已在开发环境全量验证通过：

```bash
# ── 后端（在 server 目录，需先启动后端）──
node scripts/api-smoke-test.js    # API 全链路 31 项（登录/发布/收藏/订单/聊天/改密/上传鉴权/后台下架，含数据自清理）
node scripts/ws-send-test.js      # WebSocket 发送通道 6 项（回执/推送/落库/鉴权/防垃圾）

# ── 前端端到端（tools/e2e 目录，驱动本机 Electron 测试真实 UI，无需 Chromium）──
cd tools/e2e && npm install       # 首次安装依赖（electron 需先在 electron/ 目录装好）
npm test                          # 一键串行运行以下 4 套（共 49 项）
#   check-electron.js   主流程 26 项（首页/详情/登录/聊天 WS 双用户实时推送/发布/后台违规下架）
#   check-pages.js      页面覆盖 13 项（搜索/注册/消息列表/收藏/卖出/编辑资料）
#   check-register.js   注册流程 3 项（注册→自动登录→个人中心）
#   check-relogin.js    换号登录 7 项（WS 身份/退出登录/未读角标）
```

> 提示：e2e 测试会写入测试数据，测试脚本结尾会自动清理；如需彻底重置，删除 `server/data` 目录后重启后端即可。

## 十二、免责声明

本项目仅供学习交流使用，请勿用于发布违规违禁物品；平台交易请线下当面核验，谨防诈骗。
