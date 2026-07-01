<div align="center">

# 🌿 植多多（ZhiDuoDuo）

**植物百科识别与科普平台**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Vue.js](https://img.shields.io/badge/Vue.js-3-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![WeChat Mini Program](https://img.shields.io/badge/微信小程序-支持-07C160?logo=wechat&logoColor=white)](https://developers.weixin.qq.com/miniprogram/dev/)

一个集植物信息查询、AI 图片识别、新闻资讯于一体的全栈平台，包含 Web 前端、后端 API 服务和微信小程序三个子项目。

</div>

---

## ✨ 功能特性

| 功能              | 说明                                         |
| ----------------- | -------------------------------------------- |
| 🔍 **植物搜索**    | 支持按名称、分类等关键字搜索植物信息         |
| 📷 **AI 植物识别** | 支持 Plant.id 和百度植物识别两种 API         |
| 📰 **新闻资讯**    | 自动采集并展示植物相关新闻                   |
| 🤖 **AI 问答**     | 集成 DeepSeek AI，提供植物知识问答与养护建议 |
| 📊 **数据统计**    | 可视化展示植物分布热力图、分类统计等         |
| 📱 **微信小程序**  | 移动端扫码识别，随拍随查                     |
| 🗺️ **地图展示**    | 基于 Leaflet 的植物地理分布展示              |
| 🌐 **PWA 支持**    | Web 端支持离线访问与安装到桌面               |

---

## 📁 项目结构

```
ZhiDuoDuo/
├── plant-exspress/          # 🔧 后端 API 服务（Express + MySQL）
│   ├── app.js               #    入口文件，Express 应用与数据库连接池
│   ├── plants.js            #    植物相关 API 路由
│   ├── ecosystem.config.cjs #    PM2 部署配置
│   └── config/
│       ├── identify.js      #    Plant.id 植物识别
│       ├── baiduIdentify.js #    百度植物识别（小程序使用）
│       ├── deepseekChat.js  #    DeepSeek AI 问答
│       ├── newsCollector.js #    新闻采集与 API
│       └── mockNewsApi.js   #    本地 Mock 新闻服务
│
├── plant-vue/               # 🎨 Web 前端（Vue 3 + Vite）
│   ├── src/
│   │   ├── views/           #    页面视图
│   │   ├── components/      #    公共组件（热力图、最近浏览等）
│   │   ├── router/          #    路由配置
│   │   └── assets/          #    静态资源
│   ├── public/
│   │   └── models/          #    3D 模型资源
│   └── vite.config.js       #    Vite 配置与 API 代理
│
├── plant-miniprogram/       # 📱 微信小程序
│   ├── pages/
│   │   ├── index/           #    首页（搜索入口）
│   │   ├── search/          #    搜索结果页
│   │   ├── detail/          #    植物详情页
│   │   └── scan/            #    扫码识别页（相机）
│   └── utils/request.js     #    网络请求封装
│
├── database-init.sql        # 数据库初始化脚本
├── deploy.sh                # 一键部署脚本
├── package.json             # 根工作区配置（npm Workspaces）
└── DEPLOY.md                # 详细部署指南
```

---

## 🛠️ 技术栈

<table>
<tr>
<td valign="top" width="50%">

**前端**
- Vue 3 + Composition API
- Vite (Rolldown) 构建
- Vue Router 路由管理
- Axios HTTP 请求
- Leaflet 地图与热力图
- Chart.js 数据可视化
- Three.js 3D 渲染
- Swiper 轮播组件
- PWA 离线支持

</td>
<td valign="top" width="50%">

**后端**
- Node.js 18+ / Express 5
- MySQL2 (Promise) 数据库
- PM2 进程管理与部署
- dotenv 环境变量管理
- CORS 跨域支持
- 第三方 API 集成：
  - Plant.id 植物识别
  - 百度植物识别
  - DeepSeek AI 问答

</td>
</tr>
</table>

---

## ⚡ 快速开始

### 前置条件

| 依赖               | 版本要求           | 说明                                     |
| ------------------ | ------------------ | ---------------------------------------- |
| **Node.js**        | 18+（推荐 20 LTS） | [下载](https://nodejs.org/)              |
| **MySQL**          | 8.0+               | [下载](https://dev.mysql.com/downloads/) |
| **npm**            | 随 Node.js 安装    | 包管理器                                 |
| **微信开发者工具** | 最新稳定版         | 小程序开发需要（可选）                   |

### 1. 克隆项目

```bash
git clone https://github.com/your-username/ZhiDuoDuo.git
cd ZhiDuoDuo
```

### 2. 安装依赖

项目使用 npm Workspaces，一条命令安装所有子项目依赖：

```bash
npm install
```

### 3. 初始化数据库

```bash
# 登录 MySQL 并创建数据库
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS gms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 导入数据表结构
mysql -u root -p gms < database-init.sql
```

### 4. 配置环境变量

在 `plant-exspress/` 目录下创建 `.env` 文件：

```env
# ========== 服务端口 ==========
PLANT_PORT=3001

# ========== 数据库配置 ==========
DB_HOST=localhost
DB_PORT=3308
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=gms

# ========== 第三方 API 密钥 ==========
# DeepSeek AI（问答功能）
DEEPSEEK_API_KEY=your_deepseek_api_key

# 百度植物识别（小程序扫码识别）
BAIDU_API_KEY=your_baidu_api_key
BAIDU_SECRET_KEY=your_baidu_secret_key

# Plant.id 植物识别（Web 端识别）
PLANT_ID_API_KEY=your_plant_id_api_key
```

### 5. 启动开发服务

```bash
# 一键启动前后端（推荐）
npm run dev
```

该命令会：
1. 启动后端 Express 服务（端口 `3001`）
2. 等待后端就绪后，自动启动前端 Vite 开发服务器（端口 `5173`）
3. 自动打开浏览器访问前端页面

---

## 📋 常用命令

```bash
# ========== 工作区级别（根目录） ==========
npm run dev      # 并发启动前后端开发服务
npm run start    # 仅启动后端服务
npm run build    # 构建前端生产版本

# ========== 后端（plant-exspress/） ==========
npm run start -w plant-exspress       # 启动后端
npm run dev -w plant-exspress         # 启动后端（含 Mock 新闻 + nodemon 热重启）
npm run mock-api -w plant-exspress    # 仅启动 Mock 新闻服务（端口 4000）

# ========== 前端（plant-vue/） ==========
npm run dev -w plant-vue              # 启动前端开发服务器
npm run build -w plant-vue            # 构建前端生产版本
npm run preview -w plant-vue          # 预览构建结果
```

---

## 🌐 服务端口

| 服务                | 端口   | 说明                             |
| ------------------- | ------ | -------------------------------- |
| **后端 API**        | `3001` | 可通过 `PLANT_PORT` 环境变量修改 |
| **前端 Dev Server** | `5173` | Vite 开发服务器                  |
| **MySQL 数据库**    | `3308` | 可通过 `DB_PORT` 环境变量修改    |
| **Mock 新闻服务**   | `4000` | 可选，本地新闻数据源             |

### API 接口一览

| 接口                    | 方法 | 说明                   |
| ----------------------- | ---- | ---------------------- |
| `/api/plants`           | GET  | 获取植物列表           |
| `/api/plants/search`    | GET  | 搜索植物               |
| `/api/plants/:id`       | GET  | 获取植物详情           |
| `/api/news/latest`      | GET  | 获取最新新闻           |
| `/api/identify`         | POST | Plant.id 植物识别      |
| `/api/identify/baidu`   | POST | 百度植物识别（小程序） |
| `/api/ai/deepseek/chat` | POST | DeepSeek AI 问答       |

---

## 🚀 部署

### 使用 PM2 部署（推荐）

```bash
# 全局安装 PM2
npm install -g pm2

# 构建前端
npm run build

# 使用 ecosystem 配置启动后端
cd plant-exspress
pm2 start ecosystem.config.cjs --env production

# 保存进程列表并设置开机自启
pm2 save
pm2 startup
```

### 使用部署脚本

```bash
chmod +x deploy.sh
sudo ./deploy.sh
```

> 📖 详细的部署指南（Nginx 配置、SSL、数据库优化等）请参考 [DEPLOY.md](./DEPLOY.md)

---

## 📱 微信小程序

小程序端支持扫码识别和搜索植物功能。

### 配置步骤

1. 在 `plant-exspress/.env` 中配置百度识别 API 密钥
2. 启动后端服务
3. 使用微信开发者工具导入 `plant-miniprogram/` 目录
4. 开发阶段勾选「不校验安全域名」

> 📖 详见 [plant-miniprogram/README.md](./plant-miniprogram/README.md)

---

## ❓ 常见问题

<details>
<summary><b>后端启动失败：数据库连接被拒绝</b></summary>

检查 MySQL 服务是否启动，以及 `.env` 中的数据库连接信息是否正确：
```bash
# 检查 MySQL 状态
sudo systemctl status mysql

# 测试连接
mysql -u root -p -h localhost -P 3308
```
</details>

<details>
<summary><b>前端无法请求到后端 API</b></summary>

1. 确认后端服务已启动（`http://localhost:3001`）
2. 检查 `plant-vue/vite.config.js` 中的代理配置是否指向正确的后端地址
</details>

<details>
<summary><b>小程序无法访问后端</b></summary>

1. 检查 `plant-miniprogram/utils/request.js` 中的 `BASE_URL` 是否正确
2. 开发阶段需在微信开发者工具中勾选「不校验安全域名」
3. 线上版本必须配置 HTTPS 域名
</details>

---

## 📄 许可证

本项目采用 [ISC License](./plant-exspress/package.json) 开源协议。

---

<div align="center">

**🌿 植多多 — 探索植物世界，守护绿色家园 🌍**

</div>
