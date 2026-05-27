const express = require('express');
const axios = require('axios');

const router = express.Router();

function getConfig() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  const baseUrl = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
  const model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  const timeoutMs = parseInt(process.env.DEEPSEEK_TIMEOUT_MS || '20000', 10);
  return { apiKey, baseUrl, model, timeoutMs };
}

module.exports = function initDeepseekChatRouter(/* pool */) {
  router.get('/ai/deepseek/health', (req, res) => {
    const { apiKey, baseUrl, model } = getConfig();
    res.json({ ok: true, hasKey: !!apiKey, baseUrl, model });
  });

  // AI 问答/建议：服务端代调 DeepSeek，避免小程序/前端暴露 api-key
  // POST /api/ai/deepseek/chat
  // Body: { userInput: string, system?: string, temperature?: number, maxTokens?: number }
  router.post('/ai/deepseek/chat', async (req, res) => {
    try {
      const { apiKey, baseUrl, model, timeoutMs } = getConfig();
      if (!apiKey) {
        return res.status(500).json({
          success: false,
          error: '服务未配置 DEEPSEEK_API_KEY，请在 plant-exspress/.env 或环境变量中设置'
        });
      }

      const body = req.body || {};
      const userInput = (body.userInput || '').toString().trim();
      if (!userInput) {
        return res.status(400).json({ success: false, error: '缺少 userInput' });
      }

      const system = (body.system ||
        '你是“植多多”的植物科普与养护助手。回答要：1) 结合常见植物养护实践；2) 给出可执行的建议；3) 避免编造不确定的具体数据；4) 必要时提示用户补充信息（如地区、季节、光照、土壤、病虫害表现）。'
      ).toString();

      const temperature = typeof body.temperature === 'number' ? body.temperature : 0.7;
      const maxTokens = typeof body.maxTokens === 'number' ? body.maxTokens : undefined;

      const payload = {
        model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: userInput }
        ],
        temperature,
        ...(maxTokens ? { max_tokens: maxTokens } : {})
      };

      const url = baseUrl.replace(/\/$/, '') + '/v1/chat/completions';
      const resp = await axios.post(url, payload, {
        timeout: timeoutMs,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        }
      });

      const data = resp.data || {};
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        return res.status(502).json({ success: false, error: 'DeepSeek 返回内容为空', raw: data });
      }

      res.json({
        success: true,
        content,
        usage: data.usage || null,
        model: data.model || model
      });
    } catch (err) {
      const status = err?.response?.status;
      const detail = err?.response?.data || err?.message || err;
      console.error('DeepSeek chat error:', detail);

      if (status) {
        return res.status(status).json({ success: false, error: 'DeepSeek 调用失败', detail });
      }

      // 网络/超时等
      res.status(500).json({ success: false, error: 'AI 服务调用失败，请稍后重试' });
    }
  });

  return router;
};
