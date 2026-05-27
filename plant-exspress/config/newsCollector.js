const express = require('express');
const axios = require('axios');
const router = express.Router();

let pool;
let crawlInterval;

function initNewsRouter(dbPool) {
  pool = dbPool;
  startCrawler();
  return router;
}

const APPCODE = process.env.NEWSCOLLECTOR_APPCODE || '';
const NOTICE_TYPE = '新闻';
const MOCK_API = process.env.NEWS_MOCK_API || 'http://localhost:4000/mock/news/get?channel=头条&num=10&start=0';

// 从 mock API 获取新闻
async function fetchArticlesFromChinaNetOrFallback() {
  try {
    const url = MOCK_API;
    console.log('请求地址:', url);

    const res = await axios.get(url, {
      timeout: 10000
    });

    const { status, result } = res.data;

    if (status === '0' && result?.list?.length) {
      const allNews = result.list;

      const selected = allNews.map(item => ({
        title: item.title,
        url: item.url || item.weburl || '',
        publish_time: item.time,
        content: item.content || ''
      })).filter(x => x.title && x.url);

      console.log(`共返回 ${allNews.length} 条，成功解析 ${selected.length} 条`);
      return selected;
    }

    console.warn('接口响应成功但未返回新闻');
  } catch (err) {
    console.error(`获取新闻失败:`, err.message);
    if (err.response) {
      console.error('错误响应状态码:', err.response.status);
      console.error('错误响应体:', JSON.stringify(err.response.data));
    }
  }
  return [];
}

// 保存新闻
async function saveArticles(articles) {
  if (!articles.length) return 0;

  if (!pool) {
    throw new Error('数据库连接池未初始化');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const stmt = `
      INSERT IGNORE INTO notice 
        (title, url, publish_time, type, created_at)
      VALUES 
        (?, ?, ?, ?, NOW())
    `;

    let insertedCount = 0;
    for (const { title, url, publish_time } of articles) {
      if (!url) continue;

      const [result] = await conn.query(stmt, [
        title,
        url,
        publish_time,
        NOTICE_TYPE
      ]);

      if (result.affectedRows === 1) {
        insertedCount++;
      }
    }

    await conn.commit();
    console.log(`尝试插入 ${articles.length} 条，实际插入 ${insertedCount} 条`);
    return insertedCount;
  } catch (err) {
    await conn.rollback();
    console.error('数据库保存失败:', err.message);
    throw err;
  } finally {
    conn.release();
  }
}

// 抓取任务
async function crawlTask() {
  try {
    const articles = await fetchArticlesFromChinaNetOrFallback();
    if (articles.length) {
      await saveArticles(articles);
      console.log(`抓取并保存了 ${articles.length} 条新闻`);
    } else {
      console.log('未获取到新闻');
    }
  } catch (err) {
    console.error('抓取任务出错:', err.message);
  }
}

function startCrawler() {
  // 每小时执行一次
  crawlInterval = setInterval(crawlTask, 60 * 60 * 1000);
  // 立即执行一次
  crawlTask();
}

// 提供新闻接口：返回最新8条
router.get('/news/latest', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, title, url, 
       DATE_FORMAT(publish_time, '%Y-%m-%d %H:%i:%s') as publish_time,
       DATE_FORMAT(created_at, '%m/%d') as display_date
       FROM notice WHERE type=? ORDER BY publish_time DESC LIMIT 8`,
      [NOTICE_TYPE]
    );
    res.json({ success: true, data: rows, count: rows.length });
  } catch (err) {
    console.error('数据库查询错误:', err);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      details: err.message
    });
  }
});

module.exports = initNewsRouter;