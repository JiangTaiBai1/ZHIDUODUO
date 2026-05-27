const { request } = require('../../utils/request')

Page({
  data: { q: '', list: [], mainCategoryId: '', subCategoryId: '', title: '' },
  onLoad(options) {
    const q = decodeURIComponent(options?.q || '')
    const mainCategoryId = options?.mainCategoryId || ''
    const subCategoryId = options?.subCategoryId || ''
    const title = decodeURIComponent(options?.title || '')
    this.setData({ q, mainCategoryId, subCategoryId, title })
    // 优先按分类筛选，否则走关键字搜索
    if (subCategoryId || mainCategoryId) {
      this.loadByCategory()
    } else if (q) {
      this.onSearch()
    }
  },
  onInput(e) { this.setData({ q: e.detail.value }) },
  async onSearch() {
    const q = (this.data.q || '').trim()
    if (!q) return
    try {
      const data = await request({ url: `/plants/search?q=${encodeURIComponent(q)}&limit=50&page=1` })
      const list = Array.isArray(data?.data) ? data.data : []
      const mapped = list.map(p => ({
        id: p.id, name: p.name,
        sub_category_name: p.sub_category_name,
        main_category_name: p.main_category_name,
        thumb: this.pickImage(p)
      }))
      this.setData({ list: mapped })
    } catch (e) {
      wx.showToast({ title: '搜索失败', icon: 'none' })
    }
  },
  async loadByCategory() {
    try {
      const { mainCategoryId, subCategoryId } = this.data
      const qs = []
      if (mainCategoryId) qs.push(`mainCategoryId=${encodeURIComponent(mainCategoryId)}`)
      if (subCategoryId) qs.push(`subCategoryId=${encodeURIComponent(subCategoryId)}`)
      // 放宽 limit，确保“全量展示”
      qs.push('limit=500')
      qs.push('page=1')
      const url = `/plants?${qs.join('&')}`
      const data = await request({ url })
      const list = Array.isArray(data?.data) ? data.data : []
      const mapped = list.map(p => ({
        id: p.id, name: p.name,
        sub_category_name: p.sub_category_name,
        main_category_name: p.main_category_name,
        thumb: this.pickImage(p)
      }))
      this.setData({ list: mapped })
    } catch (e) {
      wx.showToast({ title: '加载分类数据失败', icon: 'none' })
    }
  },
  pickImage(p) {
    const u = p?.ar_model_url || ''
    if (/\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(u)) return u
    return 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=300&q=80'
  },
  goDetail(e) {
    const id = e?.currentTarget?.dataset?.id
    if (id) wx.navigateTo({ url: `/pages/detail/detail?id=${id}` })
  }
})
