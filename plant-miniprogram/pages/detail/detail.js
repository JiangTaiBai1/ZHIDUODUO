const { request } = require('../../utils/request')

Page({
	data: { id: '', plant: null },
	onLoad(options) {
		const id = options?.id
		if (id) { this.setData({ id }); this.loadDetail(id) }
	},
	async loadDetail(id) {
		try {
			const data = await request({ url: `/plants/${encodeURIComponent(id)}` })
			this.setData({ plant: data })
			// 记录到最近浏览（最多保留20条，按时间倒序）
			try {
				const item = {
					id: data.id,
					name: data.name || '未命名植物',
					sub_category_name: data.sub_category_name || data.main_category_name || '',
					thumb: this.pickImage(data),
					ts: Date.now()
				}
				const key = 'recent_view'
				const list = wx.getStorageSync(key) || []
				// 去重（按id）
				const filtered = list.filter(x => x && x.id !== item.id)
				filtered.unshift(item)
				wx.setStorageSync(key, filtered.slice(0, 20))
			} catch (_) {}
		} catch (e) {
			wx.showToast({ title: '加载失败', icon: 'none' })
		}
	},
	pickImage(p) {
		const u = p?.ar_model_url || ''
		if (/(\.(png|jpe?g|webp|gif|svg))(\?.*)?$/i.test(u)) return u
		return 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=300&q=80'
	}
})
