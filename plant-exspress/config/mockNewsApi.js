const express = require('express');
const app = express();
const PORT = 4000;

//模拟市面上的新闻api---自动抓取指定网页的新闻并存储到数据库中
//如果是本地运行，那么只需要运行一次就好了

// ✅ 你提供的新闻数据
const newsList = [
  {
    title: "植物晚上会“睡觉”吗？（把自然讲给你听）",
    time: "2025-06-09",
    src: "人民网",
    category: "science",
    content: "植物在夜间进行代谢调节，被认为是一种“睡眠”现象……",
    url: "https://www.peopleapp.com/column/30049272236-500006300902",
    weburl: "https://www.peopleapp.com/column/30049272236-500006300902"
  },
  {
    title: "《中国生物物种名录2025版》发布",
    time: "2025-05-23",
    src: "人民网财经",
    category: "report",
    content: "新版名录共收录生物物种13万余种……",
    url: "http://finance.people.com.cn/n1/2025/0523/c1004-40486333.html",
    weburl: "http://finance.people.com.cn/n1/2025/0523/c1004-40486333.html"
  },
  {
    title: "国家植物园开放一座保育温室！里面“国宝”不少",
    time: "2025-01-19",
    src: "北京日报",
    category: "ecology",
    content: "多种国家重点保护植物现身保育温室……",
    url: "https://xinwen.bjd.com.cn/content/s678c869ce4b068c68f0eb522.html?from=appMessage&timestamp=1737343135928",
    weburl: "https://xinwen.bjd.com.cn/content/s678c869ce4b068c68f0eb522.html"
  },
  {
    title: "履职一年间丨全国政协委员种康：为了沉甸甸的饲草",
    time: "2025-02-14",
    src: "人民政协网",
    category: "politics",
    content: "关注生态农业与饲草保障……",
    url: "https://www.rmzxw.com.cn/c/2025-02-14/3678377.shtml",
    weburl: "https://www.rmzxw.com.cn/c/2025-02-14/3678377.shtml"
  },
  {
    title: "Across China: Scientists unveil how temperate forest canopy structure influences autumn phenology",
    time: "2024-10-19",
    src: "新华网英文版",
    category: "science",
    content: "New findings on forest canopy and phenology…",
    url: "https://english.news.cn/20241019/47515d84f3ff4676b4121093fe86e55f/c.html",
    weburl: "https://english.news.cn/20241019/47515d84f3ff4676b4121093fe86e55f/c.html"
  },
  {
    title: "如何打造植物界的“诺亚方舟”？——对话中国科学院植物研究所所长汪小全",
    time: "2024-10-18",
    src: "光明网",
    category: "interview",
    content: "对植物多样性的保护与研究……",
    url: "https://share.gmw.cn/kepu/2024-10/18/content_37621885.html",
    weburl: "https://share.gmw.cn/kepu/2024-10/18/content_37621885.html"
  },
  {
    title: "科学家揭示温带森林冠层结构影响秋季物候的机制",
    time: "2024-10-17",
    src: "新华网",
    category: "research",
    content: "森林结构影响气候响应机制……",
    url: "https://h.xinhuaxmt.com/vh512/share/12238370?d=134da79&channel=weixin&time=1729165923898",
    weburl: "https://h.xinhuaxmt.com/vh512/share/12238370"
  },
  {
    title: "【对话科学家】种康院士：推动植物科技创新，践行“大食物观”",
    time: "2024-10-14",
    src: "光明网",
    category: "interview",
    content: "种康院士推动生态农业发展……",
    url: "https://share.gmw.cn/kepu/2024-10/14/content_37613454.htm",
    weburl: "https://share.gmw.cn/kepu/2024-10/14/content_37613454.htm"
  },
  {
    title: "Vive la Tech: Climate change is changing French wine",
    time: "2024-05-17",
    src: "CGTN",
    category: "climate",
    content: "气候变化对法国葡萄酒产业的影响……",
    url: "https://news.cgtn.com/news/2024-05-05/Vive-la-Tech-Climate-change-is-changing-French-wine-1tmd66BFo6A/index.html",
    weburl: "https://news.cgtn.com/news/2024-05-05/Vive-la-Tech-Climate-change-is-changing-French-wine"
  },
  {
    title: "【代表委员谈新质生产力】种康委员：将盐碱地变成饲草“绿洲”",
    time: "2024-03-11",
    src: "光明网",
    category: "agriculture",
    content: "生态修复中的植物利用……",
    url: "https://tech.gmw.cn/2024-03/10/content_37194754.htm",
    weburl: "https://tech.gmw.cn/2024-03/10/content_37194754.htm"
  }
];

// 模拟接口：/mock/news/get
app.get('/mock/news/get', (req, res) => {
  const { channel = '头条', num = 10, start = 0 } = req.query;
  const n = parseInt(num);
  const s = parseInt(start);

  const sliced = newsList
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(s, s + n);

  res.json({
    status: '0',
    msg: 'ok',
    result: {
      channel,
      num: sliced.length.toString(),
      list: sliced
    }
  });
});

// 启动服务
app.listen(PORT, () => {
  console.log(`✅ 模拟新闻 API 启动成功：http://localhost:${PORT}/mock/news/get`);
});