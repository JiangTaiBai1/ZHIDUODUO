const { request } = require('../../utils/request')

Page({
	data: {
		q: '',
		// 分类与数据
		mainCategories: [],
		activeMainIndex: 0,
		subMenus: [], // 二维数组，按主分类索引存储二级分类
		rows: [], // 四行数据 [{id,title,plants:[], animDuration: 30}]
		// 新闻
		newsList: [],
		// 最近浏览
		recent: [],
		// CSS 动画暂停控制
		_rowAutoPaused: false
	},
	onLoad() {
		this.loadNews()
		this.loadMainCategories()
	},
	onUnload() {},
	onShow() { this.loadRecent() },
	onInput(e) { this.setData({ q: e.detail.value }) },
	onSearch() {
		const q = (this.data.q || '').trim()
		if (!q) return wx.showToast({ title: '请输入关键词', icon: 'none' })
		wx.navigateTo({ url: `/pages/search/search?q=${encodeURIComponent(q)}` })
	},
	goScan() { wx.navigateTo({ url: '/pages/scan/scan' }) },
	onViewMore(e) {
		const subCategoryId = e?.currentTarget?.dataset?.id
		const title = e?.currentTarget?.dataset?.title || ''
		const main = this.data.mainCategories[this.data.activeMainIndex]
		if (!main || !subCategoryId) return
		const url = `/pages/search/search?mainCategoryId=${encodeURIComponent(main.id)}&subCategoryId=${encodeURIComponent(subCategoryId)}&title=${encodeURIComponent(title)}`
		wx.navigateTo({ url })
	},
	async loadNews() {
		try {
			const res = await request({ url: '/news/latest' })
			const list = Array.isArray(res?.data) ? res.data : []
			this.setData({ newsList: list })
		} catch (_) { this.setData({ newsList: [] }) }
	},
	async loadMainCategories() {
		try {
			const mains = await request({ url: '/categories/main' })
			const subMenus = new Array((mains || []).length).fill(null)
			this.setData({ mainCategories: mains || [], subMenus })
			if ((mains || []).length) {
				await this.ensureSubMenus(0)
				await this.buildRows()
			}
		} catch (_) {}
	},
	async ensureSubMenus(idx) {
		const subMenus = this.data.subMenus.slice()
		if (!subMenus[idx]) {
			const main = this.data.mainCategories[idx]
			if (!main) return
			try {
				const subs = await request({ url: `/categories/sub/${encodeURIComponent(main.id)}` })
				subMenus[idx] = subs || []
				this.setData({ subMenus })
			} catch (_) { subMenus[idx] = []; this.setData({ subMenus }) }
		}
	},
	async buildRows() {
		// 取前四个二级分类构建四行
		const idx = this.data.activeMainIndex
		const subs = this.data.subMenus[idx] || []
		const mains = this.data.mainCategories
		const main = mains[idx]
		const pick = subs.slice(0, 4)
		const rows = []
		for (const sub of pick) {
			try {
				const resp = await request({ url: `/plants?mainCategoryId=${encodeURIComponent(main.id)}&subCategoryId=${encodeURIComponent(sub.id)}&limit=20&page=1` })
				const plants = Array.isArray(resp?.data) ? resp.data : []
				rows.push({ id: sub.id, title: sub.name, plants: plants.map(this.mapPlant), animDuration: this._calcAnimDuration(plants.length) })
			} catch (_) {
				rows.push({ id: sub.id, title: sub.name, plants: [], animDuration: 30 })
			}
		}
		this.setData({ rows })
	},
	mapPlant(p) {
		const u = p?.ar_model_url || ''
		const isImg = /(\.(png|jpe?g|webp|gif|svg))(\?.*)?$/i.test(u)
		return {
			id: p.id,
			name: p.name,
			sub_category_name: p.sub_category_name || p.main_category_name || '未分类',
			thumb: isImg ? u : 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=300&q=80'
		}
	},
	async onSelectMain(e) {
		const i = Number(e?.currentTarget?.dataset?.index)
		if (isNaN(i)) return
		this.setData({ activeMainIndex: i, rows: [] })
		await this.ensureSubMenus(i)
		await this.buildRows()
	},
	loadRecent() {
		try {
			const list = wx.getStorageSync('recent_view') || []
			this.setData({ recent: list })
		} catch (_) { this.setData({ recent: [] }) }
	},
	copyNewsLink(e) {
		const url = e?.currentTarget?.dataset?.url
		if (!url) return
		wx.setClipboardData({ data: url, success: () => wx.showToast({ title: '链接已复制', icon: 'none' }) })
	},
	goDetail(e) {
		const id = e?.currentTarget?.dataset?.id
		if (id) wx.navigateTo({ url: `/pages/detail/detail?id=${id}` })
	},

	// —— 植被预览无缝滚动（CSS 动画）——
	_calcAnimDuration(count){
		// 基于卡片宽度与间距估算总宽度，按速度求动画时长
		const card = 140, gap = 10
		const total = Math.max(1, count) * (card + gap)
		const speed = 60 // px/s 可调
		return Math.max(10, Math.round(total / speed))
	},
	pauseRowAuto(){ this.setData({ _rowAutoPaused: true }) },
	resumeRowAuto(){ this.setData({ _rowAutoPaused: false }) }
})
