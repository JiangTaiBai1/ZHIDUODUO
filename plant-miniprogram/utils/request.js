// 根据小程序运行环境切换后端域名：
// - 开发工具（develop）：默认指向本地 http://localhost:3001/api（需在开发者工具勾选“不校验合法域名…”）
// - 体验/正式（trial/release）：请改为部署后的 HTTPS 域名，并在“request 合法域名”中配置
const ENV = (wx.getAccountInfoSync && wx.getAccountInfoSync().miniProgram.envVersion) || 'develop'
const DEV_BASE = 'http://localhost:3001/api'
// TODO: 将此处替换为你的线上 HTTPS 地址（例如云托管/服务器/反向隧道域名），形如 https://api.example.com/api
const PROD_BASE = 'https://your-domain.example.com/api'
const BASE_URL = ENV === 'develop' ? DEV_BASE : PROD_BASE

function request(opts) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: BASE_URL + opts.url,
      method: opts.method || 'GET',
      data: opts.data || {},
      header: Object.assign({ 'Content-Type': 'application/json' }, opts.header || {}),
      timeout: opts.timeout || 20000,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data)
        else reject(res.data || { msg: 'HTTP ' + res.statusCode })
      },
      fail(err) {
        // 常见：request 合法域名未配置
        if (ENV !== 'develop') {
          console.warn('[Network] 非 develop 环境下请求失败，请确认：\n1) utils/request.js 中 PROD_BASE 为 https 且可访问\n2) 已在小程序后台配置到“request 合法域名”\n3) 证书为可信 CA，非自签名')
        } else {
          console.warn('[Network] develop 环境失败，请在开发者工具“详情-本地设置”勾选：不校验合法域名/TLS/HTTPS 证书')
        }
        reject(err)
      }
    })
  })
}

module.exports = { request, BASE_URL }
