<template>
  <div class="search-container">
    <!-- 顶部通知栏 -->
    <div class="announcement-bar">
      <div class="container">
        <span class="announcement-text">搜索结果</span>
      </div>
    </div>

    <!-- 主头部 -->
    <header class="main-header">
      <div class="container header-content">
        <div class="logo-area">
          <h1 class="logo" @click="goHome">植多多</h1>
          <p class="slogan">探索植物世界 · 守护绿色家园</p>
        </div>
        <div class="search-area">
          <div class="search-box">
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
      <main>
        <div class="container">

          <div v-if="loading" class="loading">正在搜索...</div>
          <div v-if="offlineNotice" class="offline-banner">离线模式：显示最近一次的第一页缓存结果</div>
          <div v-else-if="error" class="error">{{ error }}</div>
          <div v-else-if="plants.length === 0" class="no-results">
            没有找到相关植被
          </div>
          <div v-else>

            <!-- 植物网格 -->
            <div class="plant-grid">
              <div v-for="(plant, index) in plants" :key="index" class="plant-card" @click="goToPlantDetail(plant)">
                <div class="plant-image">
         <img :src="getSafeImage(plant, index)" :alt="plant.name" loading="lazy"
           @error="(e) => onImageError(e, index)">
                </div>
                <div class="plant-info">
                  <h4>{{ plant.name }}</h4>
                  <p>{{ plant.main_category_name }} · {{ plant.sub_category_name }} · {{ plant.third_category_name }}
                  </p>
                  <div class="plant-tags">
                    <span class="tag">{{ plant.main_category_name }}</span>
                    <span class="tag">{{ plant.sub_category_name }}</span>
                    <span v-if="plant.third_category_name" class="tag">{{ plant.third_category_name }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 底部分页控件 -->
            <div class="pagination-controls bottom">
              <button :disabled="currentPage === 1" @click="changePage(currentPage - 1)" class="pagination-btn">
                上一页
              </button>

              <span class="pagination-info">
                第 {{ currentPage }} 页，共 {{ totalPages }} 页
              </span>

              <button :disabled="currentPage >= totalPages" @click="changePage(currentPage + 1)" class="pagination-btn">
                下一页
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const searchQuery = ref(route.query.q || '')
const plants = ref([])
const loading = ref(false)
const error = ref('')
const offlineNotice = ref(false)
const currentPage = ref(parseInt(route.query.page) || 1)
const totalItems = ref(0)
const totalPages = ref(0)

// 计算总页数
const computedTotalPages = computed(() => {
  return Math.ceil(totalItems.value / 20)
})

// 执行搜索
async function performSearch() {
  if (!searchQuery.value.trim()) return;

  loading.value = true;
  error.value = '';
  offlineNotice.value = false;

  try {
    const apiPath = `/api/plants/search?q=${encodeURIComponent(searchQuery.value)}&page=${currentPage.value}&limit=20`;
    const request = new Request(apiPath, { method: 'GET', credentials: 'same-origin' })
    const response = await fetch(request);

    if (!response.ok) {
      if (response.status === 400) {
        const errorData = await response.json();
        throw new Error(errorData.error || '搜索参数错误');
      }
      throw new Error(`搜索失败，状态码: ${response.status}`);
    }

    const data = await response.json();
    plants.value = data.data || [];
    totalItems.value = data.pagination.total;
    totalPages.value = data.pagination.pages;

    // 仅第一页做写入缓存（和 SW 规则一致）
    if (currentPage.value === 1 && 'caches' in window) {
      try {
        const cache = await caches.open('search-first-page-cache')
        // 将刚刚的响应数据写入缓存，便于离线回退
        const body = JSON.stringify(data)
        const headers = new Headers({ 'Content-Type': 'application/json' })
        const cachedResponse = new Response(body, { headers })
        await cache.put(request, cachedResponse)
      } catch (_) {}
    }

    if (plants.value.length === 0) {
      console.log('未找到匹配的植物');
    } else {
      console.log(`找到 ${plants.value.length} 个匹配的植物`);
    }
  } catch (err) {
    console.error('搜索错误:', err);
    // 离线回退：若是第一页，尝试读缓存
    if (currentPage.value === 1 && 'caches' in window) {
      try {
        const cache = await caches.open('search-first-page-cache')
        const apiPath = `/api/plants/search?q=${encodeURIComponent(searchQuery.value)}&page=1&limit=20`;
        const cached = await cache.match(new Request(apiPath, { method: 'GET', credentials: 'same-origin' }))
        if (cached) {
          const data = await cached.json()
          plants.value = data.data || []
          totalItems.value = data.pagination?.total || plants.value.length
          totalPages.value = data.pagination?.pages || 1
          offlineNotice.value = true
          error.value = ''
        } else {
          error.value = err.message || '搜索失败，请稍后再试';
        }
      } catch (_) {
        error.value = err.message || '搜索失败，请稍后再试';
      }
    } else {
      error.value = err.message || '搜索失败，请稍后再试';
    }
  } finally {
    loading.value = false;
    console.log('搜索完成');
  }
}

// 更改页面
function changePage(page) {
  currentPage.value = page;
  // 更新URL但不导航
  const newUrl = `${window.location.pathname}?q=${encodeURIComponent(searchQuery.value)}&page=${page}`;
  window.history.pushState({ path: newUrl }, '', newUrl);
  performSearch();
}

// 返回首页
function goHome() {
  router.push('/')
}

// 跳转到植物详情页
function goToPlantDetail(plant) {
  if (plant.id) {
    router.push({
      path: '/third',
      query: {
        id: plant.id
      }
    });
  }
}

// 统一稳定占位图（确定性、非随机）
const STABLE_PLACEHOLDER = 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=300&q=80'
function getPlaceholderImage() { return STABLE_PLACEHOLDER }

// 监听路由参数变化
watch(() => route.query, (newQuery) => {
  if (newQuery.q) {
    searchQuery.value = newQuery.q;
    currentPage.value = parseInt(newQuery.page) || 1;
    performSearch();
  }
})

// 初始化
onMounted(() => {
  if (searchQuery.value) {
    performSearch();
  }
})

// 工具：过滤非图片链接
function sanitizeImageUrl(url) {
  if (!url || typeof url !== 'string') return ''
  const u = url.trim()
  if (/\.(glb|gltf)(\?.*)?$/i.test(u)) return ''
  if (/(\.(png|jpg|jpeg|webp|gif|svg))(\?.*)?$/i.test(u)) return u
  if (/unsplash\.com\//i.test(u)) return u
  return ''
}

function getSafeImage(plant, index) {
  const fromCover = sanitizeImageUrl(plant.cover_image_url)
  const fromAr = sanitizeImageUrl(plant.ar_model_url)
  const chosen = fromCover || fromAr
  try { console.debug('[SearchImagePick]', plant?.name, { fromCover, fromAr, chosen: chosen || 'placeholder' }) } catch(_) {}
  return chosen || getPlaceholderImage()
}

function onImageError(e, index) {
  const target = e?.target
  if (!target) return
  if (!target.__fallbackStage) {
    try { console.warn('[SearchImageError:first]', target?.alt, 'src=', target?.src) } catch(_) {}
    target.__fallbackStage = 1
  target.src = getPlaceholderImage()
    return
  }
  if (target.__fallbackStage === 1) {
    try { console.warn('[SearchImageError:second->svg]', target?.alt, 'src=', target?.src) } catch(_) {}
    target.__fallbackStage = 2
    target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Crect width='100%25' height='100%25' fill='%23e8f5e9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial' font-size='24' fill='%234A785E'%3ENo Image%3C/text%3E%3C/svg%3E"
  }
}
</script>

<style>
/* 顶部通知栏 */
.announcement-bar {
  background-color: var(--primary-color);
  color: var(--light-text);
  padding: 8px 0;
  font-size: 14px;
}

.announcement-text {
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px;
}

.logo-area {
  display: flex;
  flex-direction: column;
}

.logo {
  font-size: 32px;
  font-weight: 700;
  color: var(--light-text);
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: all 0.3s ease;
}

.logo:hover {
  transform: scale(1.05);
}

.slogan {
  font-size: 14px;
  opacity: 0.9;
  margin-top: 4px;
}

.search-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 300px;
  max-width: 600px;
  margin: 0 auto;
}

.search-box {
  display: flex;
  width: 100%;
  border-radius: 30px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.search-box input {
  flex: 1;
  padding: 14px 20px;
  border: none;
  font-size: 16px;
  outline: none;
  background: #f1f5f3;
}

.search-btn {
  padding: 0 20px;
  background: var(--secondary-color);
  color: white;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.3s;
}

.search-btn:hover {
  background: #3C5148;
}

.plant-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 20px;
  margin: 30px 0;
}

.loading,
.error,
.no-results {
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

.no-results {
  color: #666;
}

.offline-banner {
  text-align: center;
  background: #fff7e6;
  color: #ad6800;
  border: 1px solid #ffe58f;
  padding: 10px 12px;
  border-radius: 6px;
  margin: 10px 0 0 0;
}

.pagination-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 20px 0;
  gap: 15px;
}

.pagination-controls.bottom {
  margin-top: 40px;
}

.pagination-btn {
  padding: 8px 16px;
  background-color: #4A785E;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.pagination-btn:hover:not(:disabled) {
  background-color: #3C5148;
}

.pagination-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.pagination-info {
  font-size: 14px;
  color: #666;
}

.plant-card {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s, box-shadow 0.3s;
  cursor: pointer;
}

.plant-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
}

.plant-image {
  height: 150px;
  overflow: hidden;
}

.plant-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.plant-card:hover .plant-image img {
  transform: scale(1.05);
}

.plant-info {
  padding: 15px;
}

.plant-info h4 {
  margin: 0 0 8px 0;
  color: #333;
  font-size: 16px;
}

.plant-info p {
  margin: 0 0 10px 0;
  color: #666;
  font-size: 14px;
}

.plant-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag {
  background-color: #e8f5e9;
  color: #4A785E;
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 12px;
}
</style>