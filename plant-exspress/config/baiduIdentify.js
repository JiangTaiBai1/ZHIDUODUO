const express = require('express');
const axios = require('axios');

const router = express.Router();

let tokenCache = { access_token: '', expire_at: 0 };

async function getAccessToken() {
  const now = Date.now();
  if (tokenCache.access_token && now < tokenCache.expire_at - 60 * 1000) {
    return tokenCache.access_token;
  }
  const ak = process.env.BAIDU_API_KEY;
  const sk = process.env.BAIDU_API_SECRET;
  if (!ak || !sk) {
    const msg = '缺少 BAIDU_API_KEY/BAIDU_API_SECRET 环境变量';
    throw new Error(msg);
  }
  const url = `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${encodeURIComponent(ak)}&client_secret=${encodeURIComponent(sk)}`;
  const res = await axios.get(url, { timeout: 15000 });
  if (!res.data || !res.data.access_token) throw new Error('获取百度 access_token 失败');
  tokenCache = {
    access_token: res.data.access_token,
    expire_at: Date.now() + ((res.data.expires_in || 2592000) * 1000)
  };
  return tokenCache.access_token;
}

function stripDataUrlHeader(b64) {
  if (!b64) return '';
  return String(b64).replace(/^data:image\/(png|jpe?g|bmp);base64,/i, '');
}

module.exports = function initBaiduIdentifyRouter(/* pool */) {
  // 健康检查
  router.get('/identify/baidu/health', async (req, res) => {
    res.json({ ok: true, hasKey: !!(process.env.BAIDU_API_KEY && process.env.BAIDU_API_SECRET) });
  });

  // 识别：转发到百度植物识别接口
  router.post('/identify/baidu', async (req, res) => {
    try {
      const { imageBase64, baike_num = 3, accessToken } = req.body || {};
      if (!imageBase64) return res.status(400).json({ success: false, error: '缺少 imageBase64' });
      // 基本体积校验（百度限制：base64 后 <= 4MiB）
      try {
        const b = Buffer.from(String(imageBase64).replace(/^data:image\/(png|jpe?g|bmp);base64,/i, ''), 'base64');
        if (b.length > 4 * 1024 * 1024) {
          return res.status(413).json({ success: false, error: '图片过大（>4MB），请压缩后再试' });
        }
      } catch(_) { /* 忽略 */ }

      // 允许客户端直接提供 accessToken（不推荐长期使用，仅作临时联调）；
      // 否则使用服务端 AK/SK 自动获取。
      const access_token = (typeof accessToken === 'string' && accessToken.trim())
        ? accessToken.trim()
        : await getAccessToken();
      const api = `https://aip.baidubce.com/rest/2.0/image-classify/v1/plant?access_token=${encodeURIComponent(access_token)}`;
      const b64 = stripDataUrlHeader(imageBase64);
      // 百度要求 application/x-www-form-urlencoded 并需要 urlencode
      const params = new URLSearchParams();
      params.append('image', b64);
      params.append('baike_num', String(baike_num));

      const resp = await axios.post(api, params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
        timeout: 20000
      });

      const data = resp.data || {};
      if (data.error_code) {
        return res.status(502).json({ success: false, error: data.error_msg || '百度识别失败', code: data.error_code });
      }

      // 直接透传百度结构，并提供简化映射
      const list = Array.isArray(data.result) ? data.result : [];
      const mapped = list.map(r => ({
        name: r.name,
        probability: r.score,
        baike: {
          url: r.baike_info?.baike_url || '',
          image_url: r.baike_info?.image_url || '',
          description: r.baike_info?.description || ''
        }
      }));

      res.json({ success: true, raw: data, data: mapped });
    } catch (err) {
      const detail = err?.response?.data || err?.message || err;
      console.error('Baidu identify error:', detail);
      // 优先透传百度错误
      if (err?.response?.data?.error_code) {
        return res.status(502).json({ success: false, error: err.response.data.error_msg || '百度识别失败', code: err.response.data.error_code });
      }
      // 缺少密钥的提示
      if (/缺少\s*BAIDU_API_KEY/i.test(String(detail))) {
        return res.status(500).json({ success: false, error: '服务未配置百度识别密钥，请在 .env 设置 BAIDU_API_KEY/BAIDU_API_SECRET，或在请求体提供 accessToken（临时）' });
      }
      res.status(500).json({ success: false, error: '识别失败，请稍后重试' });
    }
  });

  return router;
};
