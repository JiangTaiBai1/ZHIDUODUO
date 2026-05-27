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
      <!-- 分类描述已移至header -->
      <!-- 一级导航栏 -->
      <nav class="sub-nav">
        <div class="container">
          <ul class="sub-nav-list">
            <li v-for="(subCat, index) in subCategories" :key="index" :class="{ active: activeSubCategory === index }"
              @click="changeSubCategory(index)">
              {{ subCat }}
            </li>
          </ul>
        </div>
      </nav>
      <!-- 主要内容区 -->
      <main class="main-content">
        <div class="container">
          <!-- 植物分类展示区 -->
          <section class="plant-categories">
            <div v-if="loading" class="loading">正在加载植物数据...</div>
            <div v-else-if="error" class="error">{{ error }}</div>
            <div v-else>
              <!-- 检查是否有植物数据 -->
              <div v-if="plantRows.length === 0" class="no-plants">
                暂无植被数据
              </div>
              <div v-else v-for="(row, index) in plantRows" :key="index" class="category-row">
                <h3 class="category-title">
                  <span>{{ row.title }}</span>
                  <router-link :to="{
                    path: '/fourth',
                    query: {
                      mainCategory: categoryName,
                      subCategory: subCategories[activeSubCategory],
                      thirdCategory: row.title
                    }
                  }" class="view-more">
                    查看更多 &raquo;
                  </router-link>
                </h3>

                <!-- 检查当前分类是否有植物 -->
                <div v-if="row.plants.length === 0" class="no-plants-in-category">
                  此分类下暂无植被
                </div>
                <div v-else class="plant-scroll-container">
                  <div class="plant-scroll-wrapper" :style="{ '--item-count': row.plants.length }">
                    <div v-for="(plant, plantIndex) in row.plants" :key="plantIndex" class="plant-card"
                      @click="goToThird(plant)">
                      <div class="plant-image">
                        <img :src="getPlantImage(plant, plantIndex)" :alt="plant.name" loading="lazy"
                             @error="(e) => onImageError(e, plantIndex)">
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
                </div>
              </div>
            </div>
          </section>
          <!-- 视频与知识板块 -->
          <section class="info-section-flex">
            <div class="video-container">
              <div class="section-header">
                <h3>自然摄影/植被科普视频</h3>
                <a href="#" class="section-more">更多 &raquo;</a>
              </div>
              <div class="video-wrapper">
                <iframe :src="`//player.bilibili.com/player.html?bvid=${currentVideo.bvid}&page=1`" scrolling="no"
                  border="0" frameborder="no" framespacing="0" allowfullscreen="true" style="width:100%;height:400px;">
                </iframe>
                <div class="video-info">
                  <h4>{{ currentVideo.title }}</h4>
                  <p>{{ currentVideo.description }}</p>
                </div>
              </div>
            </div>
            <div class="knowledge-container">
              <div class="section-header">
                <h3>知识板块</h3>
              </div>
              <div class="knowledge-grid">
                <a v-for="(item, index) in knowledgeItems" :key="index" :href="item.link" target="_blank"
                  rel="noopener noreferrer" class="knowledge-card">
                  <h4>{{ item.title }}</h4>
                </a>
              </div>
            </div>
          </section>
          <!-- 分布图和数量图 -->
          <section class="distribution-section-flex">
            <!-- <div class="distribution-card">
              <div class="section-header">
                <h3>{{ categoryName }}全球分布热力图</h3>
                <a href="https://www.gbif.org/" target="_blank" class="section-more">数据来源 &raquo;</a>
              </div>
              <div class="map-container">
                <Heatmap v-if="showHeatmap" :taxon-keys="currentTaxonKeys" :page-title="categoryName" />
                <img v-else :src="distributionMap" :alt="`${categoryName}分布图`" loading="lazy">
              </div>
            </div> -->
            <div class="chart-container">
              <div class="chart-header">
                <h2 class="chart-title">植被数量统计</h2>
                <button ref="refreshButton">刷新数据</button>
              </div>
              <div class="chart-wrapper">
                <canvas ref="chartCanvas" id="quantityChart"></canvas>
                <div ref="loadingElement" class="loading">正在加载数据...</div>
                <div ref="errorElement" class="error" style="display: none;">数据加载失败</div>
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

import Chart from 'chart.js/auto'


// 页面标题始终为主导航菜单名
const pageTitle = computed(() => categoryName.value)

import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()



// 统一稳定占位图（确定性、非随机）
const STABLE_PLACEHOLDER = 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=600&q=80'

// 本地内嵌的SVG占位，作为最终兜底，避免任何网络依赖
const localSvgFallback = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400'%3E%3Crect width='100%25' height='100%25' fill='%23e8f5e9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial' font-size='24' fill='%234A785E'%3ENo Image%3C/text%3E%3C/svg%3E"

// 只接受图片后缀，过滤 .glb、空字符串等
function sanitizeImageUrl(url) {
  if (!url || typeof url !== 'string') return ''
  const u = url.trim()
  // 明确拒绝 glb/gltf 等三维模型链接
  if (/\.(glb|gltf)(\?.*)?$/i.test(u)) return ''
  // 常见图片后缀
  if (/(\.(png|jpg|jpeg|webp|gif|svg))(\?.*)?$/i.test(u)) return u
  // 也允许常见图片CDN（如 unsplash）即使没有扩展名
  if (/unsplash\.com\//i.test(u)) return u
  return ''
}

// 获取用于展示的图片地址，优先 cover_image_url，其次 ar_model_url，最后占位图
function getPlantImage(plant, index = 0) {
  const fromCover = sanitizeImageUrl(plant?.cover_image_url)
  const fromMapped = sanitizeImageUrl(plant?.image)
  const fromAr = sanitizeImageUrl(plant?.ar_model_url)
  const url = fromCover || fromMapped || fromAr
  try {
    if (plant?.name) {
      console.debug('[ImagePick]', plant.name, { fromCover, fromMapped, fromAr, chosen: url || 'placeholder' })
    }
  } catch (_) {}
  return url || STABLE_PLACEHOLDER
}

// <img> 发生错误时替换为占位图，避免空白
function onImageError(e, index = 0) {
  const target = e?.target
  if (!target) return
  // 第一次失败：尝试远程占位图
  if (!target.__fallbackStage) {
    try { console.warn('[ImageError:first]', target?.alt, 'src=', target?.src) } catch(_) {}
    target.__fallbackStage = 1
    target.src = STABLE_PLACEHOLDER
    return
  }
  // 第二次失败：使用本地内嵌SVG，彻底避免破图
  if (target.__fallbackStage === 1) {
    try { console.warn('[ImageError:second->svg]', target?.alt, 'src=', target?.src) } catch(_) {}
    target.__fallbackStage = 2
    target.src = localSvgFallback
  }
}

// 为不同植被类型定义不同的分类键
const taxonKeyMap = {
  '森林植被': [3231690, 7707728], // 龙脑香科和兰科
  '草原植被': [7707728],        // 兰科
  '荒漠植被': [7228684],        // 仙人掌科
  '湿地植被': [7707728],        // 兰科
  '高山植被': [7228684],        // 仙人掌科
  '海岸植被': [7707728],        // 兰科
  '海洋植被': [7228684]         // 仙人掌科
}

// 计算当前分类键
const currentTaxonKeys = computed(() => {
  return taxonKeyMap[categoryName.value] || []
})

// 是否显示热力图
const showHeatmap = computed(() => {
  return currentTaxonKeys.value.length > 0
})

// 1. 定义所有分类及其二级菜单（与Home保持一致）
const categories = {
  '森林植被': ['热带雨林', '亚热带常绿阔叶林', '温带落叶阔叶林', '寒温带针叶林', '针阔混交林'],
  '草原植被': ['温带草原', '高寒草原', '热带草原'],
  '荒漠植被': ['温带荒漠', '极旱荒漠', '高寒荒漠'],
  '湿地植被': ['草本沼泽', '木本沼泽', '盐沼'],
  '高山植被': ['高山草甸', '高山灌丛', '高山流石滩植被'],
  '海岸植被': ['红树林', '沙生植被', '盐生植被'],
  '海洋植被': ['海藻植物', '海草植物', '浮游植物']
}

// 2. 当前分类和二级分类
const categoryName = ref(route.params.category || '森林植被')
const subCategoryName = ref(route.params.subCategory || '')

// 3. 计算当前分类的二级菜单
const subCategories = computed(() => categories[categoryName.value] || [])

// 4. 当前激活的二级菜单索引，初始值根据路由subCategory参数
const activeSubCategory = ref(0)
onMounted(() => {
  if (subCategoryName.value) {
    const idx = subCategories.value.indexOf(subCategoryName.value)
    activeSubCategory.value = idx !== -1 ? idx : 0
  } else {
    activeSubCategory.value = 0
  }
})

// 5. 监听路由变化，动态更新分类、二级分类、激活项
watch(
  () => route.params,
  (newParams) => {
    categoryName.value = newParams.category || '森林植被'
    subCategoryName.value = newParams.subCategory || ''
    if (subCategoryName.value) {
      const idx = subCategories.value.indexOf(subCategoryName.value)
      activeSubCategory.value = idx !== -1 ? idx : 0
    } else {
      activeSubCategory.value = 0
    }
  }
)

// 6. 切换二级菜单时，路由跳转并同步 subCategory
function changeSubCategory(index) {
  activeSubCategory.value = index
  const subCat = subCategories.value[index]
  router.push({
    path: `/second/${encodeURIComponent(categoryName.value)}/${encodeURIComponent(subCat)}`
  })
}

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
  return categoryDescriptions[categoryName.value] || ''
})

// 顶部公告内容
const notices = {
  '森林植被': [
    '最新公告：2025年全国森林植被普查工作已启动，欢迎各界人士参与森林保护志愿者活动。',
    '重要通知：本周六将举办"认识森林植被"公益讲座，地点：国家植物园报告厅',
    '温馨提示：森林植被数据库已更新至2025年第二季度数据'
  ],
  '草原植被': [
    '草原保护倡议：减少过度放牧，保护草原生态系统平衡',
    '草原植被研究新发现：我国科学家发现三种新型耐旱草种',
    '草原生态旅游指南：如何文明观赏草原植被'
  ],
  '荒漠植被': [
    '荒漠植被保护计划：国家重点保护10种珍稀荒漠植物',
    '科研突破：荒漠植物抗旱基因研究取得重大进展',
    '生态修复：利用本土荒漠植被治理沙化土地成效显著'
  ],
  '湿地植被': [
    '湿地保护法实施一周年：湿地植被恢复面积达120万亩',
    '红树林保护行动：今年计划新增种植面积5000亩',
    '湿地植被科普：认识那些净化水质的"天然过滤器"'
  ],
  '高山植被': [
    '高山植被考察：珠穆朗玛峰地区发现新植物物种',
    '气候变化警示：高山植被线逐年上移',
    '高山植物园开放：展示海拔3000米以上特有植被'
  ],
  '海岸植被': [
    '海岸带保护：建立海岸植被缓冲区防御台风灾害',
    '红树林恢复工程：去年新增面积创历史新高',
    '海岸植被科普：认识那些固沙抗风的"海岸卫士"'
  ],
  '海洋植被': [
    '海洋牧场建设：海草床恢复助力海洋生态平衡',
    '科研发现：新型海洋藻类具有高效固碳能力',
    '海洋植被保护：全球海草面积下降趋势得到遏制'
  ]
}

const currentNoticeIndex = ref(0)
const notice = ref(notices['森林植被'][0])

const plantRows = ref([]);
const loading = ref(false);
const error = ref('');

const mainCategoryIdMap = {
  '森林植被': 1, '草原植被': 2, '荒漠植被': 3, '湿地植被': 4,
  '高山植被': 5, '海岸植被': 6, '海洋植被': 7
};
const subCategoryIdMap = {
  '针阔混交林': 1,
  '热带雨林': 2,
  '亚热带常绿阔叶林': 3,
  '温带落叶阔叶林': 4,
  '寒温带针叶林': 5,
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
};

// 获取主分类ID
const getMainCategoryId = () => {
  return mainCategoryIdMap[categoryName.value] || 1; // 默认为森林植被
};

// 获取二级分类列表
const fetchSubCategories = async () => {
  try {
    const mainCategoryId = getMainCategoryId();
    const response = await fetch(`/api/categories/sub/${mainCategoryId}`);
    if (!response.ok) {
      throw new Error('获取二级分类失败');
    }
    const data = await response.json();
    subCategories.value = data;

    // 设置默认激活的二级分类
    if (subCategories.value.length > 0) {
      if (route.params.subCategory) {
        const index = subCategories.value.findIndex(
          cat => cat.name === route.params.subCategory
        );
        activeSubCategory.value = index !== -1 ? index : 0;
      } else {
        activeSubCategory.value = 0;
      }
    }
  } catch (err) {
    console.error('获取二级分类失败:', err);
    error.value = '获取分类信息失败';
  }
};

// 三级分类定义
const thirdCategories = ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣']

// 三级分类映射
const thirdCategoryMap = {
  // 森林植被下的三级分类
  1: ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣'],
  2: ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣'],
  3: ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣'],
  4: ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣'],
  5: ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣'],
  6: ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣'],
  7: ['乔木', '灌木', '草本植物', '藤本植物', '蕨类植物', '苔藓地衣']
};


// 添加 chartData 定义
const chartData = computed(() => {
  return [
    { name: '乔木', value: 12000 },
    { name: '灌木', value: 8000 },
    { name: '草本植物', value: 15000 },
    { name: '藤本植物', value: 3000 },
    { name: '蕨类植物', value: 2000 },
    { name: '苔藓地衣', value: 5000 }
  ];
});


function fetchPlants() {
  loading.value = true;
  error.value = '';
  const mainCategoryId = mainCategoryIdMap[categoryName.value];
  const subCategoryId = subCategoryIdMap[subCategories.value[activeSubCategory.value]];

  console.log("=== 植被数据获取调试信息 ===");
  console.log("当前主分类:", categoryName.value);
  console.log("当前主分类ID:", mainCategoryId);
  console.log("当前二级分类:", subCategories.value[activeSubCategory.value]);
  console.log("当前二级分类ID:", subCategoryId);

  if (!mainCategoryId || !subCategoryId) {
    plantRows.value = [];
    loading.value = false;
    error.value = '分类ID无效';
    console.error("错误: 分类ID无效");
    return;
  }

  fetch(`/api/plants?mainCategoryId=${mainCategoryId}&subCategoryId=${subCategoryId}`)
    .then(res => res.json())
    .then(data => {
      if (data.error) {
        error.value = data.error;
        plantRows.value = [];
      } else {
        console.log('获取到的所有植物数据:', data.data);

        // 创建一个映射来按三级分类分组植物
        const plantsByThirdCategory = {};

        // 首先初始化所有可能的三级分类
        const thirdCategories = thirdCategoryMap[subCategoryId] || [];
        thirdCategories.forEach(cat => {
          plantsByThirdCategory[cat] = [];
          console.log(`初始化分类: ${cat}`);
        });

        // 添加一个"其他"分类用于存放没有三级分类的植物
        plantsByThirdCategory['其他'] = [];

        // 遍历所有植物数据并进行分类
        data.data.forEach(plant => {
          const thirdCatName = plant.third_category_name;
          console.log(`植物: ${plant.name}, 三级分类: ${thirdCatName}`);

          if (thirdCatName && plantsByThirdCategory[thirdCatName]) {
            // 如果植物有三级分类且该分类已存在
            plantsByThirdCategory[thirdCatName].push({
              id: plant.id,
              name: plant.name,
              latinName: plant.description || '',
              // 后端返回的字段中只有 ar_model_url 可能是图片或 .glb 模型链接
              // 这里做一层清洗：仅当它看起来像图片时才用作封面
              image: sanitizeImageUrl(plant.cover_image_url) || sanitizeImageUrl(plant.ar_model_url),
              tags: [plant.main_category_name, plant.sub_category_name, plant.third_category_name].filter(Boolean)
            });
          } else if (thirdCatName) {
            // 如果植物有三级分类但该分类不在预定义列表中
            if (!plantsByThirdCategory[thirdCatName]) {
              plantsByThirdCategory[thirdCatName] = [];
            }
            plantsByThirdCategory[thirdCatName].push({
              id: plant.id,
              name: plant.name,
              latinName: plant.description || '',
              image: sanitizeImageUrl(plant.cover_image_url) || sanitizeImageUrl(plant.ar_model_url),
              tags: [plant.main_category_name, plant.sub_category_name, plant.third_category_name].filter(Boolean)
            });
          } else {
            // 如果植物没有三级分类，放入"其他"分类
            plantsByThirdCategory['其他'].push({
              id: plant.id,
              name: plant.name,
              latinName: plant.description || '',
              image: sanitizeImageUrl(plant.cover_image_url) || sanitizeImageUrl(plant.ar_model_url),
              tags: [plant.main_category_name, plant.sub_category_name].filter(Boolean)
            });
          }
        });

        // 构建plantRows，只显示有植物的分类
        plantRows.value = Object.keys(plantsByThirdCategory)
          .filter(cat => plantsByThirdCategory[cat].length > 0)
          .map(cat => ({
            title: cat,
            plants: plantsByThirdCategory[cat]
          }));

        console.log("按三级分类分组后的数据:", plantRows.value);
      }
    })
    .catch(() => {
      error.value = '获取植物数据失败';
      plantRows.value = [];
    })
    .finally(() => {
      loading.value = false;
    });
}

watch([categoryName, activeSubCategory], () => {
  fetchPlants();
});


// 自动切换公告
onMounted(() => {
  fetchPlants()

  // 设置公告定时器
  setInterval(() => {
    currentNoticeIndex.value = (currentNoticeIndex.value + 1) % (notices[categoryName.value]?.length || 1)
    notice.value = notices[categoryName.value]?.[currentNoticeIndex.value] || '暂无公告'
  }, 5000)

  // 在DOM完全渲染后初始化图表
  nextTick(() => {
    // 添加刷新按钮事件监听
    if (refreshButton.value) {
      refreshButton.value.addEventListener('click', initChart)
    }

    // 初始化图表
    initChart()
  })
})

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

// 视频数据
const videos = {
  '森林植被': {
    bvid: 'BV1Cg411d7k5',
    title: '森林生态系统的奥秘',
    description: '探索森林植被如何形成复杂的生态系统'
  },
  '草原植被': {
    bvid: 'BV1164y1R7Cs',
    title: '草原生态平衡',
    description: '了解草原植被如何维持生态系统的平衡'
  }
}

const currentVideo = computed(() => {
  return videos[categoryName.value] || videos['森林植被']
})

const videoUrl = computed(() => currentVideo.value.url)
const videoPoster = computed(() => currentVideo.value.poster)

// 知识板块数据
const knowledgeItems = ref([
  {
    title: '人与自然',
    description: '探索人类与森林生态系统的和谐共生关系',
    icon: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2',
    link: 'https://tv.cctv.com/lm/ryzr/'
  },
  {
    title: '濒危植物保护',
    description: '了解濒危森林植物及其保护措施',
    icon: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
    link: 'https://tv.cctv.com/2025/03/09/VIDEHnTOgrizERWbP7KxcwNy250309.shtml'
  },
  {
    title: 'AR识别工具',
    description: '使用增强现实技术识别森林植物',
    icon: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    link: '/ar-identification'
  }
])

// 分布图数据
const distributionMaps = {
  '森林植被': 'https://images.unsplash.com/photo-1476231682828-37e571bc172f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=600&q=80',
  '草原植被': 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=600&q=80'
}

// 添加图表相关的ref
const chartCanvas = ref(null)
const loadingElement = ref(null)
const errorElement = ref(null)
const refreshButton = ref(null)
let chartInstance = null


// 修改initChart函数，添加调试信息
function initChart() {
  console.log("🌱 开始加载植被数量统计图表数据...");

  // 使用Vue refs而不是document.getElementById
  if (errorElement.value) errorElement.value.style.display = 'none'
  if (loadingElement.value) loadingElement.value.style.display = 'block'
  if (chartCanvas.value) chartCanvas.value.style.display = 'none'

  // 获取当前主分类ID
  const mainCategoryId = getCurrentMainCategoryId()
  console.log(`📊 当前主分类ID: ${mainCategoryId}`);

  // 调用API获取数据
  console.log(`🌐 发送API请求: /api/plants/count-by-subcategory/${mainCategoryId}`);
  fetch(`/api/plants/count-by-subcategory/${mainCategoryId}`)
    .then(response => {
      console.log("✅ API响应状态:", response.status, response.statusText);
      if (!response.ok) {
        throw new Error(`网络响应不正常: ${response.status} ${response.statusText}`)
      }
      return response.json()
    })
    .then(data => {
      console.log("📈 接收到数据:", data);
      processChartData(data)
      if (loadingElement.value) loadingElement.value.style.display = 'none'
      console.log("✅ 图表数据加载完成");
    })
    .catch(error => {
      console.error("❌ 获取数据失败:", error.message);
      if (loadingElement.value) loadingElement.value.style.display = 'none'
      if (errorElement.value) {
        errorElement.value.style.display = 'block'
        errorElement.value.textContent = `数据加载失败: ${error.message}`
      }
      if (chartCanvas.value) chartCanvas.value.style.display = 'none'
    })
}

// 在现有的 mainCategoryIdMap 对象后添加计算属性
const currentMainCategoryId = computed(() => {
  return mainCategoryIdMap[categoryName.value] || 1; // 默认为森林植被的ID
});


// 获取当前主分类ID
function getCurrentMainCategoryId() {
  return currentMainCategoryId.value;
}
// 修改processChartData函数，添加调试信息
function processChartData(data) {
  console.log("🔄 开始处理图表数据");

  // 检查数据是否为空
  if (!data || data.length === 0) {
    console.warn("⚠️ 接收到的数据为空或无效");
    if (errorElement.value) {
      errorElement.value.style.display = 'block'
      errorElement.value.textContent = '暂无统计数据'
    }
    return;
  }

  // 提取标签和数据
  const labels = data.map(item => item.sub_category_name);
  const chartData = data.map(item => item.plant_count);

  console.log("🏷️ 提取的标签:", labels);
  console.log("📊 提取的数据:", chartData);

  // 生成颜色
  const backgroundColors = generateColors(chartData.length);
  console.log("🎨 生成的颜色:", backgroundColors);

  // 生成颜色
  function generateColors(count) {
    const colors = [];
    const baseColor = [93, 156, 127]; // #5D9C7F的RGB值

    for (let i = 0; i < count; i++) {
      const factor = 0.8 + (i * 0.2 / count);
      const color = `rgba(${Math.round(baseColor[0] * factor)}, ${Math.round(baseColor[1] * factor)}, ${Math.round(baseColor[2] * factor)}, 0.7)`;
      colors.push(color);
    }

    return colors;
  }

  // 渲染图表
  renderChart(labels, chartData, backgroundColors);
  console.log("✅ 图表数据处理完成");
}

// 修改renderChart函数，添加调试信息
function renderChart(labels, data, backgroundColors) {
  console.log("🎨 开始渲染图表");

  // 如果已有图表实例，先销毁
  if (chartInstance) {
    console.log("🗑️ 销毁现有图表实例");
    chartInstance.destroy();
  }

  // 使用Vue ref获取canvas上下文
  if (!chartCanvas.value) {
    console.error("❌ Canvas元素未找到");
    return;
  }

  const ctx = chartCanvas.value.getContext('2d');
  console.log("🖌️ 创建图表实例");

  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: '植被数量',
        data: data,
        backgroundColor: backgroundColors,
        borderColor: '#3A6B54',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        title: {
          display: true,
          text: '植被数量统计',
          font: {
            size: 16
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: '数量(种)'
          }
        },
      },
      animation: {
        duration: 1000,
        easing: 'easeOutQuart'
      }
    }
  });

  // 显示图表
  chartCanvas.value.style.display = 'block';
  console.log("✅ 图表渲染完成");
}

// 修改onMounted部分，添加调试信息
onMounted(() => {
  console.log("🚀 页面组件已挂载");
  fetchPlants()

  // 设置公告定时器
  setInterval(() => {
    currentNoticeIndex.value = (currentNoticeIndex.value + 1) % (notices[categoryName.value]?.length || 1)
    notice.value = notices[categoryName.value]?.[currentNoticeIndex.value] || '暂无公告'
  }, 5000)

  // 在DOM完全渲染后初始化图表
  nextTick(() => {
    console.log("⚡ DOM已完全渲染");

    // 添加刷新按钮事件监听
    if (refreshButton.value) {
      console.log("🔄 绑定刷新按钮点击事件");
      refreshButton.value.addEventListener('click', () => {
        console.log("🔄 用户点击刷新按钮");
        initChart();
      });
    } else {
      console.warn("⚠️ 刷新按钮未找到");
    }

    // 初始化图表
    console.log("📊 初始化图表");
    initChart();
  });

  // 自动滚动植物卡片
  nextTick(() => {
    plantRows.value?.forEach?.((row, index) => {
      const container = scrollContainers.value[index];
      if (container) {
        const cardCount = row.plants.length;
        const cardWidth = 220;
        const gap = 15;
        row.listWidth = `${(cardCount * 2) * (cardWidth + gap)}px`;
        startScroll(index);
      }
    });
  });
});


function startScroll(index) {
  if (scrollIntervals.value[index]) return;
  const container = scrollContainers.value[index];
  if (!container) return;
  let lastTime = 0;
  const speed = 1; // 可自定义每行速度
  const scroll = (timestamp) => {
    if (!lastTime) lastTime = timestamp;
    const delta = timestamp - lastTime;
    lastTime = timestamp;
    container.scrollLeft += speed * (delta / 16);
    if (container.scrollLeft >= container.scrollWidth / 2) {
      container.scrollLeft = 0;
    }
    scrollIntervals.value[index] = requestAnimationFrame(scroll);
  };
  scrollIntervals.value[index] = requestAnimationFrame(scroll);
}

function pauseScroll(index) {
  cancelAnimationFrame(scrollIntervals.value[index]);
  scrollIntervals.value[index] = null;
}

function resumeScroll(index) {
  if (!scrollIntervals.value[index]) {
    startScroll(index);
  }
}


// 查看植物详情页面（统一跳转到 /plant/:id）
function goToThird(plant) {
  console.log('跳转到Third页面，植物ID:', plant.id);
  if (!plant?.id) return
  router.push({
    name: 'plantDetail',
    params: { id: plant.id }
  })
}

// 返回首页
function goHome() {
  router.push('/')
}

// 监听路由变化
watch(() => route.params.category, (newCategory) => {
  if (newCategory) {
    categoryName.value = newCategory
    activeSubCategory.value = 0
    currentNoticeIndex.value = 0
    notice.value = notices[newCategory]?.[0] || '暂无公告'
  }
})
</script>


<style scoped>
.chart-container {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  padding: 20px;
  margin: 20px 0;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.chart-title {
  font-size: 18px;
  color: #3A6B54;
  margin: 0;
}

#refreshChart {
  background: #5D9C7F;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.3s;
}

#refreshChart:hover {
  background: #3A6B54;
}

.chart-wrapper {
  position: relative;
  height: 300px;
  width: 100%;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #666;
}

.error {
  text-align: center;
  padding: 40px;
  color: #d32f2f;
}

.plant-scroll-container {
  width: 100%;
  overflow: hidden;
  position: relative;
  margin: 0 -15px;
  animation: none;
}

.plant-scroll-wrapper {
  display: flex;
  width: max-content;
  animation: scroll calc(var(--item-count, 10) * 1.5s) linear infinite;
  padding: 0 15px;
  /* 恢复内部间距 */
}

.plant-scroll-wrapper:hover {
  animation-play-state: paused;
}

@keyframes scroll {
  0% {
    transform: translateX(0);
  }

  100% {
    transform: translateX(-50%);
    /* 移动一半宽度，因为我们复制了一份 */
  }
}

/* 调整植物卡片样式以适应横向滚动 */
.plant-card {
  flex: 0 0 220px;
  /* 固定宽度 */
  margin-right: 20px;
  /* 卡片间距 */
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s, box-shadow 0.3s;
  cursor: pointer;
}

/* 移除原有的网格布局 */
.plant-grid {
  display: contents;
}

/* 知识板块纵向排列与暖色卡片样式 */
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

.knowledge-icon {
  width: 48px;
  height: 48px;
  background: rgba(255, 255, 255, 0.18);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
}

.knowledge-icon svg {
  width: 24px;
  height: 24px;
  color: #fff;
}

.knowledge-card h4 {
  font-size: 18px;
  color: #fff;
  margin-bottom: 10px;
}

.knowledge-card p {
  font-size: 15px;
  color: #fff;
  line-height: 1.7;
}

/* 分布图和数量图 */
.distribution-section-flex {
  display: flex;
  gap: 30px;
  margin: 40px 0;
  width: 100%;
}

.distribution-card {
  flex: 1;
}

.map-container,
.chart-container {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  padding: 15px;
}

.map-container img,
.chart-container img {
  width: 100%;
  height: auto;
  border-radius: 8px;
  margin-bottom: 15px;
}

.chart-container {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  padding: 20px;
  margin: 20px 0;
  width: 100%;
}

.chart-container canvas {
  margin-bottom: 15px;
}

.chart-data {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
}

.data-item {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
  border-bottom: 1px solid #eee;
  flex: 1 0 calc(50% - 8px);
}

.data-value {
  font-size: 14px;
  font-weight: 600;
  color: #3A6B54;
}

.map-legend,
.chart-data {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.legend-item,
.data-item {
  display: flex;
  align-items: center;
}

.legend-color {
  width: 16px;
  height: 16px;
  border-radius: 3px;
  margin-right: 8px;
}

.legend-text {
  font-size: 14px;
  color: #666;
}


.data-name {
  font-size: 14px;
  color: #666;
  margin-right: 8px;
}


/* 页脚样式 */
new-footer {
  position: relative;
  width: 100%;
  background: transparent;
  color: rgb(255, 255, 255);
  margin-top: 60px;
}

.footer-wave {
  position: absolute;
  top: -75px;
  left: 50%;
  transform: translateX(-50%);
  width: 1200px;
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
  margin: 75px auto 0px;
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
  margin: 0 auto;
  text-align: center;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .center-content-box {
    margin: 32px 20px;
    padding: 24px;
  }
}

@media (max-width: 992px) {

  .info-section-flex,
  .distribution-section-flex {
    flex-direction: column;
  }

  .page-title {
    font-size: 24px;
  }

  .header-flex {
    flex-wrap: wrap;
  }

  .logo-area {
    flex: 0 0 100%;
    margin-bottom: 15px;
    text-align: center;
  }

  .page-title-area {
    flex: 1;
    min-width: 0;
    order: 2;
  }

  .search-area {
    flex: 1;
    min-width: 0;
    order: 3;
    margin-top: 15px;
  }

  .search-box {
    max-width: 100%;
  }
}

@media (max-width: 768px) {
  .page-title {
    font-size: 22px;
  }

  .sub-nav-list {
    justify-content: flex-start;
    overflow-x: auto;
    padding: 10px 0;
    scrollbar-width: none;
  }

  .sub-nav-list::-webkit-scrollbar {
    display: none;
  }

  .sub-nav-list li {
    flex-shrink: 0;
  }

  .plant-grid {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  }

  .center-content-box {
    margin: 12px 10px;
    padding: 16px;
    border-radius: 10px;
  }

  .knowledge-grid {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 576px) {
  .page-title {
    font-size: 20px;
  }

  .page-description {
    font-size: 14px;
  }

  .plant-grid {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .knowledge-grid {
    grid-template-columns: 1fr;
  }

  .footer-column {
    min-width: 100%;
  }

  .header-flex {
    flex-direction: column;
  }

  .logo-area,
  .page-title-area,
  .search-area {
    flex: 0 0 100%;
    margin: 5px 0;
  }
}
</style>

<style scoped>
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

<style scoped>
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