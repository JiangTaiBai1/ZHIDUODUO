<template>
  <div class="home-container"></div>
  <div class="main-content-wrapper">
    <!-- 背景波纹SVG -->
    <div class="bg-waves"></div>
    <!-- 顶部通知栏 -->
    <div class="announcement-bar">
      <div class="container">
        <span class="announcement-text">{{ notice }}</span>
      </div>
    </div>
    <!-- 主头部 -->
    <header class="main-header">
      <div class="container header-flex header-new-layout">
        <div class="logo-area">
          <h1 class="logo" @click="goHome">FloraSphere</h1>
        </div>
        <div class="page-title-area page-title-below">
          <h2 class="page-title">{{ pageTitle }}</h2>
        </div>
        <section class="page-title-section" style="margin-bottom:0;">
          <div class="container">
            <p class="page-description">{{ categoryDescription }}</p>
          </div>
        </section>
        <div class="search-area search-area-below">
          <div class="search-box search-box-wide">
            <input v-model="searchQuery" type="text" placeholder="搜索植物名称/类别/关键词..." @keyup.enter="performSearch">
            <button class="search-btn" @click="performSearch">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
    <!-- 内容区 -->
    <div class="center-content-box">
      <!-- 主要内容区 -->
      <main>
        <div class="container">
          <!-- 植物分类展示区 - 显示当前三级分类的所有植物 -->
          <section class="plant-categories">
            <div v-if="loading" class="loading">正在加载植物数据...</div>
            <div v-else-if="error" class="error">{{ error }}</div>
            <div v-else-if="filteredPlants.length === 0" class="no-plants">
              暂无植被数据
            </div>

            <div v-else>
              <!-- 植物网格布局，每行4个 -->
              <div class="plant-grid">
                <div v-for="(plant, index) in paginatedPlants" :key="plant.id || index" class="plant-card"
                  @click="goToThird(plant)">
                  <div class="plant-image">
                    <img :src="getCoverImage(plant)" :alt="plant.name" loading="lazy"
                         @error="(e) => onImageError(e, plant)">
                  </div>
                  <div class="plant-info">
                    <h4>{{ plant.name }}</h4>
                    <p>{{ plant.latinName }}</p>
                    <div class="plant-tags">
                      <span class="tag" v-for="(tag, tagIndex) in plant.tags" :key="tagIndex">{{ tag }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 分页控件 -->
              <div class="pagination" v-if="totalPages > 1">
                <button class="pagination-btn" :disabled="currentPage === 1" @click="changePage(currentPage - 1)">
                  上一页
                </button>

                <span class="pagination-info">第 {{ currentPage }} 页 / 共 {{ totalPages }} 页</span>

                <button class="pagination-btn" :disabled="currentPage === totalPages"
                  @click="changePage(currentPage + 1)">
                  下一页
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
    <!-- 页脚 -->
    <footer class="new-footer">
      <div class="footer-wave"></div>
      <div class="footer-content">
        <div class="footer-column">
          <h3 class="footer-title">关于FloraSphere-植多多</h3>
          <p class="footer-text">植多多是一个致力于植物科普和生态保护的平台，提供全面的植物知识、保护资讯和科研动态。</p>
        </div>
        <div class="footer-column">
          <h3 class="footer-title">快速链接</h3>
          <ul class="footer-links">
            <li><a href="#" class="footer-link"> 植物数据库</a></li>
            <li><a href="https://www.mee.gov.cn/ywdt/hjywnews/202401/t20240118_1064111.shtml" class="footer-link">
                保护战略与行动计划</a></li>
            <li><a href="http://ib.cas.cn/" class="footer-link"> 中国科学院植物研究所</a></li>
            <li><a href="https://www.cvh.ac.cn/species/taxon_tree.php" class="footer-link">《中国植物物种名录2025版》</a></li>
          </ul>
        </div>
        <div class="footer-column">
          <h3 class="footer-title">联系我们</h3>
          <div class="contact-item">
            <svg class="contact-icon" viewBox="0 0 24 24">
              <path
                d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
            </svg>
            <span>jiang_taibai@foxmail.com</span>
          </div>
          <div class="contact-item">
            <svg class="contact-icon" viewBox="0 0 24 24">
              <path
                d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56-.35-.12-.74-.03-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z" />
            </svg>
            <span>400-123-4567</span>
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <p>&copy; 2025 植多多 - 植物科普平台 | 数据来源: 国家植物数据库、国际植物保护联盟</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const plants = ref([])
const filteredPlants = ref([])
const categoryTitle = ref('')
const loading = ref(false)
const error = ref('')
const currentPage = ref(1)
const plantsPerPage = 32 // 每页显示32个植物 (8行 × 4个/行)

// 添加调试变量
const debugInfo = ref('')
const apiCallCount = ref(0)
 
// 统一稳定占位图（确定性、非随机）
const STABLE_PLACEHOLDER = 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=600&auto=format&fit=crop&q=60';
// 最终兜底：内联 SVG（任何网络失败时也能显示）
const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
       <defs>
         <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
           <stop stop-color="#D4E6D9" offset="0"/>
           <stop stop-color="#9BC9AF" offset="1"/>
         </linearGradient>
       </defs>
       <rect width="400" height="300" fill="url(#g)"/>
       <g fill="#3A6B54" opacity="0.55">
         <circle cx="70" cy="220" r="28"/>
         <circle cx="110" cy="210" r="36"/>
         <circle cx="160" cy="230" r="22"/>
       </g>
       <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
             font-family="Segoe UI, Roboto, Arial" font-size="20" fill="#3A6B54">
         植物图片
       </text>
     </svg>`
  );

// 简单的 URL 清洗：拒绝 glb/gltf，仅接受常见图片或 Unsplash 无扩展链接
function sanitizeImageUrl(url) {
  if (!url || typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed) return ''
  const lower = trimmed.toLowerCase()
  const isModel = /\.(glb|gltf)(\?|#|$)/.test(lower)
  if (isModel) return ''
  const hasImageExt = /\.(png|jpe?g|webp|gif|bmp|svg)(\?|#|$)/.test(lower)
  const isUnsplash = /^https?:\/\/images\.unsplash\.com\//.test(lower)
  if (hasImageExt || isUnsplash) return trimmed
  // 其他未知类型，直接丢弃，交由占位图兜底
  return ''
}

function getCoverImage(plant) {
  // 优先后端给的 cover_image_url，其次任何映射的 image，再次 ar_model_url，最后稳定占位图
  const fromCover = sanitizeImageUrl(plant.cover_image_url)
  const fromImage = sanitizeImageUrl(plant.image)
  const fromAr = sanitizeImageUrl(plant.ar_model_url)
  const chosen = fromCover || fromImage || fromAr || STABLE_PLACEHOLDER
  if (chosen === STABLE_PLACEHOLDER) {
    console.debug('[FourthImagePick] placeholder used for', plant.name, 'id=', plant.id)
  }
  return chosen
}

function onImageError(e, plant) {
  const img = e?.target
  if (!img) return
  if (img.dataset.fallback === 'svg') return
  if (img.src !== STABLE_PLACEHOLDER) {
    console.warn('[FourthImageError] swapping to placeholder for', plant?.name)
    img.src = STABLE_PLACEHOLDER
    return
  }
  console.warn('[FourthImageError] placeholder failed, swapping to SVG for', plant?.name)
  img.dataset.fallback = 'svg'
  img.src = FALLBACK_SVG
}

// 计算属性
const totalPlants = computed(() => filteredPlants.value.length)
const totalPages = computed(() => Math.ceil(totalPlants.value / plantsPerPage))
const startItem = computed(() => (currentPage.value - 1) * plantsPerPage + 1)
const endItem = computed(() => {
  const end = currentPage.value * plantsPerPage
  return end > totalPlants.value ? totalPlants.value : end
})
const paginatedPlants = computed(() => {
  const start = (currentPage.value - 1) * plantsPerPage
  const end = start + plantsPerPage
  return filteredPlants.value.slice(start, end)
})

// 页面标题
const pageTitle = computed(() => {
  if (route.query.thirdCategory) {
    return `${route.query.thirdCategory}`
  }
  return '植物详情'
})

// 分类描述
const categoryDescriptions = {
  '森林植被': '森林植被是陆地生态系统中最重要的植被类型之一，覆盖了地球约31%的陆地面积，为全球80%以上的陆地生物提供了栖息地。',
  '草原植被': '草原植被是由耐旱的多年生草本植物组成，广泛分布于世界各地的干旱和半干旱地区，是重要的畜牧业基地和生态系统。',
  '荒漠植被': '荒漠植被生长在极端干旱的环境中，植物种类稀少但具有独特的适应机制，是研究植物抗旱性的重要对象。',
  '湿地植被': '湿地植被生长在水陆过渡地带，具有重要的生态功能，被誉为"地球之肾"，在净化水质和维持生物多样性方面发挥关键作用。',
  '高山植被': '高山植被分布在海拔较高的山地环境，具有独特的适应高寒、强辐射和缺氧的生理特征，是研究植物适应极端环境的理想材料。',
  '海岸植被': '海岸植被生长在海洋与陆地交界处，具有耐盐、抗风等特性，在防风固沙、保护海岸线方面具有重要作用。',
  '海洋植被': '海洋植被包括各种海草和藻类，是海洋生态系统的基础，为众多海洋生物提供栖息地和食物来源。'
}

const categoryDescription = computed(() => {
  return categoryDescriptions[route.query.mainCategory] || '探索丰富多彩的植物世界'
})

// 顶部公告内容
const notice = ref('欢迎来到植多多植物科普平台')

// 搜索功能
const searchQuery = ref('')

function performSearch() {
  if (searchQuery.value.trim()) {
    router.push({
      path: '/search',
      query: { q: searchQuery.value }
    });
  }
}
// 查看植物详情页面
function goToThird(plant) {
  console.log('跳转到Third页面，植物:', plant.name, 'ID:', plant.id);
  if (!plant.id) {
    console.error('植物ID不存在，无法跳转');
    return;
  }
  
  router.push({
    name: 'plantDetail',
    params: { id: plant.id }
  })
}

// 返回首页
function goHome() {
  router.push('/')
}

// 分页功能
function changePage(page) {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    // 滚动到页面顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

// 主分类和二级分类ID映射
const mainCategoryIdMap = {
  '森林植被': 1, '草原植被': 2, '荒漠植被': 3, '湿地植被': 4,
  '高山植被': 5, '海岸植被': 6, '海洋植被': 7
}

const subCategoryIdMap = {
  '热带雨林': 2,
  '亚热带常绿阔叶林': 3,
  '温带落叶阔叶林': 4,
  '寒温带针叶林': 5,
  '针阔混交林': 1,
  '温带草原': 6,
  '高寒草原': 7,
  '热带草原': 8,
  '温带荒漠': 9,
  '极旱荒漠': 10,
  '高寒荒漠': 11,
  '草本沼泽': 12,
  '木本沼泽': 13,
  '盐沼': 14,
  '高山草甸': 15,
  '高山灌丛': 16,
  '高山流石滩植被': 17,
  '红树林': 18,
  '沙生植被': 19,
  '盐生植被': 20,
  '海藻植物': 21,
  '海草植物': 22,
  '浮游植物': 23
}

// 防止重复请求的变量
let isFetching = false
let lastRequestParams = null

// 筛选植物数据 - 通过API调用
async function filterPlants() {
  if (route.query.mainCategory && route.query.subCategory && route.query.thirdCategory) {
    // 检查是否正在请求中或参数相同
    const currentParams = `${route.query.mainCategory}-${route.query.subCategory}-${route.query.thirdCategory}`
    if (isFetching || lastRequestParams === currentParams) {
      console.log('跳过重复请求:', currentParams)
      return
    }

    isFetching = true
    lastRequestParams = currentParams
    apiCallCount.value += 1

    loading.value = true
    error.value = ''
    categoryTitle.value = route.query.thirdCategory

    try {
      // 获取主分类和二级分类ID
      const mainCategoryId = mainCategoryIdMap[route.query.mainCategory]
      const subCategoryId = subCategoryIdMap[route.query.subCategory]

      if (!mainCategoryId || !subCategoryId) {
        throw new Error('无效的分类参数')
      }

      // 调用API获取植物数据
      const response = await fetch(`/api/plants?mainCategoryId=${mainCategoryId}&subCategoryId=${subCategoryId}`)

      console.log('API响应状态:', response.status)

      if (!response.ok) {
        throw new Error('获取植物数据失败')
      }

      const data = await response.json()
      console.log('API返回数据:', data)

      // 根据三级分类筛选植物
      const filtered = data.data.filter(plant =>
        plant.third_category_name === route.query.thirdCategory
      )

      // 检查是否有重复数据
      const uniquePlants = []
      const seenNames = new Set()

      filtered.forEach(plant => {
        if (!seenNames.has(plant.name)) {
          seenNames.add(plant.name)
          uniquePlants.push({
            id: plant.id, // 确保包含ID字段
            name: plant.name,
            latinName: plant.description || '',
            cover_image_url: plant.cover_image_url, // 后端提供的封面图
            image: plant.image || plant.ar_model_url, // 兼容旧字段
            ar_model_url: plant.ar_model_url,
            tags: [plant.main_category_name, plant.sub_category_name, plant.third_category_name].filter(Boolean)
          })
        }
      })

        console.log(`去重前: ${filtered.length} 条, 去重后: ${uniquePlants.length} 条`)
        debugInfo.value = `API调用次数: ${apiCallCount.value}, 去重前: ${filtered.length} 条, 去重后: ${uniquePlants.length} 条`

        filteredPlants.value = uniquePlants

      } catch (err) {
        console.error('获取植物数据失败:', err)
        error.value = '获取植物数据失败，请稍后再试'
      } finally {
        loading.value = false
        isFetching = false

        // 添加短暂延迟后再允许相同参数的请求
        setTimeout(() => {
          lastRequestParams = null
        }, 1000)
      }

      console.log('筛选后的植物数量:', filteredPlants.value.length)
    }
}
  // 监听路由参数变化
  watch(() => route.query, (newQuery) => {
    if (newQuery.thirdCategory) {
      filterPlants()
    }
  })

  // 初始化
  onMounted(() => {
    if (route.query.thirdCategory) {
      filterPlants()
    }
  })
</script>

<style scoped>
/* 植物网格布局 */
.plant-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  /* 每行4个 */
  gap: 20px;
  margin-top: 30px;
  margin-bottom: 30px;
}

/* 分类标题 */
.category-header {
  text-align: center;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid #eee;
}

.category-header h2 {
  font-size: 28px;
  color: #3A6B54;
  margin-bottom: 10px;
}

.category-header p {
  font-size: 16px;
  color: #666;
}

/* 植物卡片样式 */
.plant-card {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s, box-shadow 0.3s;
  cursor: pointer;
}

.plant-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.12);
}

.plant-image {
  width: 100%;
  height: 180px;
  overflow: hidden;
}

.plant-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}

.plant-card:hover .plant-image img {
  transform: scale(1.05);
}

.plant-info {
  padding: 15px;
}

.plant-info h4 {
  font-size: 16px;
  margin-bottom: 5px;
  color: #333;
}

.plant-info p {
  font-size: 14px;
  color: #666;
  font-style: italic;
  margin-bottom: 10px;
}

.plant-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag {
  font-size: 12px;
  padding: 3px 8px;
  background: #D4E6D9;
  color: #3A6B54;
  border-radius: 4px;
}

/* 加载和错误状态 */
.loading,
.error,
.no-plants {
  text-align: center;
  padding: 40px;
  font-size: 18px;
}

.loading {
  color: #3A6B54;
}

.error {
  color: #e74c3c;
}

.no-plants {
  color: #666;
}

/* 分页控件 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 30px;
  gap: 20px;
}

.pagination-btn {
  padding: 10px 20px;
  background-color: #5D9C7F;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.pagination-btn:hover:not(:disabled) {
  background-color: #3A6B54;
}

.pagination-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.pagination-info {
  font-size: 16px;
  color: #666;
}

/* 移除原有的滚动相关样式 */
.plant-scroll-container,
.plant-scroll-wrapper {
  display: none;
}

/* 视频与知识板块 */
.info-section-flex {
  display: flex;
  gap: 30px;
  margin: 40px 0;
}

.video-container,
.knowledge-container {
  flex: 1;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h3 {
  font-size: 18px;
  color: #3A6B54;
}

.section-more {
  font-size: 14px;
  color: #5D9C7F;
  text-decoration: none;
  transition: color 0.3s;
}

.section-more:hover {
  color: #3A6B54;
  text-decoration: underline;
}

.video-wrapper {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

video {
  width: 100%;
  display: block;
}

.video-info {
  padding: 15px;
}

.video-info h4 {
  font-size: 16px;
  margin-bottom: 5px;
  color: #333;
}

.video-info p {
  font-size: 14px;
  color: #666;
}

.knowledge-grid {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.knowledge-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 360px;
  height: 96px;
  background: linear-gradient(135deg, #FFB86C 0%, #FF7E5F 100%);
  border-radius: 10px;
  padding: 12px 16px;
  text-decoration: none;
  box-shadow: 0 2px 8px rgba(255, 126, 95, 0.10);
  transition: transform 0.3s, box-shadow 0.3s;
}

.knowledge-card:hover {
  transform: translateY(-5px) scale(1.03);
  box-shadow: 0 12px 24px rgba(255, 126, 95, 0.18);
}

.knowledge-card {
  /* 其他样式保持不变 */
  background: linear-gradient(135deg, var(--card-bg), #f7f7f7);
  color: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(60, 81, 72, 0.10);
  margin-bottom: 18px;
  padding: 32px 18px;
  font-size: 1.5em;
  font-weight: 600;
  text-align: center;
  transition: transform 0.2s, box-shadow 0.2s, background 0.3s;
  cursor: pointer;
}

.knowledge-card:nth-child(1) {
  background: linear-gradient(120deg, #4A785E 80%, #9BCC9B 100%);
}

.knowledge-card:nth-child(2) {
  background: linear-gradient(120deg, #6B8E7A 80%, #A3B899 100%);
}

.knowledge-card:nth-child(3) {
  background: linear-gradient(120deg, #3C5148 80%, #D4E6D9 100%);
}

.knowledge-card:nth-child(4) {
  background: linear-gradient(120deg, #5D9C7F 80%, #D4E6D9 100%);
}

.knowledge-card:hover {
  transform: translateY(-6px) scale(1.04);
  box-shadow: 0 8px 24px rgba(60, 81, 72, 0.18);
  filter: brightness(1.08);
}

/* -------------------- Footer（与 second 页面对齐） -------------------- */
.new-footer {
  position: relative;
  width: 100%;
  background: transparent;
  color: rgb(255, 255, 255);
  margin-top: 60px;
}

/* 提高优先级，避免被 Home 的全局 .footer-wave 覆盖 */
.new-footer .footer-wave {
  position: absolute;
  top: -75px;
  left: 50%;
  transform: translateX(-50%);
  width: 1200px;
  height: 60px;
  background: url('data:image/svg+xml;utf8,<svg viewBox="0 0 1200 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" fill="%233C5148" opacity=".25"/><path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39 116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" fill="%233C5148" opacity=".5"/><path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" fill="%233C5148"/></svg>');
}

.new-footer .footer-content {
  background-color: #3C5148;
  padding: 60px 20px 30px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 40px;
  max-width: 1200px;
  margin: 75px auto 0px; /* 与 second 一致，让波纹和内容间距协调 */
}

.new-footer .footer-column {
  padding: 0 15px;
}

.new-footer .footer-title {
  font-size: 18px;
  margin-bottom: 20px;
  position: relative;
  padding-bottom: 10px;
  color: #9BCC9B;
}

.new-footer .footer-title::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 0;
  width: 40px;
  height: 2px;
  background: #6B8E7A;
}

.new-footer .footer-text {
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.6;
  font-size: 14px;
}

.new-footer .footer-links {
  list-style: none;
  padding: 0;
}

.new-footer .footer-link {
  display: block;
  padding: 8px 0;
  color: rgba(255, 255, 255, 0.7);
  transition: all 0.3s ease;
  position: relative;
}

.new-footer .footer-link::before {
  content: "→";
  position: absolute;
  left: 0;
  opacity: 0;
  transition: all 0.3s ease;
}

.new-footer .footer-link:hover {
  color: white;
  padding-left: 25px;
}

.new-footer .footer-link:hover::before {
  opacity: 1;
}

.new-footer .contact-item {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
  color: rgba(255, 255, 255, 0.7);
}

.new-footer .contact-icon {
  width: 18px;
  height: 18px;
  fill: #9BCC9B;
  margin-right: 10px;
}

.new-footer .footer-bottom {
  background-color: #2C3E32;
  padding: 20px;
  width: 1200px;
  margin: 0 auto;
  text-align: center;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
}

/* 基础样式重置 */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body {
  height: 100%;
  width: 100%;
  overflow-x: hidden;
}

.container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 15px;
}

/* 背景样式 */
.home-container {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  height: 100vh;
  background: linear-gradient(-45deg, #3A6B54, #7BBF6A, #D4E6D9, #5D9C7F, #3A6B54);
  background-size: 600% 600%;
  animation: gradientBG 16s ease-in-out infinite;
  z-index: -1;
}

@keyframes gradientBG {
  0% {
    background-position: 0% 50%;
  }

  25% {
    background-position: 50% 100%;
  }

  50% {
    background-position: 100% 50%;
  }

  75% {
    background-position: 50% 0%;
  }

  100% {
    background-position: 0% 50%;
  }
}

/* 动态SVG波纹背景 */
.bg-waves {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  max-width: 100vw;
  height: 100vh;
  z-index: 0;
  pointer-events: none;
  background: url('data:image/svg+xml;utf8,<svg viewBox="0 0 1200 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" fill="%233C5148" opacity=".25"/><path d="M0,0V15.81C13,36.92,27.64,56.86,43,75.27c56.54,66.61,131.15,99.57,207,89.09,36.15-4.94,70.85-17.84,105.45-29.34C489.49,125,613-14.29,700,52.47V0Z" fill="%237BBF6A" opacity=".18"/><path d="M0,0V5.81C13,26.92,27.64,46.86,43,65.27c56.54,66.61,131.15,99.57,207,89.09,36.15-4.94,70.85-17.84,105.45-29.34C489.49,115,613-24.29,700,42.47V0Z" fill="%23D4E6D9" opacity=".12"/></svg>') repeat-x top;
  background-size: 100% 120px;
  animation: waveMove 16s linear infinite;
}

@keyframes waveMove {
  0% {
    background-position-x: 0;
  }

  100% {
    background-position-x: 100vw;
  }
}

/* 公告栏样式 */
.announcement-bar {
  position: fixed;
  left: 0;
  top: 0;
  width: 100%;
  max-width: 100vw;
  margin-left: 0;
  z-index: 10;
  background-color: #3C5148;
  color: #fff;
  padding: 8px 0;
  font-size: 14px;
  overflow: hidden;
  z-index: 10;
}

.announcement-bar::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
  transform: translateX(-100%);
  animation: shine 3s infinite;
}

@keyframes shine {
  100% {
    transform: translateX(100%);
  }
}

.announcement-text {
  display: inline-block;
  animation: scrollText 20s linear infinite;
  white-space: nowrap;
  padding-left: 100%;
}

@keyframes scrollText {
  0% {
    transform: translateX(0);
  }

  100% {
    transform: translateX(-100%);
  }
}

/* 主头部样式 - 重点修改部分 */
.main-header {
  position: relative;
  padding: 32px 0 0 0;
  z-index: 5;
}

.header-flex.header-new-layout {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
}

.logo-area {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 12px;
  position: relative;
}

.logo {
  font-size: 32px;
  font-weight: 700;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: all 0.3s ease;
  white-space: nowrap;
  cursor: pointer;
  position: fixed;
  left: 64px;
  z-index: 20;
  background: none;
  box-shadow: none;
  top: calc(24px + 16px + 32px);
  /* 原基础再下移32px */
}

.logo:hover {
  color: #D4E6D9;
  transform: scale(1.05);
}

.search-area.search-area-below {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: 32px;
  /* 原12px改为32px，拉大与page-title的间距 */
  margin-bottom: 32px;
  /* 新增，拉大与描述的间距 */
}

.search-box.search-box-wide {
  display: flex;
  width: 800px;
  max-width: 90vw;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 30px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.search-box.search-box-wide input {
  flex: 1;
  padding: 14px 24px;
  border: none;
  outline: none;
  background: transparent;
  font-size: 16px;
}

.search-btn {
  padding: 0 24px;
  border: none;
  background: #5D9C7F;
  color: white;
  cursor: pointer;
  transition: background 0.3s;
  font-size: 18px;
}

.search-btn:hover {
  background: #3A6B54;
}

.page-title-area.page-title-below {
  width: 100%;
  text-align: center;
  margin-top: 24px;
  margin-bottom: 32px;
  /* 新增，拉大与search-area的间距 */
}

.page-title {
  font-size: 28px;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 内容居中盒子 */
.center-content-box {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 32px auto;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 18px;
  box-shadow: 0 8px 32px rgba(60, 81, 72, 0.08);
  padding: 32px;
  overflow: hidden;
}

.page-title-section {
  margin-bottom: 40px;
  text-align: center;
}

.page-description {
  font-size: 16px;
  color: #fff;
  line-height: 1.6;
  max-width: 800px;
  margin: 0 auto;
}

/* 一级导航栏 */
.sub-nav {
  margin: 24px 0;
  border-bottom: 1px solid #eee;
}

.sub-nav-list {
  display: flex;
  list-style: none;
  justify-content: center;
  flex-wrap: wrap;
}

.sub-nav-list li {
  padding: 10px 20px;
  margin: 0 5px;
  cursor: pointer;
  font-size: 16px;
  color: #666;
  border-bottom: 2px solid transparent;
  transition: all 0.3s;
}

.sub-nav-list li:hover {
  color: #3A6B54;
}

.sub-nav-list li.active {
  color: #3A6B54;
  border-bottom-color: #5D9C7F;
  font-weight: 600;
}

/* 植物分类展示区 */
.plant-categories {
  margin: 40px 0;
}

.category-row {
  margin-bottom: 32px;
}

.category-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid #eee;
}

.category-title span {
  font-size: 20px;
  font-weight: 600;
  color: #3A6B54;
}

.view-more {
  font-size: 14px;
  color: #5D9C7F;
  text-decoration: none;
  transition: color 0.3s;
}

.view-more:hover {
  color: #3A6B54;
  text-decoration: underline;
}

.plant-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
}

.plant-card {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s, box-shadow 0.3s;
  cursor: pointer;
}

.plant-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.12);
}

.plant-image {
  width: 100%;
  height: 180px;
  overflow: hidden;
}

.plant-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}

.plant-card:hover .plant-image img {
  transform: scale(1.05);
}

.plant-info {
  padding: 15px;
}

.plant-info h4 {
  font-size: 16px;
  margin-bottom: 5px;
  color: #333;
}

.plant-info p {
  font-size: 14px;
  color: #666;
  font-style: italic;
  margin-bottom: 10px;
}

.plant-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag {
  font-size: 12px;
  padding: 3px 8px;
  background: #D4E6D9;
  color: #3A6B54;
  border-radius: 4px;
}

/* 视频与知识板块 */
.info-section-flex {
  display: flex;
  gap: 30px;
  margin: 40px 0;
}

.video-container,
.knowledge-container {
  flex: 1;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-header h3 {
  font-size: 18px;
  color: #3A6B54;
}

.section-more {
  font-size: 14px;
  color: #5D9C7F;
  text-decoration: none;
  transition: color 0.3s;
}

.section-more:hover {
  color: #3A6B54;
  text-decoration: underline;
}

.video-wrapper {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

video {
  width: 100%;
  display: block;
}

.video-info {
  padding: 15px;
}

.video-info h4 {
  font-size: 16px;
  margin-bottom: 5px;
  color: #333;
}

.video-info p {
  font-size: 14px;
  color: #666;
}

.knowledge-grid {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.knowledge-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 360px;
  height: 96px;
  background: linear-gradient(135deg, #FFB86C 0%, #FF7E5F 100%);
  border-radius: 10px;
  padding: 12px 16px;
  text-decoration: none;
  box-shadow: 0 2px 8px rgba(255, 126, 95, 0.10);
  transition: transform 0.3s, box-shadow 0.3s;
}

.knowledge-card:hover {
  transform: translateY(-5px) scale(1.03);
  box-shadow: 0 12px 24px rgba(255, 126, 95, 0.18);
}

.knowledge-card {
  /* 其他样式保持不变 */
  background: linear-gradient(135deg, var(--card-bg), #f7f7f7);
  color: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(60, 81, 72, 0.10);
  margin-bottom: 18px;
  padding: 32px 18px;
  font-size: 1.5em;
  font-weight: 600;
  text-align: center;
  transition: transform 0.2s, box-shadow 0.2s, background 0.3s;
  cursor: pointer;
}

.knowledge-card:nth-child(1) {
  background: linear-gradient(120deg, #4A785E 80%, #9BCC9B 100%);
}

.knowledge-card:nth-child(2) {
  background: linear-gradient(120deg, #6B8E7A 80%, #A3B899 100%);
}

.knowledge-card:nth-child(3) {
  background: linear-gradient(120deg, #3C5148 80%, #D4E6D9 100%);
}

.knowledge-card:nth-child(4) {
  background: linear-gradient(120deg, #5D9C7F 80%, #D4E6D9 100%);
}

.knowledge-card:hover {
  transform: translateY(-6px) scale(1.04);
  box-shadow: 0 8px 24px rgba(60, 81, 72, 0.18);
  filter: brightness(1.08);
}
</style>