const { request } = require('../../utils/request')

Page({
	data: {
		loading: false,
		error: '',
		preview: '',
		results: [],
		local: [],
		history: []
	},
	onLoad() {},
	onShow() {
		this.loadHistory()
	},
	onCameraError(e) {
		wx.showToast({ title: '摄像头打开失败', icon: 'none' })
	},
	takePhoto() {
		const ctx = wx.createCameraContext()
		ctx.takePhoto({
			quality: 'high',
			success: (res) => {
				this.setData({ preview: res.tempImagePath })
				this.identifyByPath(res.tempImagePath)
			},
			fail: () => wx.showToast({ title: '拍照失败', icon: 'none' })
		})
	},
	chooseFromAlbum() {
		wx.chooseMedia({
			mediaType: ['image'],
			count: 1,
			success: (res) => {
				const path = res.tempFiles?.[0]?.tempFilePath
				if (path) {
					this.setData({ preview: path })
					this.identifyByPath(path)
				}
			}
		})
	},
	async identifyByPath(path) {
		try {
			this.setData({ loading: true, error: '', results: [], local: [] })
				// 压缩到较小尺寸以满足百度 4MB 限制
				const compressed = await this.tryCompress(path)
				const b64 = await this.fileToBase64(compressed || path)
					const resp = await request({
				url: '/identify/baidu',
				method: 'POST',
				data: { imageBase64: b64, baike_num: 3 }
			})
					if (!resp || !resp.success) throw new Error(resp?.error || '识别失败')
					const results = (resp.data || []).map(r => ({
						...r,
						probabilityStr: (typeof r.probability === 'number') ? ((r.probability * 100).toFixed(1) + '%') : ''
					}))
					this.setData({ results })
			// 自动搜索最可能项
			if (resp.data && resp.data[0] && resp.data[0].name) {
				this.searchLocal(resp.data[0].name)
				this.addHistory(resp.data[0].name)
			}
		} catch (e) {
			this.setData({ error: e.message || '识别失败' })
		} finally {
			this.setData({ loading: false })
		}
	},
		tryCompress(path) {
			return new Promise((resolve) => {
				wx.compressImage({
					src: path,
					quality: 70,
					success: (r) => resolve(r.tempFilePath),
					fail: () => resolve('')
				})
			})
		},
	fileToBase64(path) {
		return new Promise((resolve, reject) => {
			wx.getFileSystemManager().readFile({
				filePath: path,
				encoding: 'base64',
				success: (res) => {
					resolve('data:image/jpeg;base64,' + res.data)
				},
				fail: reject
			})
		})
	},
	async onSearchLocal(e) {
		const name = e?.currentTarget?.dataset?.name
		if (name) {
			this.searchLocal(name)
			this.addHistory(name)
		}
	},
	async searchLocal(q) {
		try {
			const data = await request({ url: `/plants/search?q=${encodeURIComponent(q)}&limit=5&page=1` })
			const list = Array.isArray(data?.data) ? data.data : []
			const mapped = list.map(p => ({
				id: p.id,
				name: p.name,
				sub_category_name: p.sub_category_name,
				main_category_name: p.main_category_name,
				thumb: this.pickImage(p)
			}))
			this.setData({ local: mapped })
		} catch (_) {}
	},
	pickImage(p) {
		const u = p?.ar_model_url || ''
		if (/\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(u)) return u
		return 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=300&q=80'
	},
	goDetail(e) {
		const id = e?.currentTarget?.dataset?.id
		if (id) wx.navigateTo({ url: `/pages/detail/detail?id=${id}` })
	},
	// 历史相关
	loadHistory() {
		try {
			const list = wx.getStorageSync('identify_history') || []
			const m = list.map(x => ({ ...x, displayTs: this.formatTs(x.ts) }))
			this.setData({ history: m })
		} catch (_) { this.setData({ history: [] }) }
	},
	addHistory(name) {
		try {
			if (!name) return
			const key = 'identify_history'
			const list = wx.getStorageSync(key) || []
			const item = { name, ts: Date.now() }
			const filtered = list.filter(x => x && x.name !== name)
			filtered.unshift(item)
			wx.setStorageSync(key, filtered.slice(0, 20))
			const m = filtered.slice(0, 20).map(x => ({ ...x, displayTs: this.formatTs(x.ts) }))
			this.setData({ history: m })
		} catch (_) {}
	},
	formatTs(ts) {
		const d = new Date(ts || Date.now())
		const p = (n) => (n < 10 ? '0' + n : '' + n)
		return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
	},
	onRescan(e) {
		const name = e?.currentTarget?.dataset?.name
		if (name) this.searchLocal(name)
	},
	onClearHistory() {
		wx.showModal({
			title: '清空识别历史',
			content: '确定要清空吗？',
			success: (res) => {
				if (res.confirm) {
					try { wx.removeStorageSync('identify_history') } catch (_) {}
					this.setData({ history: [] })
				}
			}
		})
	}
})
