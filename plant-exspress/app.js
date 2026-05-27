const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const path = require('path');
// 加载 .env（可配置第三方 API 密钥与端口）
try { require('dotenv').config({ path: path.join(__dirname, '.env'), override: true }); } catch (_) { }

const app = express();
app.use(cors());
// 解析 JSON 请求体，支持较大图片 base64
app.use(express.json({ limit: '15mb' }));
const PORT = process.env.PLANT_PORT || 3001;

// 创建数据库连接池
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  port: parseInt(process.env.DB_PORT || '3308', 10),
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_NAME || 'gms',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 导入并初始化植被路由
const plantsRouter = require('./plants');
app.use('/api', plantsRouter(pool));

// 导入并初始化新闻路由
const initNewsRouter = require('./config/newsCollector');
app.use('/api', initNewsRouter(pool)); // 传入连接池实例

// 植物识别（Plant.id 示例，web 端使用）
try {
  const initIdentifyRouter = require('./config/identify');
  app.use('/api', initIdentifyRouter(pool));
} catch (e) {
  console.warn('识别路由未加载：', e?.message || e);
}

// 百度植物识别代理（小程序使用）
try {
  const initBaiduIdentifyRouter = require('./config/baiduIdentify');
  app.use('/api', initBaiduIdentifyRouter(pool));
} catch (e) {
  console.warn('百度识别路由未加载：', e?.message || e);
}

// DeepSeek AI 问答/建议（服务端代调，避免前端暴露 api-key）
try {
  const initDeepseekChatRouter = require('./config/deepseekChat');
  app.use('/api', initDeepseekChatRouter(pool));
} catch (e) {
  console.warn('DeepSeek AI 路由未加载：', e?.message || e);
}

// 启动服务器
app.listen(PORT, () => {
  console.log(`✅ 后端启动成功，监听端口 ${PORT}`);
  console.log(`🌱 植被API: http://localhost:${PORT}/api/plants`);
  console.log(`📰 新闻API: http://localhost:${PORT}/api/news/latest`);
  console.log(`📷 识别API(Plant.id): http://localhost:${PORT}/api/identify`);
  console.log(`🌿 识别API(Baidu):    http://localhost:${PORT}/api/identify/baidu`);
  console.log(`🤖 AI(DeepSeek):      http://localhost:${PORT}/api/ai/deepseek/chat`);
});

// 处理未捕获的异常
process.on('uncaughtException', (err) => {
  console.error('未捕获的异常:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', promise, '原因:', reason);
});