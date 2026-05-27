<template>
  <div class="home-container">
    <!-- 顶部通知栏 -->
    <div class="announcement-bar">
      <div class="container">
         <span class="announcement-text">{{ currentNotice }}</span>
      </div>
    </div>

    <!-- 主头部 -->
    <header class="main-header">
      <div class="container header-content">
        <div class="logo-area">
          <h1 class="logo">植多多</h1>
          <p class="slogan">探索植物世界 · 守护绿色家园</p>
        </div>

        <div class="search-area">
          <div class="search-box suggest-host">
            <input v-model="search" type="text" placeholder="搜索植物名称/类别/关键词..." @keyup.enter="onSearch" @input="onSearchInput" @focus="onSearchInput" @blur="onInputBlur">
            <button class="search-btn" @click="onSearch">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
            <!-- 搜索联想下拉 -->
            <ul v-if="showSuggest" class="suggest-dropdown" @mousedown.prevent>
              <li v-for="(item, idx) in suggestions" :key="idx" @mousedown.prevent="selectSuggestion(item)">
                <span class="sug-title">{{ item.name }}</span>
                <span class="sug-meta">{{ item.main_category_name }} · {{ item.sub_category_name }}</span>
              </li>
              <li v-if="suggestions.length === 0" class="sug-empty">无匹配结果</li>
            </ul>
          </div>
        </div>
      </div>
    </header>

    <!-- 主导航 -->
    <nav class="main-nav">
      <div class="container no-padding">
        <div class="nav-flex">
        <ul class="nav-list">
          <li v-for="(cat, index) in categories" :key="index" @mouseenter="showSubMenu(index)"
            @mouseleave="hideSubMenu(index)" :data-id="mainCategories[index]?.id">
            <a href="#" @click.prevent="onCategory(cat, index, mainCategories[index]?.id)"
              :class="{ active: activeCategory === index }">
              {{ cat }}
            </a>
            <!-- 二级菜单 -->
            <transition name="fade">
              <ul v-if="activeSubMenu === index" class="sub-menu">
                <li v-for="(subItem, subIndex) in subMenus[index]" :key="subIndex">
                  <router-link
                    :to="{ name: 'Second', params: { category: cat, subCategory: subItem.name }, query: { subCategoryId: subItem.id } }">
                    {{ subItem.name }}
                  </router-link>
                </li>
              </ul>
            </transition>
          </li>
        </ul>
        <RecentViewedBar class="recent-in-nav" :dark="true" :max-items="2" />
        </div>
      </div>
    </nav>

    <!-- 主要内容区 -->
    <main class="main-content">
      <div class="container">
        <!-- 主轮播区 -->
        <section class="hero-section">
          <div class="hero-carousel" @mouseenter="hover = true" @mouseleave="hover = false">
            <swiper :modules="[Pagination, Autoplay]" :slides-per-view="1" :loop="true"
              :autoplay="{ delay: 5000, disableOnInteraction: false }" :pagination="{ clickable: true }"
              @slideChange="onSlideChange" @swiper="onSwiper">
              <swiper-slide v-for="(item, index) in carouselItems" :key="index">
                <div class="carousel-item" @click="handleCarouselClick(item.link)">
                  <img :src="item.img" :alt="item.title" class="carousel-image">
                  <div class="carousel-content">
                    <h2 class="carousel-title">{{ item.title }}</h2>
                  </div>
                </div>
              </swiper-slide>
            </swiper>

            <!-- 毛玻璃区域 -->
            <div class="swiper-glass" :class="{ 'swiper-glass-hover': hover }">
              <div class="glass-thumbs">
                <div v-for="(item, idx) in carouselItems" :key="idx" class="glass-thumb"
                  :class="{ active: idx === activeIndex }" @mouseenter="handleThumbHover(idx)">
                  <img :src="item.img" />
                  <div class="thumb-title">{{ item.title }}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 植物分类展示区 - 四行布局 -->
        <section class="plant-categories">
          <div v-for="(row, index) in plantRows" :key="index" class="category-row">
            <h3 class="category-title">
              <span>{{ row.title }}</span>
              <router-link
                :to="{ name: 'Second', params: { category: categories[activeCategory], subCategory: row.title }, query: { subCategoryId: row.id } }"
                class="view-more">
                查看更多 &raquo;
              </router-link>
            </h3>
            <div class="plant-scroller">
              <div class="plant-scroll-container" ref="scrollContainers" @mouseenter="pauseScroll(index)"
                @mouseleave="resumeScroll(index)">
                <div class="plant-list" :style="{ width: row.listWidth }">
                  <a v-for="(plant, plantIndex) in uniquePlants(row.plants)" :key="plantIndex" href="#"
                    class="plant-card" @click.prevent="goToPlantDetail(plant.id)" @mouseenter="pauseScroll(index)"
                    @mouseleave="resumeScroll(index)">
                    <div class="plant-image">
                      <img :src="getSafeImage(plant, plantIndex)" :alt="plant.name"
                        loading="lazy" @error="(e) => onImageError(e, plantIndex)">
                      <div class="plant-overlay">
                        <span>查看详情</span>
                      </div>
                    </div>
                    <div class="plant-info">
                      <h4>{{ plant.name }}</h4>
                      <p>{{ plant.sub_category_name || '未分类' }}</p>
                    </div>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 资讯区 -->
        <section class="info-section">
          <div class="video-container">
            <div class="section-header">
              <h3>植物科普视频</h3>
            </div>
            <div class="video-wrapper">
              <video controls :poster="videoPoster">
                <source :src="videoUrl" type="video/mp4">
                您的浏览器不支持 video 标签。
              </video>
              <div class="video-info">
                <h4>神奇的植物世界</h4>
                <p>探索植物如何适应环境并与生态系统互动</p>
              </div>
            </div>
          </div>

          <div class="news-container">
            <div class="section-header">
              <h3>新闻速览</h3>
              <a href="#" class="section-more">更多新闻 &raquo;</a>
            </div>
            <div class="news-viewport" ref="newsViewport" @mouseenter="pauseNewsScroll" @mouseleave="resumeNewsScroll">
              <ul class="news-list" :style="newsListStyle" @transitionend="onNewsTransitionEnd">
                <li v-for="(item, idx) in newsScrollDisplay" :key="item.id + '-' + idx" class="news-item">
                  <a :href="item.url" target="_blank">
                    <div class="news-date">{{ formatDate(item.publish_time || item.created_at) }}</div>
                    <div class="news-title">
                      <strong>{{ item.title }}</strong>
                    </div>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>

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
            <li><a href="#" target="_blank" class="footer-link">植物数据库</a></li>
            <li><a href="https://www.mee.gov.cn/ywdt/hjywnews/202401/t20240118_1064111.shtml" target="_blank"
                class="footer-link">保护战略与行动计划</a></li>
            <li><a href="http://ib.cas.cn/" target="_blank" class="footer-link">中国科学院植物研究所</a></li>
            <li><a href="https://www.cvh.ac.cn/species/taxon_tree.php" target="_blank"
                class="footer-link">《中国植物物种名录2025版》</a></li>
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

    <!-- AI 对话框（右下角） -->
    <div v-if="aiOpen" class="ai-chat-overlay" @click="closeAi" aria-hidden="true"></div>
    <section
      v-if="aiOpen"
      class="ai-chat-panel"
      role="dialog"
      aria-label="AI 问答/养护建议"
    >
      <header class="ai-chat-header">
        <div class="ai-chat-title">
          <span class="ai-dot" aria-hidden="true"></span>
          <span>AI 养护助手</span>
          <span v-if="aiLoading" class="ai-loading-pill">
            <span class="ai-spinner" aria-hidden="true"></span>
            <span>生成中</span>
          </span>
        </div>
        <button class="ai-chat-close" type="button" @click="closeAi" aria-label="关闭">
          ×
        </button>
      </header>

      <div ref="aiScrollRef" class="ai-chat-body">
        <div
          v-for="m in aiMessages"
          :key="m.id"
          class="ai-msg"
          :class="m.role === 'user' ? 'is-user' : 'is-assistant'"
        >
          <div class="ai-bubble">
            <div class="ai-bubble-text">{{ m.content }}</div>
          </div>
        </div>

        <div v-if="aiError" class="ai-error">
          {{ aiError }}
        </div>
      </div>

      <footer class="ai-chat-footer">
        <textarea
          v-model="aiInput"
          ref="aiInputRef"
          class="ai-input"
          rows="2"
          placeholder="输入问题，例如：绿萝叶子发黄怎么办？"
          :disabled="aiLoading"
          @keydown="onAiKeydown"
        ></textarea>
        <button class="ai-send" type="button" :disabled="aiLoading || !aiInputTrimmed" @click="sendAi">
          发送
        </button>
      </footer>
    </section>

    <!-- 右下角 AI 悬浮球 -->
    <button
      class="ai-fab"
      type="button"
      :aria-busy="aiLoading ? 'true' : 'false'"
      aria-label="AI 问答/养护建议"
      title="AI 问答/养护建议"
      @click="toggleAi"
    >
      <span v-if="!aiOpen">AI</span>
      <span v-else>×</span>
    </button>
  </div>
</template>

<script setup>
// 导入Vue相关功能
import { ref, onMounted, onBeforeUnmount, computed, nextTick, watch } from 'vue'
import axios from 'axios'

// 导入Swiper组件和模块
import { Swiper, SwiperSlide } from 'swiper/vue'
import { Pagination, Autoplay } from 'swiper/modules'
// 导入Swiper样式
import 'swiper/css'
import 'swiper/css/pagination'
import { useRouter } from 'vue-router'
import RecentViewedBar from '@/components/RecentViewedBar.vue'

//导入轮播图
import 轮播图1 from '@/assets/轮播图1.jpg'
import 轮播图2 from '@/assets/轮播图2.jpg'
import 轮播图3 from '@/assets/轮播图3.jpg'

// 数据定义部分

// 顶部公告内容
const notices = ref([
  '最新公告：2025年全国植物普查工作已启动，欢迎各界人士参与植物保护志愿者活动。',
  '新品上线：热带雨林植物图鉴现已上线，包含200+种珍稀植物资料！',
  '活动预告：本周六植物园免费开放日，特邀植物学家现场讲解。',
  '研究进展：我平台与中科院合作的高山植物适应性研究取得重大突破。'
])
// 当前显示的公告
const currentNotice = ref('')
// 当前公告索引
const currentNoticeIndex = ref(0)

// 搜索框内容
const search = ref('')
// 搜索联想
const suggestions = ref([])
const showSuggest = ref(false)
let suggestTimer = null
// 当前激活的导航项索引
const activeCategory = ref(0)
// 当前显示的二级菜单索引
const activeSubMenu = ref(null)
// 鼠标是否悬停在轮播图上
const hover = ref(false)

// AI 悬浮球 + 对话框
const aiOpen = ref(false)
const aiLoading = ref(false)
const aiInput = ref('')
const aiError = ref('')
const aiScrollRef = ref(null)
const aiInputRef = ref(null)
const aiMessages = ref([])

const aiInputTrimmed = computed(() => String(aiInput.value || '').trim())

function ensureAiWelcome() {
  if (aiMessages.value.length > 0) return
  aiMessages.value = [
    {
      id: 'w-' + Date.now(),
      role: 'assistant',
      content: '你好，我是植多多 AI 养护助手。你可以描述植物品种、环境（光照/通风/浇水频率）和症状，我会给出可执行的建议。'
    }
  ]
}

function scrollAiToBottom() {
  nextTick(() => {
    try {
      const el = aiScrollRef.value
      if (el) el.scrollTop = el.scrollHeight
    } catch (_) {}
  })
}

function openAi() {
  aiOpen.value = true
  aiError.value = ''
  ensureAiWelcome()
  scrollAiToBottom()
  nextTick(() => {
    try { aiInputRef.value && aiInputRef.value.focus && aiInputRef.value.focus() } catch (_) {}
  })
}

function closeAi() {
  aiOpen.value = false
  aiError.value = ''
}

function toggleAi() {
  if (aiOpen.value) closeAi()
  else openAi()
}

function onAiKeydown(e) {
  // Shift+Enter：换行；Enter：发送
  if (!e || e.key !== 'Enter') return
  if (e.shiftKey) return
  e.preventDefault()
  sendAi()
}

function stripMarkdown(input) {
  if (input == null) return ''
  let text = String(input)

  // 标准化换行
  text = text.replace(/\r\n/g, '\n')

  // 去除代码块围栏，但保留代码内容
  text = text.replace(/```[\t ]*([\w-]+)?[\t ]*\n([\s\S]*?)```/g, (m, lang, code) => {
    return String(code || '').trimEnd()
  })

  // 去除行内代码标记
  text = text.replace(/`([^`]+)`/g, '$1')

  // 图片、链接
  text = text.replace(/!\[([^\]]*)\]\([^\)]*\)/g, '$1')
  text = text.replace(/\[([^\]]+)\]\([^\)]*\)/g, '$1')

  // 标题、引用
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '')
  text = text.replace(/^\s{0,3}>\s?/gm, '')

  // 列表符号
  text = text.replace(/^\s*[-*+]\s+/gm, '')
  text = text.replace(/^\s*\d+\.\s+/gm, '')

  // 粗体/斜体/删除线（简单去标记）
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1')
  text = text.replace(/__([^_]+)__/g, '$1')
  text = text.replace(/\*([^*]+)\*/g, '$1')
  text = text.replace(/_([^_]+)_/g, '$1')
  text = text.replace(/~~([^~]+)~~/g, '$1')

  // 分割线
  text = text.replace(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/gm, '')

  // 清理多余空行（保留段落感）
  text = text.replace(/\n{3,}/g, '\n\n').trim()
  return text
}

async function sendAi() {
  if (aiLoading.value) return
  const text = aiInputTrimmed.value
  if (!text) return

  aiError.value = ''
  aiInput.value = ''

  aiMessages.value.push({
    id: 'u-' + Date.now() + '-' + Math.random().toString(16).slice(2),
    role: 'user',
    content: text
  })
  scrollAiToBottom()

  aiLoading.value = true
  try {
    const resp = await axios.post('/api/ai/deepseek/chat', { userInput: text })
    const data = resp?.data || {}
    if (data.success && data.content) {
      aiMessages.value.push({
        id: 'a-' + Date.now() + '-' + Math.random().toString(16).slice(2),
        role: 'assistant',
        content: stripMarkdown(data.content)
      })
    } else {
      aiError.value = data.error || 'AI 返回异常'
    }
  } catch (e) {
    aiError.value = e?.response?.data?.error || e?.message || '请求失败'
  } finally {
    aiLoading.value = false
    scrollAiToBottom()
  }
}

// 导航分类数组 - 从API获取
const categories = ref([])
const mainCategories = ref([]) // 存储完整的主分类数据

// 二级菜单数组 - 从API获取
const subMenus = ref([])

// 植物数据
const plantsData = ref([])

// 轮播图数据
const carouselItems = [
  {
    img: 轮播图2,
    title: '热带雨林植物多样性研究',
    link: 'https://www.plant-ecology.com/article/2023/1005-264X/1005-264X-47-4-447.shtml'
  },
  {
    img: 轮播图3,
    title: '高山植物适应极端环境研究',
    link: 'http://jtsb.ijournals.cn/html/2025/3/4884.htm'
  },
  {
    img: 轮播图1,
    title: '城市绿化植物优选指南',
    link: 'https://www.zhongshuren.com/archives/234'
  }
]

// 轮播图点击处理
function handleCarouselClick(link) {
  if (link && link !== '#') {
    // 如果是外部链接
    if (link.startsWith('http')) {
      window.open(link, '_blank');
    } else {
      // 如果是内部路由
      router.push(link);
    }
  }
}

// plant-categories 区域根据当前激活的一级分类动态展示对应的二级菜单项
// 统一稳定占位图（确定性、非随机）
const STABLE_PLACEHOLDER = 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=300&q=80'

const plantRows = computed(() => {
  const subList = subMenus.value[activeCategory.value] || [];

  console.log('当前主分类ID:', mainCategories.value[activeCategory.value]?.id);
  console.log('当前子分类列表:', subList);

  // 当前选中的主分类ID
  const currentMainCategoryId = mainCategories.value[activeCategory.value]?.id;

  return subList.map((subMenu, subIdx) => {
    // 过滤出属于当前子分类的植物
    const subCategoryPlants = plantsData.value.filter(
      plant => plant.sub_category_id === subMenu.id
    );

    console.log(`子分类 ${subMenu.name} 的植物:`, subCategoryPlants);

    return {
      id: subMenu.id,
      title: subMenu.name,
      plants: subCategoryPlants,
      listWidth: `${Math.max(subCategoryPlants.length, 1) * 235}px`,
      scrollSpeed: 1 + (subIdx * 0.1)
    };
  });
});


// 公告轮换函数
function rotateNotice() {
  currentNotice.value = notices.value[currentNoticeIndex.value]
  currentNoticeIndex.value = (currentNoticeIndex.value + 1) % notices.value.length
}




// 在加载植物数据的函数中
const loadPlantsData = async () => {
  try {
    const currentMainCategoryId = mainCategories.value[activeCategory.value]?.id;
    const subList = subMenus.value[activeCategory.value] || [];

    // 清空现有数据
    plantsData.value = [];

    // 为每个子分类加载数据
    for (const subCategory of subList) {
      try {
        const response = await axios.get('/api/plants', {
          params: {
            mainCategoryId: currentMainCategoryId,
            subCategoryId: subCategory.id,
            limit: 100 // 根据需要调整
          }
        });

        if (response.data && response.data.data) {
          // 为每个植物添加子分类信息
          const plantsWithSubCategory = response.data.data.map(plant => ({
            ...plant,
            sub_category_name: subCategory.name
          }));

          plantsData.value = [...plantsData.value, ...plantsWithSubCategory];
          console.log(`加载子分类 ${subCategory.name} 的数据:`, plantsWithSubCategory);
        }
      } catch (error) {
        console.error(`加载子分类 ${subCategory.name} 数据失败:`, error);
      }
    }
  } catch (error) {
    console.error('加载植物数据失败:', error);
  }
};



// 视频URL和封面图
const videoUrl = 'https://www.w3schools.com/html/mov_bbb.mp4'
const videoPoster = 'https://images.unsplash.com/photo-1490730141103-6cac27aaab94?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1200&q=80'

//新闻列表
const newsList = ref([]);
const newsViewport = ref(null);
const newsItemHeight = ref(60); // 默认行高，后续测量
// 连续平滑滚动
const newsOffset = ref(0); // 像素偏移
const newsSpeed = ref(30); // px/s 可调
let newsRafId = null;
let newsLastTs = 0;

// 构造无限滚动的数据（重复一遍）
const newsScrollDisplay = computed(() => {
  return Array.isArray(newsList.value) && newsList.value.length
    ? newsList.value.concat(newsList.value)
    : []
});

const newsListStyle = computed(() => {
  return {
    transform: `translateY(-${newsOffset.value}px)`,
    transition: 'none'
  }
});

async function loadNews() {
  try {
    const res = await axios.get('/api/news/latest');
    if (res.data && Array.isArray(res.data.data)) {
      newsList.value = res.data.data.map(item => ({
        ...item,
        // 确保日期格式正确
        publish_time: item.publish_time || '',
        // 不再使用display_date，因为我们有完整的日期格式
      }));
      nextTick(() => {
        measureNewsItem();
        startNewsScroll();
      })
    }
  } catch (e) {
    console.error('加载新闻失败:', e);
    newsList.value = []; // 设置为空数组避免渲染错误
  }
}

function measureNewsItem() {
  try {
    const vp = newsViewport.value;
    if (!vp) return;
    const first = vp.querySelector('.news-item');
    const h = first ? first.getBoundingClientRect().height : 0;
    if (h > 0) newsItemHeight.value = Math.round(h);
  } catch (_) {}
}

function startNewsScroll() {
  stopNewsScroll();
  if (!newsList.value.length) return;
  newsLastTs = 0;
  const tick = (ts) => {
    if (!newsLastTs) newsLastTs = ts;
    const dt = (ts - newsLastTs) / 1000; // 秒
    newsLastTs = ts;
    // 累加偏移
    newsOffset.value += newsSpeed.value * dt;
    // 达到原始总高度则无缝回绕
    const total = newsList.value.length * newsItemHeight.value;
    if (total > 0 && newsOffset.value >= total) {
      newsOffset.value = newsOffset.value - total;
    }
    newsRafId = requestAnimationFrame(tick);
  };
  newsRafId = requestAnimationFrame(tick);
}

function stopNewsScroll() {
  if (newsRafId) cancelAnimationFrame(newsRafId);
  newsRafId = null;
}

function pauseNewsScroll() { stopNewsScroll(); }
function resumeNewsScroll() { startNewsScroll(); }
function onNewsTransitionEnd() { /* 连续滚动模式无需处理 */ }


// 在现有代码中添加去重函数
function uniquePlants(plants) {
  const seen = new Set();
  return plants.filter(plant => {
    // 根据ID去重
    if (seen.has(plant.id)) {
      return false;
    }
    seen.add(plant.id);
    return true;
  });
}


// 加载主分类数据
async function loadMainCategories() {
  try {
    const res = await axios.get('/api/categories/main');
    if (res.data && Array.isArray(res.data)) {
      mainCategories.value = res.data;
      categories.value = res.data.map(cat => cat.name);
      // 初始化子菜单数组
      subMenus.value = new Array(res.data.length).fill([]);
      console.log('加载的主分类数据:', mainCategories.value);

      // 预加载所有主分类的二级菜单
      await preloadAllSubCategories();

      // 加载第一个分类的植物数据
      if (res.data.length > 0) {
        await loadPlantsData();
      }
    }
  } catch (e) {
    console.error('加载主分类失败:', e);
  }
}


//预加载所有二级分类
async function preloadAllSubCategories() {
  try {
    // 使用Promise.all并发加载所有二级菜单
    const subCategoryPromises = mainCategories.value.map((category, index) =>
      loadSubCategories(index)
    );

    await Promise.all(subCategoryPromises);
    console.log('所有二级菜单预加载完成');
  } catch (e) {
    console.error('预加载二级菜单失败:', e);
  }
}

// 加载子分类数据
async function loadSubCategories(categoryIndex) {
  try {
    const mainCategoryId = mainCategories.value[categoryIndex]?.id;
    if (!mainCategoryId) return;

    const res = await axios.get(`/api/categories/sub/${mainCategoryId}`);
    if (res.data && Array.isArray(res.data)) {
      // 更新对应位置的子菜单
      subMenus.value[categoryIndex] = res.data;
      console.log(`主分类 ${mainCategories.value[categoryIndex].name} 的子分类:`, res.data);
    }
  } catch (e) {
    console.error(`加载子分类 ${categoryIndex} 失败:`, e);
  }
}




// 添加占位图获取方法
function getPlaceholderImage() { return STABLE_PLACEHOLDER }

// 过滤非图片链接
function sanitizeImageUrl(url) {
  if (!url || typeof url !== 'string') return ''
  const u = url.trim()
  if (/\.(glb|gltf)(\?.*)?$/i.test(u)) return ''
  if (/(\.(png|jpg|jpeg|webp|gif|svg))(\?.*)?$/i.test(u)) return u
  if (/unsplash\.com\//i.test(u)) return u
  return ''
}

function getSafeImage(plant, index) {
  const cover = sanitizeImageUrl(plant.cover_image_url)
  const ar = sanitizeImageUrl(plant.ar_model_url)
  const chosen = cover || ar
  try { console.debug('[HomeImagePick]', plant?.name, { cover, ar, chosen: chosen || 'placeholder' }) } catch(_) {}
  return chosen || getPlaceholderImage()
}

function onImageError(e, index) {
  const target = e?.target
  if (!target) return
  if (!target.__fallbackStage) {
    try { console.warn('[HomeImageError:first]', target?.alt, 'src=', target?.src) } catch(_) {}
    target.__fallbackStage = 1
  target.src = getPlaceholderImage()
    return
  }
  if (target.__fallbackStage === 1) {
    try { console.warn('[HomeImageError:second->svg]', target?.alt, 'src=', target?.src) } catch(_) {}
    target.__fallbackStage = 2
    target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Crect width='100%25' height='100%25' fill='%23e8f5e9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial' font-size='24' fill='%234A785E'%3ENo Image%3C/text%3E%3C/svg%3E"
  }
}


// 添加路由
const router = useRouter();

// 分类导航点击处理
async function onCategory(cat, index, mainCategoryId) {
  activeCategory.value = index;
  if (mainCategoryId) {
    await loadSubCategories(index);
    await loadPlantsData(); // 改为调用 loadPlantsData
  }
}

// 添加跳转到植物详情页的函数
function goToPlantDetail(plantId) {
  if (plantId) {
    router.push({
      name: 'plantDetail',
      params: { id: plantId }
    });
  }
}



// 辅助函数保持不变
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  // 返回格式：年/月/日
  return `${d.getFullYear()}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}`;
}

// 统一初始化入口与清理逻辑
let noticeTimer = null

onMounted(async () => {
  await loadNews();
  await loadMainCategories();
  // 初始化公告并启动轮播
  rotateNotice()
  noticeTimer = setInterval(rotateNotice, 5000)
  // 响应式：窗口改变时重新测量新闻项高度
  window.addEventListener('resize', measureNewsItem)
})

onBeforeUnmount(() => {
  // 清理公告轮播
  if (noticeTimer) {
    clearInterval(noticeTimer)
    noticeTimer = null
  }
  // 停止所有滚动动画帧
  try {
    scrollIntervals.value.forEach(id => id && cancelAnimationFrame(id))
  } catch (_) {}
  scrollIntervals.value = []
  stopNewsScroll()
  window.removeEventListener('resize', measureNewsItem)
})

// 轮播图逻辑
const activeIndex = ref(0)  // 当前激活的轮播图索引
let swiperInstance = null  // Swiper实例

// Swiper初始化回调
function onSwiper(swiper) {
  swiperInstance = swiper
}

// 轮播图切换回调
function onSlideChange(swiper) {
  activeIndex.value = swiper.realIndex
}

// 缩略图悬停处理
function handleThumbHover(idx) {
  activeIndex.value = idx
  if (swiperInstance) {
    swiperInstance.slideToLoop(idx)
  }
}

// 显示二级菜单
function showSubMenu(index) {
  activeSubMenu.value = index
}

// 隐藏二级菜单
function hideSubMenu() {
  activeSubMenu.value = null
}


// 自动滚动植物卡片
const scrollContainers = ref([])
const scrollIntervals = ref([])  // 存储滚动定时器

// 初始化滚动
function initScroll() {
  // 清除所有现有的滚动间隔
  scrollIntervals.value.forEach(interval => {
    if (interval) cancelAnimationFrame(interval);
  });
  scrollIntervals.value = [];

  // 为每一行启动滚动
  plantRows.value.forEach((row, index) => {
    startScroll(index);
  });
}

// 检查是否需要显示滚动提示
function showScrollHint(index) {
  if (!scrollContainers.value[index]) return false
  const container = scrollContainers.value[index]
  return container.scrollWidth > container.clientWidth
}

// 使用requestAnimationFrame实现更平滑的滚动
function startScroll(index) {
  if (scrollIntervals.value[index]) return;

  const container = scrollContainers.value[index];
  if (!container) return;

  let lastTime = 0;
  const speed = plantRows.value[index].scrollSpeed || 1;

  const scroll = (timestamp) => {
    if (!lastTime) lastTime = timestamp;
    const delta = timestamp - lastTime;
    lastTime = timestamp;

    container.scrollLeft += speed * (delta / 16); // 标准化速度

    // 重置位置实现无缝滚动
    if (container.scrollLeft >= container.scrollWidth / 2) {
      container.scrollLeft = 0;
    }

    scrollIntervals.value[index] = requestAnimationFrame(scroll);
  };

  scrollIntervals.value[index] = requestAnimationFrame(scroll);
}

// 暂停滚动
function pauseScroll(index) {
  cancelAnimationFrame(scrollIntervals.value[index]);
  scrollIntervals.value[index] = null;
}

// 恢复滚动
function resumeScroll(index) {
  if (!scrollIntervals.value[index]) {
    startScroll(index);
  }
}

// 搜索功能
function onSearch() {
  if (search.value.trim()) {
    router.push({
      path: '/search',
      query: { q: search.value }
    });
  }
  showSuggest.value = false
}

// 输入联想 - 300ms 防抖
async function onSearchInput() {
  const q = search.value.trim()
  if (suggestTimer) clearTimeout(suggestTimer)
  if (!q) { suggestions.value = []; showSuggest.value = false; return }
  suggestTimer = setTimeout(async () => {
    try {
      const resp = await fetch(`/api/plants/search?q=${encodeURIComponent(q)}&limit=5&page=1`)
      if (!resp.ok) throw new Error('suggest failed')
      const data = await resp.json()
      suggestions.value = (data?.data || []).slice(0, 5)
      showSuggest.value = true
    } catch (_) {
      suggestions.value = []
      showSuggest.value = false
    }
  }, 300)
}

function selectSuggestion(item) {
  if (!item) return
  // 跳到详情页
  if (item.id) {
    router.push({ name: 'plantDetail', params: { id: item.id } })
  } else {
    search.value = item.name
    onSearch()
  }
  showSuggest.value = false
}

function onInputBlur() {
  // 延迟关闭，给 mousedown-select 留时间执行
  setTimeout(() => { showSuggest.value = false }, 120)
}
// 监听plantRows变化，重新初始化滚动
watch(plantRows, () => {
  nextTick(() => {
    initScroll();
  });
});

// 当路由离开该页面时，清理滚动动画
onBeforeUnmount(() => {
  try {
    scrollIntervals.value.forEach(id => id && cancelAnimationFrame(id))
  } catch (_) {}
  scrollIntervals.value = []
})
</script>

<style>
/* 导入Swiper基础样式 */
@import 'swiper/css';
@import 'swiper/css/pagination';

/* 定义CSS变量 */
:root {
  --primary-color: #4A785E;
  /* 主色调 - 森林绿 */
  --primary-light: #9BCC9B;
  /* 浅绿色 */
  --primary-lighter: #D4E6D9;
  /* 更浅的绿色 */
  --primary-dark: #3C5148;
  /* 深绿色 */
  --secondary-color: #6B8E7A;
  /* 强调色 */
  --accent-color: #A3B899;
  /* 辅助色 */
  --text-color: #333333;
  /* 主要文字颜色 */
  --text-secondary: #6B8E7A;
  /* 次要文字颜色 */
  --light-text: #FFFFFF;
  /* 白色文字 */
  --bg-gradient-start: #4A785E;
  /* 背景渐变起始色 */
  --bg-gradient-mid: #9BCC9B;
  /* 背景渐变中间色 */
  --bg-gradient-end: #D4E6D9;
  /* 背景渐变结束色 */
  --card-bg: rgba(255, 255, 255, 0.9);
  /* 卡片背景色 - 半透明白色 */
  --border-color: rgba(106, 142, 122, 0.2);
  /* 边框颜色 */
  --shadow: 0 4px 12px rgba(60, 81, 72, 0.1);
  /* 常规阴影 */
  --shadow-hover: 0 8px 20px rgba(60, 81, 72, 0.15);
  /* 悬停阴影 */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
}

/* AI 悬浮球 */
.ai-fab {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 999;
  width: 56px;
  height: 56px;
  border-radius: 9999px;
  border: 1px solid var(--border-color);
  background: var(--primary-color);
  color: var(--light-text);
  box-shadow: var(--shadow-hover);
  cursor: pointer;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.ai-fab:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.ai-chat-overlay {
  position: fixed;
  inset: 0;
  z-index: 998;
  background: rgba(0, 0, 0, 0.25);
}

.ai-chat-panel {
  position: fixed;
  right: 18px;
  bottom: 86px;
  z-index: 999;
  width: min(360px, calc(100vw - 36px));
  height: min(520px, calc(100vh - 140px));
  display: flex;
  flex-direction: column;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-hover);
  overflow: hidden;
}

.ai-chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 12px;
  background: linear-gradient(135deg, var(--primary-color), var(--secondary-color));
  color: var(--light-text);
}

.ai-chat-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.ai-dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background: var(--primary-light);
}

.ai-chat-close {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.12);
  color: var(--light-text);
  cursor: pointer;
  font-size: 20px;
  line-height: 1;
}

.ai-loading-pill {
  margin-left: 6px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(255, 255, 255, 0.12);
  font-weight: 600;
  font-size: 12px;
}

.ai-spinner {
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: rgba(255, 255, 255, 0.95);
  animation: aiSpin 0.9s linear infinite;
}

@keyframes aiSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.ai-chat-body {
  flex: 1;
  padding: 12px;
  overflow: auto;
}

.ai-msg {
  display: flex;
  margin-bottom: 10px;
}

.ai-msg.is-user {
  justify-content: flex-end;
}

.ai-bubble {
  max-width: 85%;
  border: 1px solid var(--border-color);
  border-radius: 14px;
  padding: 10px 12px;
  box-shadow: var(--shadow);
}

.ai-msg.is-user .ai-bubble {
  background: var(--primary-lighter);
  color: var(--text-color);
}

.ai-msg.is-assistant .ai-bubble {
  background: rgba(255, 255, 255, 0.95);
  color: var(--text-color);
}

.ai-bubble-text {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.55;
}

.ai-error {
  margin-top: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  background: rgba(255, 255, 255, 0.8);
  color: var(--primary-dark);
  font-weight: 600;
}

.ai-chat-footer {
  display: flex;
  gap: 10px;
  padding: 12px;
  border-top: 1px solid var(--border-color);
  background: rgba(255, 255, 255, 0.85);
}

.ai-input {
  flex: 1;
  resize: none;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  padding: 10px 10px;
  font-size: 14px;
  outline: none;
  background: rgba(255, 255, 255, 0.95);
}

.ai-input:disabled {
  opacity: 0.85;
}

.ai-send {
  width: 74px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
  background: var(--primary-color);
  color: var(--light-text);
  font-weight: 700;
  cursor: pointer;
}

.ai-send:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 基础样式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

/* 全局body样式 */
body {
  margin: 0;
  padding: 0;
  width: 100%;
  min-height: 100vh;
  background: linear-gradient(-45deg,
      #3A6B54,
      /* 更深的森林绿 */
      #7BBF6A,
      /* 明亮的青绿色 */
      #D4E6D9,
      /* 淡绿色 */
      #5D9C7F,
      /* 中等蓝绿色 */
      #3A6B54
      /* 循环回深绿色 */
    );
  background-size: 400% 400%;
  animation: gradientBG 12s ease infinite;
  font-family: 'Segoe UI', sans-serif;
}

@keyframes gradientBG {
  0% {
    background-position: 0% 50%;
    background-size: 400% 400%;
  }

  50% {
    background-position: 100% 50%;
    background-size: 200% 200%;
    /* 中途缩小增强流动感 */
  }

  100% {
    background-position: 0% 50%;
    background-size: 400% 400%;
  }
}

/* 容器样式 */
.container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.no-padding {
  padding: 0 !important;
}

/* 链接样式 */
a {
  text-decoration: none;
  color: inherit;
  transition: color 0.2s ease;
}

a:hover {
  color: var(--primary-light);
}

/* 图片样式 */
img {
  max-width: 100%;
  height: auto;
  display: block;
}

/* 公告栏样式 */
.announcement-bar {
  background-color: var(--primary-dark);
  color: var(--light-text);
  padding: 8px 0;
  font-size: 14px;
  position: relative;
  overflow: hidden;
  width: 100vw;
  margin-left: calc(-50vw + 50%);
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
  white-space: nowrap;
  animation: scrollText 20s linear infinite;
}

@keyframes scrollText {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(-100%);
  }
}

/* 主头部样式 */
.main-header {
  background: transparent;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 2px 20px rgba(60, 81, 72, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
  padding: 15px 0;
  width: 100%;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
}

.logo-area {
  min-width: 200px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.logo {
  font-size: 28px;
  font-weight: 700;
  color: var(--light-text);
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  position: relative;
  display: inline-block;
}

.logo::after {
  content: "";
  position: absolute;
  bottom: -5px;
  left: 0;
  width: 100%;
  height: 2px;
  background: var(--light-text);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.3s ease;
}

.logo:hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.slogan {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  white-space: nowrap;
}

/* 搜索区域样式 */
.search-area {
  flex: 1;
  min-width: 300px;
  max-width: 600px;
}

.search-box {
  display: flex;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(106, 142, 122, 0.3);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow);
  width: 100%;
  transition: all 0.3s ease;
}

.suggest-host { position: relative; overflow: visible; z-index: 30; }

.search-box:focus-within {
  border-color: var(--primary-light);
  box-shadow: 0 0 0 2px rgba(107, 142, 122, 0.2);
}

.search-box input {
  flex: 1;
  min-width: 150px;
  padding: 10px 15px;
  border: none;
  outline: none;
  font-size: 16px;
  background: transparent;
}

.search-btn {
  background-color: var(--primary-color);
  color: white;
  border: none;
  padding: 0 20px;
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  border-radius: 10%;
}

.search-btn:hover {
  background-color: var(--primary-dark);
  box-shadow: 0 4px 8px rgba(60, 81, 72, 0.2);
}

/* 搜索联想下拉 */
.suggest-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  background: #fff;
  border: 1px solid rgba(106, 142, 122, 0.2);
  border-radius: 10px;
  box-shadow: 0 8px 20px rgba(60, 81, 72, 0.12);
  list-style: none;
  padding: 6px 0;
  z-index: 2000;
  max-height: 300px;
  overflow: auto;
}
.suggest-dropdown li {
  padding: 10px 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
}
.suggest-dropdown li:hover {
  background: #F1F8E9;
}
.sug-title { color: #2f4f4f; font-weight: 600; }
.sug-meta { color: #6B8E7A; font-size: 12px; }
.sug-empty { color: #999; cursor: default; }

/* 主导航样式 */
.main-nav {
  background: linear-gradient(to right, rgba(60, 81, 72, 0.9), rgba(74, 120, 94, 0.9));
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  position: relative;
  z-index: 90;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
  border-radius: 16px;
}

.nav-flex {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
}

.recent-in-nav { flex-shrink: 0; max-width: 45%; }

.nav-list {
  display: flex;
  justify-content: flex-start;
  list-style: none;
  position: relative;
}

.nav-list>li {
  position: relative;
}

.nav-list>li>a {
  display: block;
  padding: 15px 20px;
  font-weight: 500;
  transition: all 0.3s;
  position: relative;
  color: white;
}

.nav-list>li>a:hover,
.nav-list>li>a.active {
  background-color: rgba(255, 255, 255, 0.15);
}

.nav-list>li>a::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 0;
  height: 2px;
  background: var(--secondary-color);
  transition: all 0.3s ease;
  transform: translateX(-50%);
}

.nav-list>li>a:hover::after,
.nav-list>li>a.active::after {
  width: 60%;
}

/* 二级菜单样式 */
.sub-menu {
  position: absolute;
  top: 100%;
  left: 0;
  width: 200px;
  background-color: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
  overflow: hidden;
  z-index: 100;
}

.sub-menu li {
  border-bottom: 1px solid #f0f0f0;
}

.sub-menu li:last-child {
  border-bottom: none;
}

.sub-menu a {
  display: block;
  padding: 10px 15px;
  color: var(--text-color);
  transition: all 0.3s;
}

.sub-menu a:hover {
  background-color: #F1F8E9;
  color: var(--primary-dark);
}

/* 二级菜单过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 主内容区样式 */
.main-content {
  background-color: rgba(255, 255, 255, 0.85);
  border-radius: 16px;
  margin: 20px auto;
  padding: 30px;
  max-width: 1200px;
  box-shadow: 0 8px 32px rgba(31, 38, 135, 0.15);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

/* 轮播区样式 */
.hero-section {
  margin-bottom: 40px;
}

.hero-carousel {
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(60, 81, 72, 0.2);
  position: relative;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.carousel-item {
  position: relative;
  height: 500px;
}

.carousel-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.carousel-content {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 40px;
  background: linear-gradient(transparent, rgba(60, 81, 72, 0.7));
  color: white;
  transition: all 0.3s ease;
  pointer-events: none;
  /* 允许鼠标事件穿透 */
  z-index: 5;
  /* 确保在毛玻璃层下方 */
  text-align: left;
  /* 确保内容左对齐 */
}

.carousel-title {
  left: 0;
  font-size: 32px;
  margin-bottom: 5px;
  max-width: 80%;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  display: inline-block;
  /* 确保transform生效 */
  pointer-events: auto;
  /* 重新启用鼠标事件 */
  transform: translateY(0);
  transition: transform 0.5s ease;
  position: relative;
  z-index: 10;
  /* 确保在内容层上方 */
}

.hero-carousel:hover .carousel-title {
  transform: translateY(-150px);
}

/* 毛玻璃区域样式 */
.swiper-glass {
  position: absolute;
  left: 0;
  bottom: -200px;
  width: 100%;
  height: 200px;
  background: rgba(105, 121, 114, 0);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid rgba(232, 16, 16, 0.1);
  display: flex;
  align-items: flex-end;
  padding-bottom: 30px;
  z-index: 10;
  transform: translateY(0);
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.swiper-glass-hover {
  transform: translateY(-200px);
}

.glass-thumbs {
  width: 100%;
  padding: 0 120px;
  margin-top: 20px;
  display: flex;
  gap: 24px;
  overflow-x: auto;
  scrollbar-width: none;
}

.glass-thumbs::-webkit-scrollbar {
  display: none;
}

.glass-thumb {
  width: 160px;
  height: 90px;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.3s ease;
  position: relative;
  flex-shrink: 0;
  transform-origin: center bottom;
}

.glass-thumb.active,
.glass-thumb:hover {
  border: 2px solid var(--secondary-color);
  transform: scale(1.15);
  box-shadow: 0 4px 12px rgba(107, 142, 122, 0.3);
  z-index: 1;
}

.glass-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.3s ease;
}

.glass-thumb:hover img {
  transform: scale(1.1);
}

.thumb-title {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  padding: 8px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
  color: white;
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Swiper分页器样式 */
.swiper-pagination {
  bottom: 100px !important;
}

.swiper-pagination-bullet {
  width: 12px;
  height: 12px;
  background: rgba(255, 255, 255, 0.5);
  opacity: 1;
}

.swiper-pagination-bullet-active {
  background: var(--secondary-color);
  width: 24px;
  border-radius: 6px;
}

/* 植物分类区样式 */
.plant-categories {
  margin-bottom: 40px;
}

.category-row {
  margin-bottom: 40px;
  position: relative;
}

.category-row:last-child {
  margin-bottom: 0;
}

.category-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-color);
}

.category-title span {
  font-size: 22px;
  color: var(--primary-dark);
  font-weight: 600;
}

.view-more {
  font-size: 14px;
  color: var(--primary-light);
  transition: color 0.3s;
}

.view-more:hover {
  color: var(--primary-dark);
}

.plant-scroller {
  position: relative;
  overflow: hidden;
  width: 100%;
  padding: 10px 0;
}

.plant-scroll-container {
  overflow-x: auto;
  scrollbar-width: none;
  scroll-behavior: auto;
  padding-bottom: 20px;
}

.plant-scroll-container:hover {
  animation-play-state: paused;
}

.plant-scroll-container::-webkit-scrollbar {
  display: none;
}

.plant-list {
  display: inline-flex;
  gap: 15px;
  will-change: transform;
}

.plant-card {
  flex: 0 0 220px;
  background: var(--card-bg);
  border: 1px solid rgba(106, 142, 122, 0.1);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow);
  transition: all 0.1s cubic-bezier(0.25, 0.8, 0.25, 1);
  transform-origin: center bottom;
}

.plant-card:hover {
  transform: scale(1.05) translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
  z-index: 1;
}

.plant-image {
  height: 150px;
  position: relative;
  overflow: hidden;
}

.plant-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.plant-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(60, 81, 72, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.plant-overlay span {
  color: white;
  font-weight: 500;
  transform: translateY(20px);
  transition: transform 0.3s ease;
}

.plant-card:hover .plant-image img {
  transform: scale(1.1);
}

.plant-card:hover .plant-overlay {
  opacity: 1;
}

.plant-card:hover .plant-overlay span {
  transform: translateY(0);
}

.plant-info {
  padding: 15px;
}

.plant-info h4 {
  font-size: 16px;
  margin-bottom: 5px;
  color: var(--primary-dark);
}

.plant-info p {
  font-size: 13px;
  color: var(--text-secondary);
}

/* 滚动提示 */
.scroll-hint {
  position: absolute;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
  z-index: 2;
}

.plant-scroller:hover .scroll-hint {
  opacity: 1;
  animation: bounce 1s infinite;
}

@keyframes bounce {

  0%,
  100% {
    transform: translateY(-50%) translateX(0);
  }

  50% {
    transform: translateY(-50%) translateX(5px);
  }
}

/* 资讯区样式 */
.info-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
  margin-bottom: 40px;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto 40px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-color);
}

.section-header h3 {
  font-size: 1.4rem;
  margin-bottom: 0.5rem;
  color: var(--primary-dark);
}

.section-more {
  font-size: 14px;
  color: var(--primary-light);
  transition: color 0.3s;
}

.section-more:hover {
  color: var(--primary-dark);
}

.video-wrapper,
.news-list {
  background: var(--card-bg);
  border: 1px solid rgba(106, 142, 122, 0.1);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow);
}

.video-wrapper video {
  width: 100%;
  height: 410px;
  display: block;
}

.video-info {
  padding: 15px;
}

.video-info h4 {
  font-size: 18px;
  margin-bottom: 5px;
  color: var(--primary-dark);
}

.video-info p {
  font-size: 14px;
  color: var(--text-secondary);
}

.news-container {
  padding-left: 1rem;
  border-radius: 12px;
}

.news-container h3 {
  font-size: 1.4rem;
  margin-bottom: 0.5rem;
}

.section-more {
  float: right;
  font-size: 0.9rem;
  color: var(--primary-light, #4caf50);
  text-decoration: none;
}

.news-list {
  list-style: none;
  padding: 0;
  margin: 0;
  will-change: transform;
}

.news-item {
  border-bottom: 1px solid var(--border-color, #ddd);
  transition: background-color 0.3s;
}

.news-item:last-child {
  border-bottom: none;
}

.news-item a {
  display: flex;
  padding: 15px;
  gap: 15px;
  text-decoration: none;
  color: inherit;
}

.news-item:hover {
  background-color: #F1F8E9;
}

.news-date {
  flex: 0 0 80px;
  font-size: 14px;
  color: var(--primary-light, #4caf50);
  font-weight: 500;
}

.news-title {
  flex: 1;
  font-size: 15px;
}

.news-title strong {
  display: block;
  margin-bottom: 4px;
}

.news-content {
  font-size: 0.95rem;
  color: #444;
}

/* 新闻自动滚动窗口 */
.news-viewport {
  overflow: hidden;
  height: 360px; /* 约显示6条；可按需微调 */
}

/* 页脚样式 */
.new-footer {
  position: relative;
  width: 100%;
  background: transparent;
  color: rgb(255, 255, 255);
  margin-top: 60px;
}

.footer-wave {
  position: absolute;
  top: -60px;
  left: 50%;
  transform: translateX(-50%);
  width: 1200px;
  max-width: 100%;
  height: 60px;
  background: url('data:image/svg+xml;utf8,<svg viewBox="0 0 1200 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" fill="%233C5148" opacity=".25"/><path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39 116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" fill="%233C5148" opacity=".5"/><path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" fill="%233C5148"/></svg>');
}

.footer-content {
  background-color: #3C5148;
  padding: 60px 20px 30px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 40px;
  max-width: 1200px;
  margin: 0 auto;
}

.footer-column {
  padding: 0 15px;
}

.footer-title {
  font-size: 18px;
  margin-bottom: 20px;
  position: relative;
  padding-bottom: 10px;
  color: #9BCC9B;
}

.footer-title::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 0;
  width: 40px;
  height: 2px;
  background: #6B8E7A;
}

.footer-text {
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.6;
  font-size: 14px;
}

.footer-links {
  list-style: none;
  padding: 0;
}

.footer-link {
  display: block;
  padding: 8px 0;
  color: rgba(255, 255, 255, 0.7);
  transition: all 0.3s ease;
  position: relative;
}

.footer-link::before {
  content: "→";
  position: absolute;
  left: 0;
  opacity: 0;
  transition: all 0.3s ease;
}

.footer-link:hover {
  color: white;
  padding-left: 25px;
}

.footer-link:hover::before {
  opacity: 1;
}

.contact-item {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
  color: rgba(255, 255, 255, 0.7);
}

.contact-icon {
  width: 18px;
  height: 18px;
  fill: #9BCC9B;
  margin-right: 10px;
}

.footer-bottom {
  background-color: #2C3E32;
  padding: 20px;
  width: 1200px;
  max-width: 100%;
  margin: 0 auto;
  text-align: center;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
}

/* 响应式设计 */

/* 中等屏幕 (992px及以下) */
@media (max-width: 992px) {
  .info-section {
    grid-template-columns: 1fr;
  }

  .carousel-item {
    height: 400px;
  }

  .carousel-title {
    font-size: 28px;
  }

  .plant-card {
    flex: 0 0 200px;
  }
}

/* 平板尺寸 (768px及以下) */
@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
  }

  .logo-area {
    text-align: center;
    margin-bottom: 10px;
  }

  .search-area {
    width: 100%;
    max-width: 100%;
  }

  .carousel-item {
    height: 350px;
  }

  .carousel-content {
    padding: 20px;
  }

  .carousel-title {
    font-size: 24px;
    max-width: 100%;
  }

  .plant-card {
    flex: 0 0 180px;
  }

  .plant-image {
    height: 120px;
  }

  .nav-list {
    flex-wrap: wrap;
  }

  .nav-list>li {
    width: 50%;
    text-align: center;
  }

  .sub-menu {
    width: 100%;
  }
}

/* 手机尺寸 (576px及以下) */
@media (max-width: 576px) {
  .carousel-item {
    height: 300px;
  }

  .carousel-title {
    font-size: 20px;
  }

  .category-title span {
    font-size: 18px;
  }

  .plant-card {
    flex: 0 0 150px;
  }

  .plant-image {
    height: 100px;
  }

  .nav-list>li {
    width: 100%;
  }

  .glass-thumbs {
    padding: 0 20px;
  }

  .glass-thumb {
    width: 120px;
    height: 70px;
    flex-shrink: 0;
    margin-right: 10px;
  }

  .scroll-hint {
    display: none;
  }
}
</style>