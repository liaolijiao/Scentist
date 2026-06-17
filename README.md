# Scentist · 香学家

奈奈臻选沙龙 — 一套完整的**沙龙级香氛电商**解决方案：**uni-app 移动端** + **Node 服务端** + **Studio 运营控制台**。

与通用电商 demo 不同，Scentist 围绕「香氛卡余额支付、试香档案、礼遇券、购后香评、顾问问答」等沙龙场景做了端到端闭环。App 与 Studio 共用同一套 SQLite 数据，视觉语言统一（玻璃拟态 · 玫瑰粉 · 香槟金 · `#7f5c57`）。

---

## 目录

- [环境要求](#环境要求)
- [仓库结构](#仓库结构)
- [哪些文件会本地生成](#哪些文件会本地生成)
- [新电脑完整部署教程](#新电脑完整部署教程)
- [第一次使用 walkthrough](#第一次使用-walkthrough)
- [项目亮点](#项目亮点)
- [App 页面地图](#app-页面地图)
- [核心业务流程](#核心业务流程)
- [API 约定](#api-约定)
- [数据模型](#数据模型sqlite)
- [环境变量](#环境变量)
- [前端 Store 说明](#前端-store-说明)
- [重置为全新系统](#重置为全新系统)
- [常见问题](#常见问题)
- [视觉规范](#视觉规范)

---

## 环境要求

| 工具 | 版本建议 | 用途 |
|------|----------|------|
| **Node.js** | 22.5.0+ | 运行 `scentist-server` (需要原生 `node:sqlite` 支持) |
| **pnpm** | 8+ | 安装服务端依赖（`npm i -g pnpm`） |
| **HBuilderX** | 最新稳定版 | 编译运行 `scentist-uniapp` |
| **Chrome** | 任意新版 | H5 调试浏览器 |

> **重要：** 只有 `scentist-server` 需要 `pnpm install`。  
> `scentist-uniapp` 是 **HBuilderX 工程**（无 `package.json`），**不要**在 uni-app 目录里执行 `npm install` / `pnpm install`。

---

## 仓库结构

```
Scentist/
├── README.md
├── .gitignore                       # 根目录忽略规则
│
├── scentist-uniapp/                 # 移动端 · Vue 3 + uni-app（HBuilderX 工程）
│   ├── .gitignore                   # 忽略 unpackage/、node_modules/
│   ├── pages/                       # 17 个业务页面
│   ├── components/                  # PhoneShell、FragranceImage、FavoriteHeart …
│   ├── stores/                      # auth / cart / profile / favorites / checkoutSession / config
│   ├── utils/                       # request、nav、avatar 压缩上传
│   ├── App.vue                      # 全局样式、.scent-btn
│   ├── pages.json                   # 页面路由注册
│   └── manifest.json                # uni-app 应用配置
│
└── scentist-server/                 # API + Studio 控制台
    ├── .gitignore                   # 忽略 node_modules/、*.sqlite、上传头像
    ├── package.json
    ├── pnpm-lock.yaml
    ├── data/
    │   └── .gitkeep                 # ★ 占位目录，数据库首次启动时自动生成
    ├── uploads/
    │   └── avatars/
    │       └── .gitkeep             # ★ 占位目录，头像上传时自动写入
    ├── console/
    │   └── index.html               # Studio 运营控制台（Vue 3 CDN 单页）
    └── src/
        ├── main.js                  # 入口：migrate → seed → listen
        ├── bootstrap/createApp.js   # Express 装配
        ├── config/                  # 端口、JWT、品牌文案
        ├── infra/                   # sqlite、jwt、uploads
        ├── middleware/guards.js     # 会员 / Studio 鉴权
        ├── database/
        │   ├── migrate.js           # 建表 & 增量迁移
        │   └── seed.js              # 初始香氛、礼遇、Studio 账号
        └── modules/
            ├── mall/                # ★ App 主接口（/v1/auth、/cart、/orders …）
            ├── review/              # 购后香评
            ├── member/              # 注册登录、顾问回复
            ├── fragrance/           # 香调 & 香氛目录
            ├── boutique/            # 原生 /boutique 域
            ├── showcase/            # 首页策展
            ├── experience/          # 试香订阅 & 顾问文案
            └── studio/              # Studio 管理 API
```

---

## 哪些文件会本地生成

克隆仓库后，以下内容由**运行时自动生成**，**不应**手动提交到 Git：

| 路径 | 何时生成 | 说明 |
|------|----------|------|
| `scentist-server/data/scentist.sqlite` | 首次 `pnpm start` | SQLite 数据库（会员、订单、香氛等全部数据） |
| `scentist-server/node_modules/` | 首次 `pnpm install` | 服务端 npm 依赖 |
| `scentist-server/uploads/avatars/*` | 用户上传头像后 | 头像图片文件 |
| `scentist-uniapp/unpackage/` | HBuilderX 编译后 | 编译缓存，可随时删除 |

以下目录**不应存在**，若出现说明是历史残留，可直接删除：

| 路径 | 说明 |
|------|------|
| `scentist-uniapp/node_modules/` | uni-app 不需要，误跑 npm  install 才会出现 |
| `scentist-uniapp/data/` | 无用空目录，App 不存 SQLite |

---

## 新电脑完整部署教程

### 第一步：确认目录结构

确认目录结构：应同时存在 `scentist-uniapp/` 和 `scentist-server/`。

---

### 第二步：启动后端

> **⚠️ 注意：** 本项目服务端默认运行在 **100 端口**。在 macOS 和 Linux 上，1024 以下的端口属于特权端口，运行需要管理员权限：
> ```bash
> cd scentist-server
> pnpm install
> sudo pnpm start  # 使用 sudo 启动 100 端口
> ```
> 如果您不想使用 sudo，可以在启动前通过环境变量指定其他非特权端口（例如 `PORT=3000 pnpm start`）。

**成功标志** — 终端输出：

```
[db] ready (node:sqlite) at /你的路径/scentist-server/data/scentist.sqlite
  Scentist (香学家) Server — by 奈奈
  API (Local):    http://localhost:100/v1
  Studio (Local): http://localhost:100/console
  API (Network):  http://192.168.1.100:100/v1
  Studio (Net):   http://192.168.1.100:100/console
```

此时会自动完成：

1. 创建 `data/scentist.sqlite`
2. 执行 `migrate.js` 建表
3. 执行 `seed.js` 写入初始数据（12 款香氛、6 个香调、礼遇券、Studio 管理员）

**验证后端是否正常：**

浏览器打开 http://localhost:3000/v1/home ，应看到 JSON 数据（`success: true`）。

---

### 第三步：打开 Studio 控制台

| 项目 | 值 |
|------|-----|
| 地址 | http://localhost:100/console |
| 账号 | `admin` |
| 密码 | `admin123` |

Studio 功能模块：**总览 · 香氛 · 香调 · 订单 · 售后 · 档案 · 礼遇 · 策展 · 订阅 · 顾问**

---

### 第四步：配置 App API 地址

打开 `scentist-uniapp/utils/request.js`，确认基址与后端一致（默认为 100 端口）：

```javascript
const BASE_URL = 'http://localhost:100/v1';
```

| 场景 | 修改方式 |
|------|----------|
| 本机 H5 调试 | 保持 `http://localhost:100/v1` |
| 局域网真机调试 | 改为 `http://<电脑局域网IP>:100/v1` |
| 部署到服务器 | 改为 `https://你的域名/v1` |

---

### 第五步：HBuilderX 运行 App

1. 下载安装 [HBuilderX](https://www.dcloud.io/hbuilderx.html)
2. 菜单 **文件 → 打开目录**，选择 `scentist-uniapp/`（**不是**仓库根目录 `Scentist/`）
3. 确认根目录下有这三个文件：`manifest.json`、`pages.json`、`main.js`
4. 菜单 **运行 → 运行到浏览器 → Chrome或其他的浏览器或虚拟机都可以**

**不要**在 `scentist-uniapp` 里执行 `pnpm install`，HBuilderX 会自动处理编译。

---

### 第六步：注册并测试

1. App 打开后会进入登录页 → 点击注册，创建测试账号
2. 进入 **我的 → 香氛卡**（或 Studio **档案 → 充值**）给账号充值
3. 浏览商品 → 加入香袋 → 确认购买 → 选地址 → 提交订单
4. 回到 Studio **订单** 页，将订单状态改为「待收货」
5. App **我的 → 订单 → 确认收货 → 写香评**

---

## 第一次使用 walkthrough

### 会员购物流程

```
注册登录
  → 浏览首页 / 发现 / 搜索
  → 商品详情：加入香袋 或 立即购买
  → 确认购买页：选地址（可快捷添加）→ 校验香氛卡余额 → 提交订单
  → 我的 → 订单：查看状态
  → Studio 发货后 → App 确认收货
  → 发布香评
```

### 香氛卡（余额支付）

- 所有订单通过 **会员香氛卡** 扣款，不支持第三方支付
- 余额不足时无法支付，App 会弹窗引导充值
- **我的 → 香氛卡** 可自助充值（预设档位 + 自定义金额）
- Studio **档案 → 充值** 也可为会员充值

### 订单操作（App 端）

| 订单状态 | 可用操作 |
|----------|----------|
| 待付款 | 去支付、取消订单 |
| 待发货 | 取消订单（退款到香氛卡）、提醒发货 |
| 待收货 | 确认收货、申请售后 |
| 已完成 | 写香评 / 再次购买、申请售后 |

### Studio 运营流程

```
登录 Studio
  → 总览：查看 GMV、会员数、待处理售后
  → 香氛 / 香调：维护商品 catalog
  → 订单：待发货 → 改为待收货（模拟发货）
  → 售后：处理会员提交的售后工单
  → 档案：查看会员、充值、记试香、冻结账号
  → 礼遇：配置优惠券
  → 策展：编辑首页 Banner
```

---

## 项目亮点

| 能力 | 说明 |
|------|------|
| 香氛卡支付 | 会员余额（`wallet_cents`）扣款；余额不足拒绝支付；取消已付款订单自动退款 |
| 香袋（购物车） | 支付成功才清空；支付失败自动回滚待付款订单并保留香袋商品 |
| 统一结算台 | 香袋结算与「立即购买」共用确认页：选地址、快捷添加地址、余额校验 |
| 购后香评 | 确认收货后可发布香评，一单一评，商品详情页展示 |
| 礼遇体系 | 可领礼遇 / 已拥有礼遇，Studio 可配置券面 |
| 会员档案 | 头像上传（multer）、资料编辑、香氛卡充值、试香次数 |
| Studio 控制台 | 香氛 / 香调 / 订单履约 / 会员 / 礼遇 / 售后 / 首页策展 / 订阅 & 顾问文案 |
| 数据隔离 | 多用户 JWT 鉴权，购物车、订单、地址、收藏按会员隔离 |

---

## 技术栈

| 层级 | 技术 |
|------|------|
| App | uni-app · Vue 3 Composition API · Sass · HBuilderX 工程 |
| Server | Node.js (22.5.0+) · Express · 原生 node:sqlite · JWT · bcryptjs · multer |
| Studio | Vue 3 CDN · 玻璃拟态 UI（对齐 App `PhoneShell` 视觉） |
| 包管理 | pnpm（**仅** server 端） |

---

## App 页面地图

| 页面 | 路径 | 功能 |
|------|------|------|
| 登录 / 注册 | `pages/login/login` | JWT 会话、账号冻结提示 |
| 首页 | `pages/index/index` | 策展 Banner、编辑精选、限时臻享 |
| 发现 | `pages/discover/discover` | 按香调分类浏览 |
| 搜索 | `pages/search/search` | 关键词搜索香氛 |
| 商品详情 | `pages/product/product` | 详情、香评、收藏、加入香袋、立即购买 |
| 香袋 | `pages/cart/cart` | 购物车、数量调整、去结算 |
| 确认购买 | `pages/checkout/checkout` | 地址选择 / 快捷添加、余额展示、提交订单 |
| 我的 | `pages/profile/profile` | 香氛卡 / 试香 / 礼遇 / 订单统计、菜单入口 |
| 编辑资料 | `pages/profile/edit` | 昵称、手机、头像上传 |
| 香氛卡充值 | `pages/recharge/recharge` | 预设档位 + 自定义金额 |
| 礼遇 | `pages/perks/perks` | 可领礼遇 / 已拥有（`?tab=available` / `?tab=owned`） |
| 我的订单 | `pages/orders/orders` | 全流程订单、取消、售后、支付、收货、写香评 |
| 发布香评 | `pages/review/review` | 购后评价 |
| 地址管理 | `pages/addresses/addresses` | CRUD、设默认 |
| 我的收藏 | `pages/favorites/favorites` | 心愿单 |
| 试香订阅 | `pages/subscription/subscription` | 订阅方案展示 |
| 专属顾问 | `pages/advisor/advisor` | 顾问问答 |

底部 Tab（`PhoneShell` 自定义）：**首页 · 发现 · 香袋 · 我的**

---

## 核心业务流程

### 订单状态机

```
待付款 ──支付成功──▶ 待发货 ──Studio发货──▶ 待收货 ──确认收货──▶ 已完成
   │                    │
   └──── 取消 ────▶ 已取消 ◀──── 取消（退款到香氛卡）────┘
```

### 支付 & 香袋

1. **下单**（`POST /orders/checkout`）仅创建「待付款」订单，**不**从香袋删商品。
2. **支付**（`POST /orders/:id/pay`）校验香氛卡余额 → 扣款 → 订单变「待发货」→ **此时才**从香袋移除对应 SKU。
3. **余额不足**返回 HTTP `402`，错误码 `INSUFFICIENT_BALANCE`，App 弹窗引导充值。
4. **支付失败回滚**：批量结算时若中途失败，未支付订单自动取消，香袋商品保留。

### 取消 & 退款

| 状态 | 取消后 |
|------|--------|
| 待付款 | 订单关闭，商品回到香袋 |
| 待发货 | 订单关闭，**款项退回香氛卡**，商品回到香袋 |

### 售后

- **待收货、已完成** 可申请售后（App 填写原因，Studio 处理）。
- **待付款、待发货** 不可申请售后。
- 同一订单同时只能有一条「处理中」的售后单。

### 香评

- 订单「已完成」且未评价 → 可发布香评（一单一评）。
- 商品详情页展示香评列表与好评率。

---

## API 约定

项目提供 **两套响应格式**：

| 域 | 前缀 | 响应格式 | 使用者 |
|----|------|----------|--------|
| App 商城层 | `/v1/auth`、`/v1/cart`、`/v1/orders` … | `{ success, data, message? }` | uni-app |
| 原生 / Studio 域 | `/v1/member`、`/v1/boutique`、`/v1/studio` … | `{ ok, data }` / `{ ok, error }` | Studio、扩展集成 |

App 受保护接口需请求头：

```
Authorization: Bearer <token>
```

### App 接口一览

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/v1/auth/login` | 登录 |
| POST | `/v1/auth/register` | 注册 |
| GET | `/v1/config` | 品牌公开配置 |
| GET | `/v1/home` | 首页聚合（策展 + 精选 + 限时） |
| GET | `/v1/categories` | 香调分类 |
| GET | `/v1/products` | 商品列表（`q` / `category_id` / `is_flash`） |
| GET | `/v1/products/:id` | 商品详情（含香评） |
| GET | `/v1/subscription` | 试香订阅方案 |
| GET | `/v1/advisor/plan` | 顾问方案 |
| POST | `/v1/chat/reply` | 顾问问答 |
| GET/PUT | `/v1/profile` | 个人资料 |
| POST | `/v1/profile/avatar` | 头像上传（multipart，最大 3MB） |
| POST | `/v1/profile/recharge` | 香氛卡充值 |
| GET/POST | `/v1/cart/*` | 香袋 CRUD |
| GET/POST/PUT/DELETE | `/v1/addresses/*` | 收货地址 |
| GET/POST | `/v1/coupons/*` | 礼遇券列表 / 领取 |
| GET/POST | `/v1/orders/*` | 下单 / 支付 / 取消 / 收货 |
| GET/POST | `/v1/favorites/*` | 收藏切换 |
| GET/POST | `/v1/after-sales` | 售后列表 / 申请 |
| GET | `/v1/reviews/status` | 是否可评（`order_id` / `product_id`） |
| POST | `/v1/reviews` | 发布香评 |

静态资源：`GET /v1/uploads/avatars/<filename>`

### Studio 接口一览

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/v1/studio/sign-in` | 管理员登录 |
| GET | `/v1/studio/overview` | 数据总览 |
| GET/POST/DELETE | `/v1/studio/fragrances` | 香氛 CRUD |
| GET/POST/DELETE | `/v1/studio/notes` | 香调 CRUD |
| GET/PATCH | `/v1/studio/orders/:id` | 订单履约（发货等） |
| GET | `/v1/studio/members` | 会员列表（含头像） |
| POST | `/v1/studio/members/:id/recharge` | 会员充值 |
| POST | `/v1/studio/members/:id/trial` | 记试香 |
| PATCH | `/v1/studio/members/:id/status` | 冻结 / 解冻 |
| GET/POST/DELETE | `/v1/studio/perks` | 礼遇券管理 |
| GET/PATCH | `/v1/studio/after-sales/:id` | 售后处理 |
| GET/PUT | `/v1/studio/showcase` | 首页策展 |
| GET/PUT | `/v1/studio/subscription` | 订阅文案 |
| GET/PUT | `/v1/studio/advisor` | 顾问文案 |

---

## 数据模型（SQLite）

| 表 | 用途 |
|----|------|
| `fragrances` | 香氛 SKU（价格、香调、图片、标签） |
| `scent_notes` | 香调分类 |
| `members` | 会员（余额 `wallet_cents`、试香次数、头像、冻结状态） |
| `scent_pouch` | 香袋（购物车） |
| `shipping_places` | 收货地址 |
| `scent_orders` | 订单（`phase`：待付款 / 待发货 / 待收货 / 已完成 / 已取消） |
| `scent_perks` + `member_perks` | 礼遇券 & 领取记录 |
| `member_wishes` | 收藏 |
| `care_tickets` | 售后工单 |
| `fragrance_voices` | 购后香评 |
| `showcase_slides` | 首页策展 Banner |
| `studio_kv` | Studio 键值配置 |
| `studio_operators` | Studio 管理员 |

**数据库文件路径（固定）：**

```
scentist-server/data/scentist.sqlite
```

配置定义见 `scentist-server/src/config/index.js`。

---

## 环境变量

| 变量 | 默认 | 说明 |
|------|------|------|
| `PORT` | `3000` | 服务端口 |
| `JWT_SECRET` | 内置开发密钥 | **生产环境务必修改** |
| `RESET_DB` | 未设置 | 设为 `1` 时启动前清空并重建数据库 |

```bash
# 重置数据库（开发用，会删除所有会员/订单数据）
cd scentist-server
pnpm run reset-db

# 等价于
RESET_DB=1 pnpm start
```

---

## 前端 Store 说明

| Store | 文件 | 职责 |
|-------|------|------|
| `authStore` | `stores/auth.js` | Token、用户信息、登录 / 登出 |
| `cartStore` | `stores/cart.js` | 香袋列表、增删改 |
| `profileStore` | `stores/profile.js` | 地址、订单、礼遇、售后；下单 / 支付 / 充值 |
| `checkoutSession` | `stores/checkoutSession.js` | 结算模式（香袋 / 立即购买） |
| `favorites` | `stores/favorites.js` | 收藏 ID 集合 |
| `configStore` | `stores/config.js` | 品牌配置、顾问问答 |

App 本地持久化（`uni.setStorageSync`）：

| Key | 内容 |
|-----|------|
| `user_token` | JWT Token |
| `user_info` | 用户基本信息（昵称、余额等） |

---

## 重置为全新系统

如需完全清空，回到「刚部署」状态：

```bash
# 1. 停止后端（Ctrl+C）

# 2. 删除运行时文件
rm -f scentist-server/data/scentist.sqlite
rm -rf scentist-server/uploads/avatars/*
rm -rf scentist-uniapp/unpackage

# 3. 若误生成了 uni-app node_modules，一并删除
rm -rf scentist-uniapp/node_modules

# 4. 重新启动（会自动建库 + 种子数据）
cd scentist-server
pnpm install        # 若 node_modules 也被删了
pnpm start
```

重启后：

- Studio 管理员恢复为 `admin` / `admin123`
- 香氛、香调、礼遇恢复为 seed 初始数据
- **所有 App 注册用户、订单、头像均消失**，需在 App 重新注册

**迁移旧数据到新电脑：** 只需复制 `scentist-server/data/scentist.sqlite` 和 `scentist-server/uploads/avatars/` 到新机器对应路径，然后 `pnpm start` 即可。

---

## 常见问题

### 部署 & 网络

**Q：App 提示「网络连接超时」？**

1. 确认 `scentist-server` 已启动且无报错
2. 浏览器访问 http://localhost:3000/v1/home 验证 API 可达
3. 检查 `scentist-uniapp/utils/request.js` 中 `BASE_URL` 端口是否正确
4. 真机调试时不能用 `localhost`，须改为电脑的局域网 IP

**Q：新电脑上 SQLite 在哪里？**

首次 `pnpm start` 后自动生成：`scentist-server/data/scentist.sqlite`。仓库里只有 `data/.gitkeep` 占位文件。

**Q：为什么 uni-app 里也有 node_modules / data？**

不应该有。这是历史残留或误操作，直接删除即可。App 不依赖本地 npm 包，也不存 SQLite。

---

### 支付 & 订单

**Q：余额不够为什么之前还能支付成功？**

请确认后端为最新版。旧版 `payOrder` 逻辑有误；新版余额不足返回 `402`，App 会拦截并引导充值。

**Q：支付失败但香袋商品消失了？**

新版逻辑：只有支付成功才从香袋删除。若仍遇到，到 **我的 → 订单 → 待付款** 取消对应订单，商品会自动回到香袋。

**Q：取消待发货订单，钱没回来？**

待发货取消会自动退回香氛卡（`wallet_cents`）。取消后重新进入「我的」页刷新余额。若仍不对，确认后端已重启到最新版。

---

### 头像 & 上传

**Q：H5 头像上传失败 / 413 错误？**

头像走 `POST /v1/profile/avatar`（multipart 文件上传），不走 base64。H5 端会自动 Canvas 压缩；单文件上限 3MB。

**Q：H5 保存资料后返回按钮失效？**

已使用 `redirectTo` / `reLaunch` 替代裸 `navigateBack`，确保 H5 路由栈正确。

---

### 数据库 & 开发

**Q：修改了数据库 schema 怎么生效？**

重启 `pnpm start`，`migrate.js` 会自动执行增量迁移。

**Q：如何清空所有测试数据？**

见上方 [重置为全新系统](#重置为全新系统)。

**Q：后端改了代码 App 没变化？**

后端改动需重启 `pnpm start`。App 端 HBuilderX 重新「运行到浏览器」即可，无需 install。

---

## 视觉规范

App 与 Studio 共用设计语言：

- 背景光晕 orb（玫瑰粉 / 香槟金）
- 玻璃拟态卡片 + 大圆角（24–36px）
- 主色 `#7f5c57`，衬线标题 **Noto Serif SC**
- 按钮统一样式 `.scent-btn`

---

**Scentist (香学家)** — 奈奈 · 沙龙级香氛体验。
