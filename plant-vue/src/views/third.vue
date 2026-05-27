<template>
  <div class="third-container">
    <!-- 顶部栏 -->
    <div class="top-bar">
      <div class="logo-area" @click="goHome">
        <span class="logo">植多多</span>
      </div>
      <div class="plant-title">
        {{ currentPlant.name || '未命名植物' }}
      </div>
      <div class="recent-slot">
        <RecentViewedBar :max-items="5" />
      </div>
    </div>

    <!-- 3D模型容器 -->
    <div class="main-content-flex">
      <div class="model-area">
        <div ref="modelContainer" class="three-container">
          <!-- 数据加载状态 -->
          <div class="loading-overlay" v-if="isLoading">
            <div class="loading-container">
              <div class="loading-spinner"></div>
              <p class="loading-text">正在获取植物数据...</p>
            </div>
          </div>

          <!-- 错误状态 -->
          <div class="error-overlay" v-else-if="error">
            <div class="error-container">
              <div class="error-icon">⚠️</div>
              <p class="error-text">{{ error }}</p>
              <button class="retry-btn" @click="fetchPlantData">重试</button>
            </div>
          </div>

          <!-- 3D模型加载进度条 -->
          <div class="loading-overlay" v-else-if="loadingProgress < 100">
            <div class="loading-container">
              <div class="loading-bar">
                <div class="progress-bar" :style="{ width: loadingProgress + '%' }"></div>
              </div>
              <p class="loading-text">加载3D模型中... {{ loadingProgress.toFixed(0) }}%</p>
            </div>
          </div>

          <!-- 无模型提示 -->
          <div class="no-model-overlay" v-else-if="!currentPlant.model3D?.modelUrl">
            <div class="no-model-container">
              <div class="no-model-icon">🌱</div>
              <p class="no-model-text">该植物暂无3D模型</p>
            </div>
          </div>
        </div>

        <!-- 部位讲解悬浮卡片：点击模型后显示，未选中时不显示 -->
        <div v-if="pickedPart" class="part-float" @pointerdown.stop>
          <div class="part-float-header">
            <div class="part-float-title">部位讲解：{{ pickedPart.title }}</div>
            <button class="part-float-close" @click="clearPickedPart" aria-label="关闭">×</button>
          </div>
          <div class="part-float-body">{{ pickedPart.desc }}</div>
        </div>

        <!-- 顶部右侧：截图按钮 -->
          <button class="shot-control top-right" @click="downloadSnapshot">下载当前视角</button>
          <button class="share-btn top-right-2" :disabled="isGeneratingPoster" @click="generateSharePoster">生成分享海报</button>

          <!-- 时间段切换（晨/午/暮） -->
          <div class="time-controls">
            <button class="time-btn" :class="{active: timeOfDay==='morning'}" @click="setTimeOfDay('morning')" title="清晨">晨</button>
            <button class="time-btn" :class="{active: timeOfDay==='noon'}" @click="setTimeOfDay('noon')" title="正午">午</button>
            <button class="time-btn" :class="{active: timeOfDay==='dusk'}" @click="setTimeOfDay('dusk')" title="黄昏">暮</button>
            <button class="time-auto-btn" :class="{on: autoMode}" @click="toggleAutoMode" title="自动根据本地时间切换">自动</button>
          </div>

        <!-- 底部中间：旋转开关 -->
          <div class="controls-row">
            <button class="rotation-control" @click="toggleRotation">
              {{ isRotating ? '暂停旋转' : '开始旋转' }}
            </button>
          </div>
        
        <!-- 新增装饰元素 -->
        <div class="model-overlay"></div>
        <div class="corner-decoration top-left"></div>
        <div class="corner-decoration top-right"></div>
        <div class="corner-decoration bottom-left"></div>
        <div class="corner-decoration bottom-right"></div>
      </div>
      <!-- 信息卡片 -->
      <div class="info-card-area">
        <div class="info-card">
          <div class="info-content">
            <h3>{{ currentPlant.name || '加载中...' }}</h3>
            <p v-if="currentPlant.latinName" class="latin-name">{{ currentPlant.latinName }}</p>
            <p>{{ currentPlant.description || '暂无描述' }}</p>

            <!-- 植物特征信息 -->
            <div v-if="currentPlant.characteristics" class="plant-characteristics">
              <h4>植物特征</h4>
              <p>{{ currentPlant.characteristics }}</p>
            </div>

            <div v-if="currentPlant.habitat" class="plant-habitat">
              <h4>生长环境</h4>
              <p>{{ currentPlant.habitat }}</p>
            </div>

            <!-- 植物特性标签 -->
            <div class="plant-tags">
              <span v-if="currentPlant.category" class="tag model-type">{{ currentPlant.category }}</span>
              <span v-if="currentPlant.conservationStatus" class="tag version">{{ currentPlant.conservationStatus }}</span>
            </div>

            <!-- AI 讲解（浏览器TTS）与二维码 -->
            <div class="ai-qr-section">
              <div class="ai-controls">
                <button class="ai-btn" @click="ttsStart" :disabled="!narrationText">
                  {{ ttsPlaying ? '重新播放' : '播放讲解' }}
                </button>
                <button class="ai-btn" @click="ttsPauseResume" :disabled="!canControlTTS">
                  {{ ttsPaused ? '继续' : '暂停' }}
                </button>
                <button class="ai-btn" @click="ttsStop" :disabled="!canControlTTS">停止</button>
              </div>
              <div class="qr-controls">
                <button class="qr-btn" @click="toggleQrOverlay">二维码</button>
              </div>
            </div>
          </div>
          <div class="card-arrows">
            <button class="arrow-btn" :disabled="!hasPrev" @click="prevPlant">&larr;</button>
            <button class="arrow-btn" :disabled="!hasNext" @click="nextPlant">&rarr;</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 隐藏分享海报模板（屏幕外，用于 html2canvas 渲染） -->
    <div ref="posterEl" class="share-poster-root" aria-hidden="true">
      <div class="poster">
        <div class="poster-hero-wrap">
          <img :src="posterSnapshot || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'1200\' height=\'630\'%3E%3Crect width=\'100%25\' height=\'100%25\' fill=\'%23e8f5e9\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' dominant-baseline=\'middle\' text-anchor=\'middle\' font-family=\'Arial\' font-size=\'40\' fill=\'%234A785E\'%3EFloraSphere%20Poster%3C/text%3E%3C/svg%3E'" class="poster-hero" />
        </div>
        <div class="poster-info">
          <div class="poster-title">{{ currentPlant.name || '未命名植物' }}</div>
          <div v-if="currentPlant.latinName" class="poster-latin">{{ currentPlant.latinName }}</div>
          <div class="poster-chips">
            <span v-if="currentPlant.category" class="chip blue">{{ currentPlant.category }}</span>
            <span v-if="currentPlant.conservationStatus" class="chip purple">{{ currentPlant.conservationStatus }}</span>
          </div>
        </div>
        <div class="poster-desc" v-if="posterDesc">{{ posterDesc }}</div>
        <div class="poster-footer">
          <div class="qr-block">
            <img v-if="qrDataUrl" :src="qrDataUrl" alt="二维码" class="qr-img" />
            <div class="qr-tip">扫码查看详情</div>
          </div>
          <div class="brand">
            <div class="poster-shareline">{{ shareLine }}</div>
            <div>FloraSphere · 植多多</div>
          </div>
        </div>
      </div>
    </div>
    <!-- 轻提示 Toast -->
    <div v-if="toast.visible" :class="['toast', toast.type]">{{ toast.text }}</div>

    <!-- 二维码悬浮层 -->
    <div v-if="showQr" class="qr-overlay" @click.self="toggleQrOverlay(false)">
      <div class="qr-panel">
        <div class="qr-title">当前页面二维码</div>
        <img v-if="qrViewDataUrl" :src="qrViewDataUrl" alt="二维码" class="qr-big" />
        <div class="qr-actions">
          <button class="qr-action-btn" @click="downloadQr">保存二维码</button>
          <button class="qr-action-btn secondary" @click="toggleQrOverlay(false)">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed, nextTick, reactive } from 'vue'
import { useRouter } from 'vue-router'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import RecentViewedBar from '@/components/RecentViewedBar.vue'
import html2canvas from 'html2canvas'

class ThreeScene {
  constructor(container) {
    console.log('[Three调试] 初始化场景，容器尺寸:', container.clientWidth, 'x', container.clientHeight)
    // 保存容器引用，便于销毁时移除 canvas
    this.container = container

    // 场景初始化
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      // 为了支持 canvas 导出截图，保留绘制缓冲区
      preserveDrawingBuffer: true
    })
    // 阴影支持
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    // 物理正确光照，获得更真实的能量衰减与色调
    try { this.renderer.physicallyCorrectLights = true } catch (_) {}

    // 添加天空背景
    this.sky = new Sky()
    this.sky.scale.setScalar(1000)
    this.scene.add(this.sky)

  // 配置天空参数（清晨日出氛围）
  const skyUniforms = this.sky.material.uniforms
  skyUniforms['turbidity'].value = 2.5
  skyUniforms['rayleigh'].value = 2.0
  skyUniforms['mieCoefficient'].value = 0.02
  skyUniforms['mieDirectionalG'].value = 0.85

  // 设置太阳位置（低角度接近地平线，朝东方）
  this.sun = new THREE.Vector3()
  const elevation = 6
  const azimuth = 85
    const phi = THREE.MathUtils.degToRad(90 - elevation)
    const theta = THREE.MathUtils.degToRad(azimuth)
    this.sun.setFromSphericalCoords(1, phi, theta)
    skyUniforms['sunPosition'].value.copy(this.sun)


    // 渲染器配置
  this.renderer.setSize(container.clientWidth, container.clientHeight)
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  // 更自然的色彩与色调映射
  try { this.renderer.outputColorSpace = THREE.SRGBColorSpace } catch (_) { this.renderer.outputEncoding = THREE.sRGBEncoding }
  this.renderer.toneMapping = THREE.ACESFilmicToneMapping
  this.renderer.toneMappingExposure = 1.0
    container.appendChild(this.renderer.domElement)

    // 交互拾取：不依赖 glTF 节点拆分
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.interactables = []
    this.hotspotGroup = new THREE.Group()
    this.hotspotGroup.name = '__hotspots__'
    this.scene.add(this.hotspotGroup)
    this.selectedHotspot = null
    this.onHotspotPick = null
    this.modelRoot = null
    this._modelBox = null
    this._modelBoxSize = null
    this._hotspotsById = Object.create(null)

    this._onPointerDown = (event) => {
      try {
        const rect = this.renderer.domElement.getBoundingClientRect()
        const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
        const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
        this.pointer.set(x, y)

        this.raycaster.setFromCamera(this.pointer, this.camera)
        // 1) 优先点中热点（即使热点不可见也可拾取）
        const hits = this.raycaster.intersectObjects(this.interactables, true)
        if (hits && hits.length > 0) {
          const hotspotObj = this._findHotspotObject(hits[0].object)
          if (hotspotObj) {
            this.selectHotspot(hotspotObj)
            return
          }
        }

        // 2) 若未点中热点，则点击模型任意位置：按高度推断部位
        if (this.modelRoot && this._modelBox && this._modelBoxSize) {
          const mh = this.raycaster.intersectObject(this.modelRoot, true)
          if (mh && mh.length > 0) {
            const partId = this._classifyPartByPoint(mh[0].point)
            const hs = partId ? this._hotspotsById[partId] : null
            if (hs) {
              this.selectHotspot(hs)
              return
            }
          }
        }

        // 3) 点击空白：清除选择
        this.clearHotspotSelection()
      } catch (e) {
        console.warn('[Three] 点击拾取失败:', e?.message || e)
      }
    }
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown)

    // 轨道控制器
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.10
    this.controls.autoRotate = true
    this.controls.autoRotateSpeed = 1.0
  // 限制缩放与俯仰，防止看到地面边界/穿入地面
  this.controls.screenSpacePanning = false
  this.controls.minDistance = 1
  this.controls.maxDistance = 30
  this.controls.minPolarAngle = 0.05
  this.controls.maxPolarAngle = Math.PI / 2.05

  // 灯光设置
  this.ambientLight = new THREE.AmbientLight(0xffffff, 0.25)
  this.scene.add(this.ambientLight)

    // 添加阳光
  this.dirLight = new THREE.DirectionalLight(0xffffff, 2.2)
    this.dirLight.position.copy(this.sun.clone().multiplyScalar(30))
  this.dirLight.castShadow = true
  this.dirLight.shadow.mapSize.set(2048, 2048)
  this.dirLight.shadow.camera.near = 0.1
  this.dirLight.shadow.camera.far = 100
  this.dirLight.shadow.camera.left = -20
  this.dirLight.shadow.camera.right = 20
  this.dirLight.shadow.camera.top = 20
  this.dirLight.shadow.camera.bottom = -20
  this.dirLight.shadow.bias = -0.0005
  try { this.dirLight.shadow.normalBias = 0.02 } catch (_) {}
  this.scene.add(this.dirLight)

    // 天空/地面半球光，营造自然氛围
    this.hemiLight = new THREE.HemisphereLight(0xcfe9ff, 0xd6f2d6, 0.35)
  this.scene.add(this.hemiLight)

    // 清晨轻雾
    this.scene.fog = new THREE.Fog(0xcfe9ff, 20, 150)

    // 生成草地纹理（兜底），若存在真实贴图则异步替换
    const createGrassTexture = () => {
      const c = document.createElement('canvas')
      const s = 512
      c.width = c.height = s
      const ctx = c.getContext('2d')
      // 渐变打底：由浅到深的绿色
      const grad = ctx.createLinearGradient(0, 0, 0, s)
      grad.addColorStop(0, '#e9f7ef')
      grad.addColorStop(0.5, '#d6efd8')
      grad.addColorStop(1, '#c6e6c6')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, s, s)
      // 画一些随机草丝/斑点
      for (let i = 0; i < 1200; i++) {
        const x = Math.random() * s
        const y = Math.random() * s
        const len = 6 + Math.random() * 10
        const angle = Math.random() * Math.PI * 2
        ctx.strokeStyle = Math.random() > 0.5 ? '#88b888' : '#9cc89c'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
        ctx.stroke()
      }
      const tex = new THREE.CanvasTexture(c)
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(20, 20)
      try { tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy() } catch (_) { tex.anisotropy = 8 }
      return tex
    }

    // 柔和的草地地面
    const groundGeo = new THREE.PlaneGeometry(200, 200)
    const groundMat = new THREE.MeshStandardMaterial({
      map: createGrassTexture(),
      roughness: 1,
      metalness: 0,
    })
    const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.5
    ground.receiveShadow = true
  this.scene.add(ground)

    // 尝试加载真实草地贴图（放在 public/assets 下）。若不存在则保持 Canvas 纹理。
    try {
      const loader = new THREE.TextureLoader()
      const repeat = 12
      let base = '/'
      try { base = (import.meta && import.meta.env && import.meta.env.BASE_URL) || '/' } catch (_) { base = '/' }
      const resolveUrl = (p) => `${String(base).replace(/\/$/, '')}/${String(p).replace(/^\//, '')}`

      const applyTexCommon = (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
        tex.repeat.set(repeat, repeat)
        try { tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy() } catch (_) {}
      }

      // 漫反射贴图（依次尝试）
      const tryDiffuse = (paths) => {
        if (!paths.length) {
          console.warn('[纹理] 未找到草地漫反射贴图，将使用 Canvas 纹理兜底')
          return
        }
        const url = resolveUrl(paths[0])
        loader.load(url, (tex) => {
          applyTexCommon(tex)
          groundMat.map = tex
          groundMat.needsUpdate = true
          console.log('[纹理] 草地漫反射贴图已应用:', url)
        }, undefined, () => {
          console.warn('[纹理] 加载失败，尝试下一个:', url)
          tryDiffuse(paths.slice(1))
        })
      }
      tryDiffuse(['assets/grass_diffuse.jpg', 'assets/grass.jpg', 'assets/grass.png'])

      // 法线贴图（依次尝试，可选）
      const tryNormal = (paths) => {
        if (!paths.length) return
        const url = resolveUrl(paths[0])
        loader.load(url, (nrm) => {
          applyTexCommon(nrm)
          groundMat.normalMap = nrm
          groundMat.normalScale = new THREE.Vector2(0.5, 0.5)
          groundMat.needsUpdate = true
          console.log('[纹理] 草地法线贴图已应用:', url)
        }, undefined, () => {
          console.warn('[纹理] 法线贴图加载失败，尝试下一个:', url)
          tryNormal(paths.slice(1))
        })
      }
      tryNormal(['assets/grass_normal.jpg', 'assets/grass_normal.png'])
    } catch (e) {
      console.warn('[纹理] 贴图加载代码异常，已使用 Canvas 草地纹理:', e?.message || e)
    }

    // 异步加载真实草地图（若存在）：/assets/grass_diffuse.jpg 与 /assets/grass_normal.jpg
    try {
      const loader = new THREE.TextureLoader()
      const repeat = 12
      loader.load('/assets/grass_diffuse.jpg', (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
        tex.repeat.set(repeat, repeat)
        try { tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy() } catch (_) {}
        groundMat.map = tex
        groundMat.needsUpdate = true
      })
      loader.load('/assets/grass_normal.jpg', (nrm) => {
        nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping
        nrm.repeat.set(repeat, repeat)
        groundMat.normalMap = nrm
        groundMat.normalScale = new THREE.Vector2(0.5, 0.5)
        groundMat.needsUpdate = true
      }, undefined, () => {})
    } catch (_) {}

    // 相机位置
    this.camera.position.set(-1, 0.5, 5)
    this.controls.update()

    console.log('[Three调试] 场景初始化完成')
  }
  // 更新太阳位置（角度单位：度）
  updateSun(elevationDeg, azimuthDeg) {
    const skyUniforms = this.sky.material.uniforms
    const phi = THREE.MathUtils.degToRad(90 - elevationDeg)
    const theta = THREE.MathUtils.degToRad(azimuthDeg)
    this.sun.setFromSphericalCoords(1, phi, theta)
    skyUniforms['sunPosition'].value.copy(this.sun)
    if (this.dirLight) this.dirLight.position.copy(this.sun.clone().multiplyScalar(30))
  }

  // 应用时间段预设：morning/noon/dusk
  applyLightingPreset(preset) {
    const skyUniforms = this.sky.material.uniforms
    if (preset === 'noon') {
      // 正午：阳光强、较高角度
      this.updateSun(70, 180)
      this.dirLight.color.set(0xffffff)
      this.dirLight.intensity = 2.6
      this.hemiLight.color.set(0xbfdcff)
      this.hemiLight.groundColor.set(0xe6f7e6)
      this.hemiLight.intensity = 0.4
      this.ambientLight.intensity = 0.22
      skyUniforms['turbidity'].value = 2.0
      skyUniforms['rayleigh'].value = 1.2
      skyUniforms['mieCoefficient'].value = 0.008
      skyUniforms['mieDirectionalG'].value = 0.8
      this.scene.fog.color.set(0xeaf6ff)
      this.renderer.toneMappingExposure = 1.1
    } else if (preset === 'dusk') {
      // 黄昏：低角度暖光
      this.updateSun(8, 260)
      this.dirLight.color.set(0xffc38a)
      this.dirLight.intensity = 1.5
      this.hemiLight.color.set(0xffe0c2)
      this.hemiLight.groundColor.set(0xf3efe5)
      this.hemiLight.intensity = 0.35
      this.ambientLight.intensity = 0.22
      skyUniforms['turbidity'].value = 3.0
      skyUniforms['rayleigh'].value = 3.0
      skyUniforms['mieCoefficient'].value = 0.02
      skyUniforms['mieDirectionalG'].value = 0.85
      this.scene.fog.color.set(0xfff1e0)
      this.renderer.toneMappingExposure = 0.9
    } else {
      // 清晨：低角度冷暖过渡
      this.updateSun(6, 85)
      this.dirLight.color.set(0xffe0b2)
      this.dirLight.intensity = 1.6
      this.hemiLight.color.set(0xcfe9ff)
      this.hemiLight.groundColor.set(0xd6f2d6)
      this.hemiLight.intensity = 0.35
      this.ambientLight.intensity = 0.25
      skyUniforms['turbidity'].value = 2.5
      skyUniforms['rayleigh'].value = 2.0
      skyUniforms['mieCoefficient'].value = 0.02
      skyUniforms['mieDirectionalG'].value = 0.85
      this.scene.fog.color.set(0xcfe9ff)
      this.renderer.toneMappingExposure = 1.0
    }
  }
  toggleAutoRotation() {
    this.controls.autoRotate = !this.controls.autoRotate;
    this.controls.enableDamping = true;
  }

  async loadModel(url, onProgress) {
    console.log('[Three调试] 开始加载模型:', url)
    return new Promise(async (resolve, reject) => {
      // 先尝试使用 Cache API 或 SW 缓存的 blob URL
      let useUrl = url
      let revokeObjectUrl = null
      try {
        const result = await fetchModelWithCache(url)
        if (result && result.url) {
          useUrl = result.url
          if (typeof result.revoke === 'function') {
            revokeObjectUrl = result.revoke
          }
        }
      } catch (e) {
        console.warn('[Model] fetchModelWithCache 失败，回退到原始 URL', e)
        useUrl = url
      }

      new GLTFLoader().load(
        useUrl,
        (gltf) => {
          console.log('[Three调试] 模型加载成功:', gltf)
          // 添加到场景
          this.scene.add(gltf.scene)
          this.modelRoot = gltf.scene
          // 阴影：模型投射/接收
          try {
            gltf.scene.traverse((obj) => {
              if (obj.isMesh) {
                obj.castShadow = true
                obj.receiveShadow = true
                try {
                  if (obj.material) {
                    // 树叶等双面材质以便更好地接收/投射阴影
                    if (obj.material.side !== THREE.DoubleSide) obj.material.side = THREE.DoubleSide
                    // 半透明/带 Alpha 纹理的材质，开启 alphaTest 以改进阴影投射
                    if (obj.material.transparent || obj.material.alphaMap) {
                      if (obj.material.alphaTest === undefined || obj.material.alphaTest < 0.3) obj.material.alphaTest = 0.3
                      obj.material.depthWrite = true
                    }
                    obj.material.needsUpdate = true
                  }
                } catch (_) {}
              }
            })
          } catch(_) {}

          // 自动居中与缩放以适配相机
          try {
            const box = new THREE.Box3().setFromObject(gltf.scene)
            const size = new THREE.Vector3()
            const center = new THREE.Vector3()
            box.getSize(size)
            box.getCenter(center)

            // 将模型移动到原点
            gltf.scene.position.sub(center)

            // 目标最大尺寸（世界坐标单位）
            const maxDim = Math.max(size.x, size.y, size.z)
            const targetSize = 3 // 期望模型最长边适配为 3 个单位
            if (maxDim > 0) {
              const scale = targetSize / maxDim
              gltf.scene.scale.setScalar(scale)
            }

            // 抬高一点让模型靠近地面
            gltf.scene.position.y -= 0.2

            // 调整相机距离以完整包裹模型
            const fov = this.camera.fov * (Math.PI / 180)
            const fitHeightDistance = (targetSize / 2) / Math.tan(fov / 2)
            const fitWidthDistance = fitHeightDistance / this.camera.aspect
            const distance = 1.2 * Math.max(fitHeightDistance, fitWidthDistance)
            this.camera.position.set(0, targetSize * 0.6, distance)
            this.controls.target.set(0, 0, 0)
            // 基于贴合距离动态约束缩放范围
            const minD = Math.max(0.5, distance * 0.55)
            const maxD = Math.max(distance * 1.6, minD + 1)
            this.controls.minDistance = minD
            this.controls.maxDistance = maxD
            // 相机裁剪面适配，避免近裁剪过近/远裁剪过远
            this.camera.near = Math.min(0.1, minD * 0.2)
            this.camera.far = Math.max(100, maxD * 10)
            this.camera.updateProjectionMatrix()
            this.controls.update()

            // 在模型适配完成后创建默认“热点”（可点击部位）
            try { this.createDefaultHotspots(gltf.scene) } catch (e) { console.warn('[Three] 创建热点失败:', e?.message || e) }
          } catch (e) {
            console.warn('[Three] 模型自适应失败，使用默认位置:', e)
            gltf.scene.position.y = -1.5
          }
          // 确保加载成功后进度到 100%，隐藏加载遮罩
          try { if (onProgress) onProgress(100) } catch (_) { }
          // 释放对象URL（若有）
          try {
            if (revokeObjectUrl) revokeObjectUrl()
            else if (useUrl && String(useUrl).startsWith('blob:')) URL.revokeObjectURL(useUrl)
          } catch (_) {}
          resolve(gltf)
        },
        (xhr) => {
          if (xhr.lengthComputable) {
            const percentComplete = (xhr.loaded / xhr.total) * 100;
            if (onProgress) onProgress(percentComplete);
            console.log('[Three调试] 模型加载进度:', percentComplete.toFixed(2), '%');
          }
        },
        (error) => {
          console.error('[Three错误] 模型加载失败:', error)
          try {
            if (revokeObjectUrl) revokeObjectUrl()
            else if (useUrl && String(useUrl).startsWith('blob:')) URL.revokeObjectURL(useUrl)
          } catch (_) {}
          reject(new Error(`模型加载失败: ${error.message}`))
        }
      )
    })
  }

// (fetchModelWithCache moved below - defined at module scope)

  _findHotspotObject(obj) {
    let cur = obj
    while (cur && !(cur.userData && cur.userData.__isHotspot)) {
      cur = cur.parent
    }
    return cur && cur.userData && cur.userData.__isHotspot ? cur : null
  }

  clearHotspotSelection() {
    if (!this.selectedHotspot) return
    try {
      const mat = this.selectedHotspot.material
      if (mat && mat.userData && mat.userData.__origOpacity != null) {
        mat.opacity = mat.userData.__origOpacity
      }
      this.selectedHotspot.scale.setScalar(1)
    } catch (_) {}
    this.selectedHotspot = null
    try { if (typeof this.onHotspotPick === 'function') this.onHotspotPick(null) } catch (_) {}
  }

  selectHotspot(hotspotMesh) {
    if (!hotspotMesh) return
    if (this.selectedHotspot && this.selectedHotspot !== hotspotMesh) {
      this.clearHotspotSelection()
    }
    this.selectedHotspot = hotspotMesh
    try {
      const mat = hotspotMesh.material
      if (mat) {
        if (!mat.userData) mat.userData = {}
        if (mat.userData.__origOpacity == null) mat.userData.__origOpacity = mat.opacity
        mat.opacity = Math.min(0.85, (mat.userData.__origOpacity || 0.25) + 0.45)
      }
      hotspotMesh.scale.setScalar(1.35)
    } catch (_) {}

    try {
      const payload = hotspotMesh.userData && hotspotMesh.userData.payload ? hotspotMesh.userData.payload : null
      if (typeof this.onHotspotPick === 'function') this.onHotspotPick(payload)
    } catch (_) {}
  }

  createDefaultHotspots(modelRoot) {
    // 没有“节点/部件拆分”的模型：用包围盒推导几个可点击“热点”
    if (!this.hotspotGroup) return
    try {
      this.hotspotGroup.clear()
      this.interactables.length = 0
      this.selectedHotspot = null
    } catch (_) {}

    const box = new THREE.Box3().setFromObject(modelRoot)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const maxDim = Math.max(size.x || 0, size.y || 0, size.z || 0)
    if (!isFinite(maxDim) || maxDim <= 0) return

    const radius = THREE.MathUtils.clamp(maxDim * 0.06, 0.05, 0.18)
    const make = (id, title, desc, pos) => {
      const geo = new THREE.SphereGeometry(radius, 18, 18)
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00bcd4,
        transparent: true,
        opacity: 0
      })
      // 彻底不可见：不写入颜色缓冲（仍可被 raycaster 拾取）
      try { mat.colorWrite = false } catch (_) {}
      try { mat.depthWrite = false } catch (_) {}
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.copy(pos)
      mesh.userData.__isHotspot = true
      mesh.userData.payload = { id, title, desc }
      this.hotspotGroup.add(mesh)
      this.interactables.push(mesh)
      this._hotspotsById[id] = mesh
      return mesh
    }

    // 依据包围盒估算部位：顶部(花/果)、中上(叶)、中部(茎)、底部(根)
    make(
      'flower',
      '花/果部位',
      '观察要点：花的结构决定授粉方式；果实形态与传播策略相关。可结合季节与开花期进行科普讲解。',
      new THREE.Vector3(center.x, box.max.y - maxDim * 0.12, center.z)
    )
    make(
      'leaf',
      '叶片区域',
      '观察要点：叶形、叶脉与叶序常用于植物识别；叶片是光合作用主场，也最易出现病斑/虫害痕迹。',
      new THREE.Vector3(center.x - maxDim * 0.18, center.y + maxDim * 0.12, center.z)
    )
    make(
      'stem',
      '茎干区域',
      '观察要点：茎负责支撑与运输水分/养分；可讲解木质化、年轮（若为木本）与维管束结构。',
      new THREE.Vector3(center.x + maxDim * 0.12, center.y - maxDim * 0.02, center.z)
    )
    make(
      'root',
      '根系区域',
      '观察要点：根系负责吸水固土；可讲解须根/直根差异，以及土壤湿度对根系健康的影响。',
      new THREE.Vector3(center.x, box.min.y + maxDim * 0.10, center.z)
    )

    // 缓存包围盒，用于“点击模型任意位置”推断部位
    this._modelBox = box.clone()
    this._modelBoxSize = size.clone()
  }

  _classifyPartByPoint(point) {
    // 按高度比例粗分（无需节点也能解释）
    try {
      const box = this._modelBox
      const size = this._modelBoxSize
      const denom = size?.y || (box.max.y - box.min.y)
      if (!denom || denom <= 0) return 'stem'
      const t = (point.y - box.min.y) / denom
      if (t >= 0.78) return 'flower'
      if (t >= 0.55) return 'leaf'
      if (t >= 0.25) return 'stem'
      return 'root'
    } catch (_) {
      return 'stem'
    }
  }

  animate() {
    this._rafId = requestAnimationFrame(this.animate.bind(this))
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }

  resize(container) {
    console.log('[Three调试] 窗口调整:', container.clientWidth, 'x', container.clientHeight)
    this.camera.aspect = container.clientWidth / container.clientHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(container.clientWidth, container.clientHeight)
  }

  dispose() {
    console.log('[Three调试] 清理场景资源')
    // 移除事件监听
    try {
      if (this.renderer && this.renderer.domElement && this._onPointerDown) {
        this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown)
      }
    } catch (_) {}
    // 停止动画循环
    if (this._rafId) {
      try { cancelAnimationFrame(this._rafId) } catch (_) { }
      this._rafId = null
    }
    while (this.scene.children.length > 0) {
      const obj = this.scene.children[0]
      this.scene.remove(obj)
    }
    this.renderer.dispose()
    // 从 DOM 中移除旧的 canvas，避免多层覆盖
    try {
      if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)
      }
    } catch (_) { }
  }
}

// Vue组件逻辑
const router = useRouter()
const modelContainer = ref(null)
let threeScene = null
const loadingProgress = ref(0)  // 添加加载进度响应式变量
const pickedPart = ref(null)

// 植物数据从后端API获取
const plantList = ref([])
const currentPlantIndex = ref(0)
const currentPlant = computed(() => plantList.value[currentPlantIndex.value] || {})
const hasPrev = computed(() => currentPlantIndex.value > 0)
const hasNext = computed(() => (plantList.value?.length || 0) - 1 > currentPlantIndex.value)
const isLoading = ref(true)
const error = ref(null)

// 分享海报相关
const posterEl = ref(null)
const posterSnapshot = ref('')
const qrDataUrl = ref('')
const isGeneratingPoster = ref(false)
// 页面二维码视图
const showQr = ref(false)
const qrViewDataUrl = ref('')
// 时间段预设
const timeOfDay = ref('morning') // 'morning' | 'noon' | 'dusk'
const AUTO_MODE_KEY = 'viewer_time_auto_mode'
const autoMode = ref(true)
let autoCheckTimer = null

function setTimeOfDay(preset) {
  timeOfDay.value = preset
  try { threeScene && threeScene.applyLightingPreset(preset) } catch (_) {}
  // 用户手动切换视为临时关闭自动模式，并持久化
  autoMode.value = false
  try { localStorage.setItem(AUTO_MODE_KEY, 'false') } catch (e) {}
}

function detectTimeOfDayFromNow() {
  const now = new Date()
  const h = now.getHours()
  if (h >= 5 && h < 11) return 'morning'
  if (h >= 11 && h < 17) return 'noon'
  if (h >= 17 && h < 20) return 'dusk'
  return 'dusk'
}

function applyAutoIfEnabled() {
  if (!autoMode.value) return
  const preset = detectTimeOfDayFromNow()
  timeOfDay.value = preset
  try { if (threeScene) threeScene.applyLightingPreset(preset) } catch (_) {}
}

function startAutoCheckTimer() {
  stopAutoCheckTimer()
  autoCheckTimer = setInterval(() => {
    applyAutoIfEnabled()
  }, 30 * 1000)
}

function stopAutoCheckTimer() {
  if (autoCheckTimer) { clearInterval(autoCheckTimer); autoCheckTimer = null }
}

function toggleAutoMode() {
  autoMode.value = !autoMode.value
  try { localStorage.setItem(AUTO_MODE_KEY, autoMode.value ? 'true' : 'false') } catch (e) {}
  if (autoMode.value) {
    applyAutoIfEnabled()
    startAutoCheckTimer()
  } else {
    stopAutoCheckTimer()
  }
}
// 轻提示
const toast = reactive({ visible: false, text: '', type: 'success' })
let toastTimer = null
function showToast(text, type = 'success', duration = 1800) {
  toast.text = text
  toast.type = type
  toast.visible = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.visible = false }, duration)
}

// 海报补充信息：简介与分享语
const posterDesc = computed(() => {
  const p = currentPlant.value || {}
  const src = (
    p.description || p.characteristics || p.habitat || ''
  ).toString().replace(/\s+/g, ' ').trim()
  if (!src) return ''
  return src.length > 80 ? src.slice(0, 80) + '…' : src
})

const shareLine = computed(() => {
  const p = currentPlant.value || {}
  const name = p.name || '这株植物'
  const category = p.category || '植物'
  const lines = [
    `一起走进${category}的世界｜${name}`,
    `守护绿色家园，从认识TA开始：${name}`,
    `自然科普·3D交互体验`,
    `扫码查看 3D 模型，与自然更近一点`
  ]
  return lines.find(Boolean) || '探索植物之美'
})

// === AI讲解（浏览器语音合成） ===
const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
const ttsPlaying = ref(false)
const ttsPaused = ref(false)
// 当浏览器正在朗读（speaking=true）时，也允许控制，避免事件竞态导致的假禁用
const canControlTTS = computed(() => {
  if (!ttsSupported) return false
  try {
    const speaking = !!window.speechSynthesis?.speaking
    return ttsPlaying.value || ttsPaused.value || speaking
  } catch (_) {
    return ttsPlaying.value || ttsPaused.value
  }
})
let utterance = null
// 解决“快速连点播放导致暂停/停止永久禁用”的竞态问题：
// 引入一代次号（generation），仅当事件属于当前代次时才更新状态。
let ttsGen = 0
const voices = ref([])
const selectedVoice = ref(null)

const narrationText = computed(() => {
  const p = currentPlant.value || {}
  const parts = []
  if (p.name) parts.push(`大家好，今天给你介绍的是：${p.name}。`)
  if (p.latinName) parts.push(`它的学名叫：${p.latinName}。`)
  if (p.category) parts.push(`它属于：${p.category}。`)
  if (p.description) parts.push(p.description)
  if (p.characteristics) parts.push(`主要特征：${p.characteristics}`)
  if (p.habitat) parts.push(`常见生长环境：${p.habitat}`)
  if (p.conservationStatus) parts.push(`保护现状：${p.conservationStatus}`)
  parts.push('如果你好奇，可以拖动或缩放屏幕，近距离观察它的叶子和形态。')
  return parts.filter(Boolean).join(' ')
})

function loadVoices() {
  if (!ttsSupported) return
  const list = window.speechSynthesis.getVoices() || []
  voices.value = list
  // 优先中文、儿童友好或自然女声
  const zh = list.find(v => /zh|cmn/i.test(v.lang))
  selectedVoice.value = zh || list[0] || null
}

function ttsStart() {
  if (!ttsSupported || !narrationText.value) return
  // 进入新一代，旧 onend/onerror 将被忽略
  const myGen = ++ttsGen
  // 先取消当前朗读（可能触发旧 utterance 的 onend）
  try { window.speechSynthesis.cancel() } catch (_) {}
  // 创建并开讲
  utterance = new SpeechSynthesisUtterance(narrationText.value)
  if (selectedVoice.value) utterance.voice = selectedVoice.value
  utterance.rate = 0.95
  utterance.pitch = 1.05
  utterance.onend = () => {
    // 仅处理当前代的结束，避免快速重复播放把状态置错
    if (myGen === ttsGen) { ttsPlaying.value = false; ttsPaused.value = false }
  }
  utterance.onerror = () => {
    if (myGen === ttsGen) { ttsPlaying.value = false; ttsPaused.value = false }
  }
  window.speechSynthesis.speak(utterance)
  // 置为正在播放（仅当前代）
  if (myGen === ttsGen) { ttsPlaying.value = true; ttsPaused.value = false }
}

function ttsPauseResume() {
  if (!ttsSupported) return
  const synth = window.speechSynthesis
  if (!ttsPaused.value) {
    try { synth.pause(); ttsPaused.value = true } catch (_) {}
  } else {
    try { synth.resume(); ttsPaused.value = false } catch (_) {}
  }
}

function ttsStop() {
  if (!ttsSupported) return
  // 进入新一代，避免旧 onend 回调把状态改回去
  ++ttsGen
  try { window.speechSynthesis.cancel() } catch (_) {}
  ttsPlaying.value = false
  ttsPaused.value = false
}

// 从后端API获取植物数据（优先根据路由参数 :id）
async function fetchPlantData() {
  try {
    isLoading.value = true
    error.value = null

    // 兼容两种来源：/plant/:id 和 /third?id=xxx
    const idParam = router.currentRoute.value.params?.id || router.currentRoute.value.query?.id
    const nameQuery = router.currentRoute.value.query?.name

    if (idParam) {
      await fetchPlantById(idParam)
    } else if (nameQuery) {
      await fetchPlantByName(nameQuery)
    } else {
      // 无参数则仅给出占位信息与示例模型（不阻塞页面功能）
      useFallbackPlant()
    }
  } catch (err) {
    console.error('获取植物数据失败:', err)
    error.value = '获取植物数据失败，请稍后重试'
    useFallbackPlant()
  } finally {
    isLoading.value = false
  }
}

// 通过 ID 获取植物详情
async function fetchPlantById(id) {
  const resp = await fetch(`/api/plants/${encodeURIComponent(id)}`)
  const data = await resp.json()
  const row = (data && data.success !== undefined) ? data.data : data
  if (!row) throw new Error('未找到该植被')

  // 优先尝试用兄弟列表构建可切换的 plantList
  const built = await buildPlantListFromSiblings(row).catch(() => false)
  if (!built) {
    // 兜底：仅当前植物
    plantList.value = [normalizePlant(row)]
    currentPlantIndex.value = 0
  }
}

// 通过名称检索（兼容旧入口）
async function fetchPlantByName(name) {
  const resp = await fetch(`/api/plants/search?q=${encodeURIComponent(name)}&limit=1`)
  const res = await resp.json()
  const item = res && res.data && res.data[0]
  if (!item) throw new Error('未找到该植被')

  // 直接复用按ID逻辑，确保构建兄弟列表
  await fetchPlantById(item.id)
}

function resolveModelUrl(val) {
  if (!val) return null
  let s = String(val).trim().replace(/^['"]|['"]$/g, '')
  s = s.replace(/\r?\n/g, '').replace(/\t/g, '').replace(/\s{2,}/g, '')
  // 仅识别 .glb，否则视为没有模型
  const lower = s.toLowerCase()
  const pos = lower.indexOf('.glb')
  if (pos === -1) return null
  s = s.slice(0, pos + 4)
  if (/^https?:\/\//i.test(s)) return s
  if (s.startsWith('/')) return s
  if (s.startsWith('models/')) return '/' + s
  return `/models/${s}`
}

// 规范化后端返回的植物行到前端展示结构
function normalizePlant(row) {
  const rawName = (row?.name ?? row?.latin_name ?? row?.common_name ?? '').toString().trim()
  const safeName = rawName || '未命名植物'
  const modelUrl = resolveModelUrl(row?.ar_model_url)
  return {
    id: row.id,
    name: safeName,
    latinName: (row?.latin_name || row?.latinName || '').toString().trim(),
    description: row.description,
    characteristics: row.characteristics,
    habitat: row.distribution,
    conservationStatus: row.endangered_level,
    // 优先三级分类，其次二级、一级
    category: row?.third_category_name || row?.sub_category_name || row?.main_category_name || '',
    model3D: modelUrl ? { modelUrl, modelType: 'glb', version: '1.0' } : null
  }
}

// 基于当前植物的分类，构建同子分类（尽量同三级分类）的兄弟列表
async function buildPlantListFromSiblings(currentRow) {
  try {
    const mainId = currentRow.main_category_id
    const subId = currentRow.sub_category_id
    if (!mainId || !subId) {
      // 分类信息缺失，无法构建兄弟列表
      return false
    }
    const url = `/api/plants?mainCategoryId=${encodeURIComponent(mainId)}&subCategoryId=${encodeURIComponent(subId)}&limit=1000`
    const resp = await fetch(url)
    if (!resp.ok) throw new Error('获取同类植物失败')
    const payload = await resp.json()
    const rows = Array.isArray(payload?.data) ? payload.data : []
    if (!rows.length) return false

    // 优先同三级分类
    let siblings = rows
    if (currentRow.third_category_id) {
      siblings = rows.filter(r => r.third_category_id === currentRow.third_category_id)
      if (!siblings.length) siblings = rows // 若同三级为空则退回到同子分类
    }

    // 去重（按 id）并映射
    const seen = new Set()
    const mapped = []
    for (const r of siblings) {
      if (r && r.id && !seen.has(r.id)) {
        seen.add(r.id)
        mapped.push(normalizePlant(r))
      }
    }
    if (!mapped.length) return false

    // 定位当前植物索引
    let idx = mapped.findIndex(p => p.id === currentRow.id)
    if (idx === -1) {
      // 若列表中没有当前植物，则将当前植物插入到最前
      mapped.unshift(normalizePlant(currentRow))
      idx = 0
    }

    plantList.value = mapped
    currentPlantIndex.value = idx
    return true
  } catch (e) {
    console.warn('[兄弟列表] 构建失败，降级为单个植物:', e?.message || e)
    return false
  }
}

function useFallbackPlant() {
  plantList.value = [{
    id: 0,
    name: '示例植物',
    latinName: 'Sample plant',
    description: '未传入 id，展示示例信息。',
    characteristics: '示例数据',
    habitat: '示例环境',
    conservationStatus: '未知',
    model3D: {
      modelUrl: '/models/MT_PM_V60_Acer_buergerianum_01_01.glb',
      modelName: '示例3D模型',
      modelType: 'glb',
      version: '1.0'
    }
  }]
  currentPlantIndex.value = 0
}

onMounted(async () => {
  try {
    // 首先获取植物数据
    await fetchPlantData()

    // 加载语音列表
    if (ttsSupported) {
      loadVoices()
      try { window.speechSynthesis.onvoiceschanged = loadVoices } catch (_) {}
    }

  // 初始化3D场景
  threeScene = new ThreeScene(modelContainer.value)
  // 绑定热点选择回调（模型即使没有节点也能交互）
  try {
    threeScene.onHotspotPick = (payload) => {
      pickedPart.value = payload
    }
  } catch (_) {}
  // 应用默认时间段光照或自动模式
  try {
    const stored = localStorage.getItem(AUTO_MODE_KEY)
    if (stored !== null) autoMode.value = stored === 'true'
  } catch (_) {}

  if (autoMode.value) {
    applyAutoIfEnabled()
    startAutoCheckTimer()
  } else {
    try { threeScene.applyLightingPreset(timeOfDay.value) } catch (_) {}
  }
    // 保持与开关一致的自动旋转状态
    try {
      threeScene.controls.autoRotate = isRotating.value
      threeScene.controls.enableDamping = true
    } catch (_) { }

    // 加载当前植物的3D模型（失败也不影响页面信息与其他功能）
    if (currentPlant.value.model3D?.modelUrl) {
      try {
        await threeScene.loadModel(currentPlant.value.model3D.modelUrl, (progress) => {
          loadingProgress.value = progress;
        })
        // 成功后兜底设为 100，避免 lengthComputable=false 时遮罩不消失
        loadingProgress.value = 100
        // 记录最近浏览
        try { recordRecentlyViewedCurrent() } catch (_) {}
      } catch (e) {
        console.warn('[模型降级] 加载失败，显示"暂无模型"卡片:', e)
        loadingProgress.value = 100
        // 置空模型以触发"暂无模型"覆盖层
        if (plantList.value[currentPlantIndex.value]) {
          plantList.value[currentPlantIndex.value].model3D = null
        }
      }
    } else {
      console.warn('当前植物没有3D模型数据')
      loadingProgress.value = 100
    }

    threeScene.animate()
  } catch (error) {
    console.error('[组件错误] 初始化失败:', error)
    alert(`初始化失败: ${error.message}`)
  }

  window.addEventListener('resize', handleResize)
  window.addEventListener('focus', applyAutoIfEnabled)
  // 设置文档标题
  try { document.title = currentPlant.value?.name || '植多多' } catch (_) { }
})

const handleResize = () => {
  if (threeScene && modelContainer.value) {
    threeScene.resize(modelContainer.value)
  }
}

const reloadModel = async () => {
  try {
    loadingProgress.value = 0;  // 重置进度
    pickedPart.value = null

    // 清理当前场景
    if (threeScene) {
      threeScene.dispose()
    }

  // 重新初始化场景
  threeScene = new ThreeScene(modelContainer.value)
  // 重新绑定热点选择回调
  try {
    threeScene.onHotspotPick = (payload) => {
      pickedPart.value = payload
    }
  } catch (_) {}
  try { threeScene.applyLightingPreset(timeOfDay.value) } catch (_) {}
    // 恢复旋转设置
    try {
      threeScene.controls.autoRotate = isRotating.value
      threeScene.controls.enableDamping = true
    } catch (_) { }

    // 加载新植物的3D模型
    if (currentPlant.value.model3D?.modelUrl) {
      try {
        await threeScene.loadModel(currentPlant.value.model3D.modelUrl, (progress) => {
          loadingProgress.value = progress;
        })
        // 成功后兜底设为 100，避免 lengthComputable=false 时遮罩不消失
        loadingProgress.value = 100
        // 记录最近浏览
        try { recordRecentlyViewedCurrent() } catch (_) {}
      } catch (e) {
        console.warn('[模型降级] 切换时加载失败，显示"暂无模型"卡片:', e)
        loadingProgress.value = 100
        if (plantList.value[currentPlantIndex.value]) {
          plantList.value[currentPlantIndex.value].model3D = null
        }
      }
    } else {
      console.warn('当前植物没有3D模型数据')
      loadingProgress.value = 100
    }

    threeScene.animate()
  } catch (error) {
    console.error('[组件错误] 模型切换失败:', error)
    alert(`模型切换失败: ${error.message}`)
  }
}

const prevPlant = () => {
  if (!hasPrev.value) return
  currentPlantIndex.value = Math.max(0, currentPlantIndex.value - 1)
  reloadModel()
}

const nextPlant = () => {
  if (!hasNext.value) return
  const len = plantList.value?.length || 0
  currentPlantIndex.value = Math.min(len - 1, currentPlantIndex.value + 1)
  reloadModel()
}

// 切换时同步文档标题
import { watch } from 'vue'
watch(currentPlantIndex, () => {
  try { document.title = currentPlant.value?.name || '植多多' } catch (_) { }
  // 切换植物时停止当前讲解
  ttsStop()
})
const isRotating = ref(true);
const toggleRotation = () => {
  isRotating.value = !isRotating.value;
  threeScene.controls.autoRotate = isRotating.value;
  threeScene.controls.enableDamping = true;
};

function clearPickedPart() {
  pickedPart.value = null
  try { threeScene?.clearHotspotSelection?.() } catch (_) {}
}

// 导出当前 WebGL 画面为 PNG
function downloadSnapshot() {
  try {
    const canvas = threeScene?.renderer?.domElement
    if (!canvas) return
    // 触发一次立即渲染，确保获取的是最新画面
    try { threeScene?.renderer?.render(threeScene.scene, threeScene.camera) } catch (_) {}
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    const name = (currentPlant.value?.name || 'plant').replace(/[^\u4e00-\u9fa5\w\-]+/g, '_')
    link.download = `${name}_snapshot.png`
    link.click()
  } catch (e) {
    console.warn('截图失败:', e)
    alert('截图失败，请稍后再试')
  }
}

// 生成分享海报：抓取当前视角+二维码，渲染并下载/分享
async function generateSharePoster() {
  try {
    if (isGeneratingPoster.value) return
    isGeneratingPoster.value = true
    // 1. 获取当前三维视角截图
    try {
      const canvas = threeScene?.renderer?.domElement
      if (canvas) {
        try { threeScene?.renderer?.render(threeScene.scene, threeScene.camera) } catch (_) {}
        posterSnapshot.value = canvas.toDataURL('image/png')
      }
    } catch (_) { posterSnapshot.value = '' }

    // 2. 生成二维码（当前页面链接）
    try {
      // 按需加载，减小首屏体积并避免老开发进程未识别新依赖的问题
      const QRCode = (await import('qrcode')).default
      const url = window?.location?.href || ''
      qrDataUrl.value = await QRCode.toDataURL(url, { width: 280, margin: 1 })
    } catch (_) { qrDataUrl.value = '' }

    // 3. 等待 DOM 更新，然后用 html2canvas 渲染隐藏的海报模板
    await nextTick()
    const el = posterEl.value
    if (!el) throw new Error('posterEl missing')
    const canvas = await html2canvas(el, {
      useCORS: true,
      backgroundColor: '#ffffff',
      scale: Math.min(2, window.devicePixelRatio || 1)
    })
  const dataUrl = canvas.toDataURL('image/png')

    // 4. 分享/下载/剪贴板：
    //    - 移动端优先调用系统分享（Web Share）
    //    - 桌面端（尤其 Windows/Edge）直接下载，并尝试写入剪贴板（在安全上下文可用）
    try {
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], `${(currentPlant.value?.name || 'plant')}_poster.png`, { type: 'image/png' })
      const ua = navigator.userAgent || ''
      const isMobileUA = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.userAgentData && navigator.userAgentData.mobile)
      const isWindowsDesktop = /Windows NT/i.test(ua) && !isMobileUA

      // 桌面优先走下载+可选剪贴板，移动端尝试系统分享
      if (!isWindowsDesktop && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: currentPlant.value?.name || '植多多 - 分享海报',
            text: '来自植多多的物种分享海报',
            files: [file]
          })
          showToast('已唤起系统分享', 'success')
          return
        } catch (shareErr) {
          // 用户取消或分享失败则继续走下载兜底
          console.info('[分享海报] 系统分享失败或取消，回退下载')
        }
      }

      // 写入剪贴板（仅安全上下文才可用，且浏览器需支持）
      try {
        if (window.isSecureContext && navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
          // 可选：提示已复制
          console.info('[分享海报] 已复制到剪贴板')
          showToast('已复制图片到剪贴板', 'success')
        }
      } catch (_) { /* 忽略剪贴板失败 */ }

      // 统一下载兜底
      const a = document.createElement('a')
      a.href = dataUrl
      const name = (currentPlant.value?.name || 'plant').replace(/[^\u4e00-\u9fa5\w\-]+/g, '_')
      a.download = `${name}_poster.png`
      a.click()
      showToast('已保存到本地', 'success')
    } catch (_) {
      const a = document.createElement('a')
      a.href = dataUrl
      const name = (currentPlant.value?.name || 'plant').replace(/[^\u4e00-\u9fa5\w\-]+/g, '_')
      a.download = `${name}_poster.png`
      a.click()
      showToast('已保存到本地', 'success')
    }
  } catch (e) {
    console.warn('生成分享海报失败:', e)
    alert('生成分享海报失败，请稍后再试')
  } finally {
    isGeneratingPoster.value = false
  }
}

// 生成并显示当前页面二维码
async function toggleQrOverlay(force) {
  const next = typeof force === 'boolean' ? force : !showQr.value
  showQr.value = next
  if (next && !qrViewDataUrl.value) {
    try {
      const QRCode = (await import('qrcode')).default
      const url = window?.location?.href || ''
      qrViewDataUrl.value = await QRCode.toDataURL(url, { width: 320, margin: 1 })
    } catch (e) {
      console.warn('生成二维码失败:', e)
      showToast('二维码生成失败', 'error')
    }
  }
}

function downloadQr() {
  if (!qrViewDataUrl.value) return
  const a = document.createElement('a')
  a.href = qrViewDataUrl.value
  const name = (currentPlant.value?.name || 'plant').replace(/[^\u4e00-\u9fa5\w\-]+/g, '_')
  a.download = `${name}_qr.png`
  a.click()
}
onBeforeUnmount(() => {
  threeScene.dispose();
  window.removeEventListener('resize', handleResize);
  stopAutoCheckTimer()
  window.removeEventListener('focus', applyAutoIfEnabled)
});

// 返回首页
function goHome() {
  router.push('/')
}

// ========== 模块级：缓存感知的模型获取（Cache API + 对象URL）==========
async function fetchModelWithCache(url) {
  try {
    if (typeof window === 'undefined' || !('caches' in window)) {
      return { url }
    }
    const request = new Request(url, { method: 'GET', credentials: 'same-origin' })
    const cacheName = 'glb-model-cache'
    const cache = await caches.open(cacheName)

    let response = await cache.match(request)
    if (!response) {
      response = await fetch(request)
      if (!response || !response.ok) throw new Error('网络获取模型失败')
      try { await cache.put(request, response.clone()) } catch (_) {}
    }

    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    return { url: objectUrl, revoke: () => { try { URL.revokeObjectURL(objectUrl) } catch (_) {} } }
  } catch (e) {
    console.warn('[CacheModel] 使用缓存失败，回退原始URL:', e?.message || e)
    return { url }
  }
}

// ========== 模块级：最近浏览记录 ==========
function recordRecentlyViewedCurrent() {
  try {
    const p = currentPlant.value
    if (!p || !p.id) return
    const entry = {
      id: p.id,
      name: p.name || '',
      modelUrl: p.model3D?.modelUrl || '',
      ts: Date.now(),
      pinned: false
    }
    const key = 'recentlyViewed'
    let arr = []
    try {
      const raw = localStorage.getItem(key)
      if (raw) arr = JSON.parse(raw)
    } catch (_) { arr = [] }
    arr = Array.isArray(arr) ? arr : []
    // 去重
    arr = arr.filter(it => it && it.id !== entry.id)
    // 置顶在前，新增记录加入非置顶序列的最前
    const pinned = arr.filter(it => it.pinned)
    const others = arr.filter(it => !it.pinned)
    const MAX_LIMIT = 200
  const merged = [...pinned, entry, ...others].slice(0, MAX_LIMIT)
  localStorage.setItem(key, JSON.stringify(merged))
  } catch (_) {}
}


</script>

<style scoped>
.third-container {
  width: 100%;
  max-width: calc(100vw - 40px);
  min-width: 0;
  min-height: calc(100vh - 40px);
  background: linear-gradient(135deg, #f7fbf8 0%, #e8f4ea 100%);
  box-sizing: border-box;
  margin: 20px;
  padding: 40px 32px;
  border-radius: 32px;
  box-shadow: 0 12px 40px rgba(60, 81, 72, 0.12);
}

.three-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  /* 自然风格：上方天空蓝 -> 下方草地绿 */
  background: linear-gradient(180deg, #cfe9ff 0%, #e8f7ff 40%, #e9f7ef 65%, #d6efd8 100%);
  border-radius: 24px;
  z-index: 1;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.loading-container {
  width: 80%;
  max-width: 500px;
  text-align: center;
}

.loading-bar {
  height: 8px;
  background-color: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-bottom: 12px;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #2c5ca9 0%, #4a89dc 100%);
  transition: width 0.4s cubic-bezier(0.22, 1, 0.36, 1);
  border-radius: 4px;
}

.loading-text {
  color: #2c3e50;
  font-family: 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 16px;
  font-weight: 500;
  margin: 0;
}

.part-float {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  width: 300px;
  max-width: calc(100% - 32px);
  padding: 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(60, 81, 72, 0.18);
  box-shadow: 0 10px 26px rgba(60, 81, 72, 0.18);
  z-index: 60;
  backdrop-filter: blur(8px);
}

.part-float-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.part-float-title {
  font-size: 14px;
  font-weight: 800;
  color: #2c3e50;
}

.part-float-close {
  width: 28px;
  height: 28px;
  border-radius: 10px;
  border: 1px solid rgba(60, 81, 72, 0.22);
  background: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  line-height: 26px;
  font-size: 18px;
  color: #2c3e50;
}

.part-float-close:hover {
  background: rgba(255, 255, 255, 1);
}

.part-float-body {
  font-size: 13px;
  line-height: 1.65;
  color: #34495e;
  max-height: 52vh;
  overflow: auto;
}

/* 加载动画 */
.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #5D9C7F;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

/* 错误状态样式 */
.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.95);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.error-container {
  text-align: center;
  padding: 20px;
}

.error-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.error-text {
  color: #e74c3c;
  font-size: 16px;
  margin-bottom: 20px;
}

.retry-btn {
  background: #5D9C7F;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.retry-btn:hover {
  background: #4a8a6b;
}

/* 无模型状态样式 */
.no-model-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.no-model-container {
  text-align: center;
  padding: 20px;
}

.no-model-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.no-model-text {
  color: #7f8c8d;
  font-size: 16px;
}

/* 植物信息样式增强 */
.latin-name {
  font-style: italic;
  color: #7f8c8d;
  font-size: 14px;
  margin-bottom: 12px;
}

.plant-characteristics,
.plant-habitat {
  margin: 16px 0;
}

.plant-characteristics h4,
.plant-habitat h4 {
  color: #3A6B54;
  font-size: 14px;
  margin-bottom: 8px;
  font-weight: 600;
}

.plant-characteristics p,
.plant-habitat p {
  font-size: 14px;
  color: #555;
  line-height: 1.6;
}

/* 标签样式增强 */
.tag.conservation {
  background: #e8f5e8;
  color: #2e7d32;
  border: 1px solid #4caf50;
}

.tag.model-type {
  background: #e3f2fd;
  color: #1976d2;
  border: 1px solid #2196f3;
}

.tag.version {
  background: #f3e5f5;
  color: #7b1fa2;
  border: 1px solid #9c27b0;
}

.model-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgdmlld0JveD0iMCAwIDYwIDYwIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiM3YmJmNmEiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTMwIDBjMTYuNTY5IDAgMzAgMTMuNDMxIDMwIDMwdjMwYzAgMTYuNTY5LTEzLjQzMSAzMC0zMCAzMEgzMHYtMzB6bTAgMzVjMTMuODA3IDAgMjUgMTEuMTkzIDI1IDI1di01MGMwLTEzLjgwNy0xMS4xOTMtMjUtMjUtMjV6bTAgNDVjMTEuMTA5IDAgMjAtOC44OTEgMjAtMjB2LTUwYzAtMTEuMTA5LTguODkxLTIwLTIwLTIwdjUwYzAgMTEuMTA5IDguODkxIDIwIDIwIDIweiIvPjwvZz48L2c+PC9zdmc+');
  opacity: 0.3;
  z-index: 0;
}

.corner-decoration {
  position: absolute;
  width: 30px;
  height: 30px;
  border-color: #5D9C7F;
  border-style: solid;
  z-index: 2;
}

.top-left {
  top: 15px;
  left: 15px;
  border-width: 3px 0 0 3px;
  border-radius: 8px 0 0 0;
}

.top-right {
  top: 15px;
  right: 15px;
  border-width: 3px 3px 0 0;
  border-radius: 0 8px 0 0;
}

.bottom-left {
  bottom: 15px;
  left: 15px;
  border-width: 0 0 3px 3px;
  border-radius: 0 0 0 8px;
}

.bottom-right {
  bottom: 15px;
  right: 15px;
  border-width: 0 3px 3px 0;
  border-radius: 0 0 8px 0;
}

/* 旋转控制按钮容器样式 */
.rotation-control-container {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 16px;
  width: 100%;
}

.rotation-control {
  position: absolute;
  left: 50%;
  bottom: 50px; /* 按钮位于模型区域底部上方 50px */
  transform: translateX(-50%);
  padding: 10px 20px;
  background: linear-gradient(135deg, #5D9C7F 0%, #4a8a6b 100%);
  color: white;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(93, 156, 127, 0.3);
  z-index: 200; /* 比 three-container 更高，确保可点击 */
  /* 保证横向展示不换行 */
  white-space: nowrap;
  writing-mode: horizontal-tb;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 120px;
}

.rotation-control:hover {
  background: rgba(46, 89, 71, 0.9);
  transform: translateX(-50%) translateY(-1px);
  box-shadow: 0 6px 16px rgba(93, 156, 127, 0.4);
}

.controls-row {
  position: absolute;
  left: 50%;
  bottom: 50px;
  transform: translateX(-50%);
  display: flex;
  gap: 12px;
  z-index: 210;
}

.shot-control {
  padding: 10px 16px;
  background: linear-gradient(135deg, #4a89dc 0%, #2c5ca9 100%);
  color: white;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(42, 99, 168, 0.3);
}

.shot-control:hover {
  background: linear-gradient(135deg, #3b78c8 0%, #244d8a 100%);
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(42, 99, 168, 0.4);
}

/* 新增：截图按钮定位到 three-container 右上角 */
.shot-control.top-right {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 220; /* 高于角标和three容器内容 */
}

.share-btn {
  padding: 10px 16px;
  background: linear-gradient(135deg, #34a853 0%, #1e7f3d 100%);
  color: white;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(30, 127, 61, 0.3);
}
.share-btn:hover { background: linear-gradient(135deg, #2b944a 0%, #166a31 100%); transform: translateY(-1px); box-shadow: 0 6px 16px rgba(30, 127, 61, 0.4); }
.share-btn:disabled { opacity: .65; cursor: not-allowed; }
.top-right-2 { position: absolute; top: 72px; right: 24px; z-index: 220; }

/* 时间段切换按钮 */
.time-controls { position: absolute; top: 24px; left: 24px; display: flex; gap: 8px; z-index: 220; }
.time-btn { padding: 6px 10px; border-radius: 16px; border: 1px solid #cfe6d8; background: rgba(255,255,255,0.9); color: #3A6B54; cursor: pointer; font-size: 12px; transition: all .2s; }
.time-btn:hover { background: #eaf3ea; }
.time-btn.active { background: #5D9C7F; color: #fff; border-color: #5D9C7F; }

/* 自动模式按钮样式（与 time-btn 协调但有区分度） */
.time-auto-btn {
  padding: 6px 10px;
  border-radius: 16px;
  border: 1px dashed #cfe6d8;
  background: rgba(255,255,255,0.85);
  color: #3A6B54;
  cursor: pointer;
  font-size: 12px;
  transition: all .2s ease;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.time-auto-btn:hover { background: #eaf3ea; }
.time-auto-btn:focus-visible { outline: 2px solid #5D9C7F; outline-offset: 2px; }
.time-auto-btn::before {
  content: '';
  width: 8px; height: 8px;
  border-radius: 50%;
  background: #b0cabc;
  box-shadow: inset 0 0 0 2px rgba(93,156,127,0.15);
  transition: all .2s;
}
.time-auto-btn.on {
  background: #5D9C7F;
  color: #fff;
  border-color: #5D9C7F;
}
.time-auto-btn.on::before {
  background: #ffffff;
  box-shadow: inset 0 0 0 2px rgba(255,255,255,0.3);
}

/* 时间段切换按钮 */
.time-controls { position: absolute; top: 24px; left: 24px; display: flex; gap: 8px; z-index: 220; }
.time-btn { padding: 6px 10px; border-radius: 16px; border: 1px solid #cfe6d8; background: rgba(255,255,255,0.9); color: #3A6B54; cursor: pointer; font-size: 12px; transition: all .2s; }
.time-btn:hover { background: #eaf3ea; }
.time-btn.active { background: #5D9C7F; color: #fff; border-color: #5D9C7F; }

/* 分享海报模板样式（屏幕外隐藏但参与渲染） */
.share-poster-root { position: fixed; left: -9999px; top: 0; width: 750px; background: #fff; padding: 0; }
.poster { width: 750px; border-radius: 16px; overflow: hidden; border: 1px solid #e5e5e5; background: #fff; }
.poster-hero-wrap { width: 100%; height: 420px; overflow: hidden; background: #e8f5e9; }
.poster-hero { width: 100%; height: 100%; object-fit: cover; display: block; }
.poster-info { padding: 20px 24px 8px; }
.poster-title { font-size: 28px; color: #2f4f4f; font-weight: 700; margin-bottom: 8px; }
.poster-latin { font-size: 14px; color: #6b7a7a; font-style: italic; margin: -2px 0 8px; }
.poster-chips { display: flex; gap: 10px; }
.chip { display: inline-flex; align-items: center; padding: 6px 12px; border-radius: 999px; font-size: 14px; font-weight: 600; border: 1px solid transparent; }
.chip.blue { background: #eaf3ff; color: #1a73e8; border-color: #8ab4f8; }
.chip.purple { background: #f5e8ff; color: #8e24aa; border-color: #ce93d8; }
.poster-desc { padding: 6px 24px 0; color: #465; font-size: 16px; line-height: 1.7; max-height: 4.8em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; }
.poster-footer { display: flex; align-items: center; justify-content: space-between; padding: 16px 24px 24px; }
.qr-block { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.qr-img { width: 160px; height: 160px; background: #fff; border: 1px solid #eee; padding: 6px; border-radius: 8px; }
.qr-tip { font-size: 12px; color: #666; }
.brand { color: #4A785E; font-weight: 600; font-size: 14px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.poster-shareline { font-size: 14px; color: #3a6b54; font-weight: 500; max-width: 420px; text-align: right; }

/* AI讲解与二维码区域 */
.ai-qr-section { margin-top: 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ai-controls { display: flex; gap: 8px; flex-wrap: wrap; }
.ai-btn { background: #5D9C7F; color: #fff; border: none; border-radius: 18px; padding: 6px 12px; cursor: pointer; font-size: 13px; box-shadow: 0 2px 8px rgba(60,81,72,0.15); }
.ai-btn:disabled { opacity: .6; cursor: not-allowed; }
.qr-controls { display: flex; }
.qr-btn { background: #2c5ca9; color: #fff; border: none; border-radius: 18px; padding: 6px 12px; cursor: pointer; font-size: 13px; box-shadow: 0 2px 8px rgba(42,99,168,0.15); }

/* 二维码悬浮层 */
.qr-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; z-index: 4000; }
.qr-panel { background: #fff; padding: 16px 16px 12px; border-radius: 16px; width: 360px; box-shadow: 0 16px 48px rgba(0,0,0,0.25); text-align: center; }
.qr-title { font-size: 16px; color: #2f4f4f; font-weight: 600; margin-bottom: 8px; }
.qr-big { width: 300px; height: 300px; background: #fff; border: 1px solid #eee; padding: 8px; border-radius: 12px; }
.qr-actions { display: flex; gap: 10px; justify-content: center; margin-top: 12px; }
.qr-action-btn { background: #4a89dc; color: #fff; border: none; border-radius: 18px; padding: 6px 14px; cursor: pointer; font-size: 13px; }
.qr-action-btn.secondary { background: #9aa7b1; }

/* 保留原有响应式样式 */
@media (max-width: 900px) {
  .three-container {
    height: 400px;
  }
}

.top-bar {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: 18px 32px 0 18px;
  background: rgba(255, 255, 255, 0.85);
  border-bottom: 1px solid rgba(224, 224, 224, 0.5);
  backdrop-filter: blur(10px);
  border-radius: 20px 20px 0 0;
  margin: -40px -32px 0 -32px;
  padding: 24px 32px;
  position: relative;
}

.logo-area {
  cursor: pointer;
  font-size: 44px;
  font-weight: bold;
  color: #2e8b57;
  margin-right: 32px;
  line-height: 1;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  transition: transform 0.3s ease;
}

.logo-area:hover {
  transform: scale(1.03);
}

.logo {
  display: flex;
  align-items: center;
  color: #2e8b57;
  font-size: 44px;
  letter-spacing: 2px;
}

.plant-title {
  flex: 1;
  text-align: center;
  font-size: 40px;
  font-weight: 600;
  color: #3A6B54;
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.recent-slot {
  position: absolute;
  right: 24px;
  top: 18px;
}

/* 新增样式 */
.model-container {
  width: 90%;
  min-height: 320px;
  height: 720px;
  border-radius: 12px;
  overflow: hidden;
}

.model-area {
  position: relative;
  flex: 7.8;
  min-width: 400px;
  min-height: 400px;
  height: 720px; /* three-container 绝对定位填充该高度 */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #eaf3ea;
  border-radius: 24px;
  border: 1px solid #d4e6d9;
  box-shadow: 0 8px 24px rgba(60, 81, 72, 0.08);
  overflow: hidden;
}

.main-content-flex {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: stretch;
  padding: 32px 16px 0 16px;
  gap: 48px;
  max-width: 1600px;
  height: 800px;
  margin: 0 auto;
}

.model-placeholder {
  width: 90%;
  min-height: 320px;
  height: 720px;
  background: #d4e6d9;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #7bbf6a;
  font-size: 22px;
}

.info-card-area {
  flex: 1.3;
  min-width: 320px;
  min-height: 340px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.info-card {
  width: 100%;
  min-height: 340px;
  height: 750px;
  background: white;
  border-radius: 24px;
  box-shadow: 0 8px 24px rgba(60, 81, 72, 0.08);
  padding: 32px 24px 24px 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow: hidden;
  border: 1px solid rgba(228, 240, 232, 0.8);
}

.info-card::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 120px;
  height: 120px;
  background: linear-gradient(135deg, rgba(93, 156, 127, 0.05) 0%, rgba(93, 156, 127, 0) 100%);
  border-radius: 0 0 0 100%;
}

.info-content h3 {
  font-size: 28px;
  color: #3A6B54;
  margin-bottom: 16px;
  position: relative;
  padding-bottom: 10px;
}

.info-content h3::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 40px;
  height: 3px;
  background: #5D9C7F;
  border-radius: 3px;
}

.info-content p {
  font-size: 16px;
  color: #555;
  line-height: 1.8;
  margin-bottom: 24px;
}

.card-arrows {
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: absolute;
  left: 0;
  right: 0;
  bottom: 24px;
  padding: 0 24px;
}

.plant-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.tag {
  background: #eaf3ea;
  color: #3A6B54;
  padding: 6px 12px;
  border-radius: 50px;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.tag:hover {
  background: #d4e6d9;
  transform: translateY(-1px);
}

.arrow-btn {
  background: linear-gradient(135deg, #eaf3ea 0%, #d4e6d9 100%);
  border: none;
  border-radius: 50%;
  width: 44px;
  height: 44px;
  font-size: 24px;
  color: #3A6B54;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(60, 81, 72, 0.1);
}

.arrow-btn:hover {
  background: linear-gradient(135deg, #d4e6d9 0%, #bdd8c6 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(60, 81, 72, 0.15);
}

.video-section {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: flex-start;
  margin: 40px auto 0 auto;
  gap: 40px;
  max-width: 1200px;
}

.video-links {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 220px;
}

.video-link {
  font-size: 16px;
  color: #3A6B54;
  background: #eaf3ea;
  border-radius: 10px;
  padding: 14px 18px;
  margin-bottom: 8px;
  font-weight: 500;
}

.video-player-area {
  flex: 2;
  min-width: 320px;
  background: none;
  border-radius: 0;
  box-shadow: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
}

.video-player {
  width: 100%;
  max-width: 520px;
  height: 280px;
  border-radius: 12px;
  background: #000;
  margin-bottom: 18px;
}

.video-placeholder {
  width: 100%;
  height: 280px;
  background: #d4e6d9;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #7bbf6a;
  font-size: 20px;
  margin-bottom: 18px;
}

.video-switch {
  display: flex;
  gap: 18px;
  margin-top: 8px;
}

.video-switch button {
  background: #eaf3ea;
  border: none;
  border-radius: 18px;
  padding: 8px 22px;
  font-size: 15px;
  color: #3A6B54;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.2s, color 0.2s;
}

.video-switch button.active,
.video-switch button:hover {
  background: #5D9C7F;
  color: #fff;
}

@media (max-width: 1200px) {
  .main-content-flex {
    max-width: 100vw;
    gap: 24px;
    padding: 24px 8px 0 8px;
    height: auto;
  }

  .model-area,
  .info-card-area {
    min-width: 0;
    height: auto;
  }

  .info-card {
    height: auto;
    min-height: 240px;
  }

  .model-area {
    height: 500px;
    min-height: 300px;
  }
}

@media (max-width: 900px) {
  .third-container {
    max-width: 100vw;
    min-width: 0;
    min-height: 0;
    margin: 0;
    padding: 12px 0 0 0;
    border-radius: 0;
  }

  .main-content-flex {
    flex-direction: column;
    gap: 24px;
    padding: 16px;
    margin: 0;
    max-width: 100vw;
    height: auto;
  }

  .model-area,
  .info-card-area {
    min-width: 0;
    width: 100%;
    height: auto;
  }

  .info-card {
    min-height: 240px;
    height: auto;
    border-radius: 16px;
    padding: 24px 16px 24px 16px;
  }

  .three-container {
    border-radius: 16px;
  }

  .model-area {
    height: 350px;
    min-height: 250px;
  }

  .plant-title {
    font-size: 32px;
  }

  /* 移动端调整旋转按钮位置 */
  .rotation-control-container {
    margin-top: 12px;
    order: 1;
  }
}

@media (max-width: 600px) {
  .plant-title {
    font-size: 24px;
  }

  .logo-area,
  .logo {
    font-size: 28px;
  }

  .main-content-flex {
    gap: 16px;
    padding: 12px;
  }

  .info-card {
    padding: 20px 12px 20px 12px;
    border-radius: 12px;
  }

  .three-container {
    font-size: 14px;
    border-radius: 12px;
  }

  .model-area {
    height: 250px;
    border-radius: 12px;
  }

  .arrow-btn {
    width: 36px;
    height: 36px;
    font-size: 20px;
  }

  .rotation-control {
    padding: 8px 16px;
    font-size: 12px;
  }
}

/* 轻提示样式 */
.toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); background: rgba(0,0,0,0.8); color: #fff; padding: 10px 14px; border-radius: 10px; font-size: 14px; z-index: 3000; box-shadow: 0 6px 16px rgba(0,0,0,0.2); }
.toast.success { background: rgba(26, 115, 232, 0.9); }
.toast.error { background: rgba(220, 53, 69, 0.95); }
</style>