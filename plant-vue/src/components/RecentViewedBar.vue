<template>
  <div class="recent-bar" :class="{ dark }" v-if="items.length" ref="rootEl">
    <span class="label">最近浏览：</span>
    <div class="chips" :title="tooltip">
      <button
        v-for="it in displayItems"
        :key="it.id"
        class="chip"
        @click="goDetail(it.id)"
      >
        <span class="dot" aria-hidden="true" />
        <span class="name">{{ truncate(it.name, 10) }}</span>
        <span v-if="it.pinned" class="pin" title="置顶">★</span>
      </button>
      <button v-if="items.length > maxItems" class="chip more" @click="showAll = true">更多…</button>
    </div>
    
    <!-- 下拉面板：显示在导航栏的下方（相对 recent-bar 定位） -->
    <div v-if="showAll" class="dropdown" ref="dropdownRef">
      <div class="dropdown-header">
        <h4>全部最近浏览（{{ items.length }}）</h4>
        <div class="actions">
          <button class="btn link" @click="clearAll">清空</button>
          <button class="btn" @click="showAll = false">关闭</button>
        </div>
      </div>
      <div class="dropdown-body">
        <ul class="list">
          <li v-for="it in items" :key="it.id" class="row">
            <button class="name-btn" @click="goDetail(it.id)">
              <span class="dot" aria-hidden="true" />
              <span class="n">{{ truncate(it.name, 24) }}</span>
            </button>
            <div class="row-actions">
              <button class="btn link" @click="togglePin(it)">{{ it.pinned ? '取消置顶' : '置顶' }}</button>
              <button class="btn link danger" @click="removeOne(it.id)">删除</button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  maxItems: { type: Number, default: 6 },
  dark: { type: Boolean, default: false },
  storageLimit: { type: Number, default: 200 }, // 最大存储条数
  ttlDays: { type: Number, default: 60 }        // 过期天数（<=0 不启用）
})

const router = useRouter()
const items = ref([])
const showAll = ref(false)
const rootEl = ref(null)
const dropdownRef = ref(null)

function readRecent() {
  try {
    const raw = localStorage.getItem('recentlyViewed')
    let arr = raw ? JSON.parse(raw) : []
    if (!Array.isArray(arr)) arr = []
    // TTL 清理
    if (props.ttlDays > 0) {
      const cutoff = Date.now() - props.ttlDays * 24 * 60 * 60 * 1000
      arr = arr.filter(it => !it.ts || it.ts >= cutoff)
    }
    // 去重（按 id 保留最新）
    const seen = new Set()
    const dedup = []
    for (const it of arr) {
      if (!it || !it.id) continue
      if (seen.has(it.id)) continue
      seen.add(it.id)
      dedup.push({ ...it, pinned: !!it.pinned })
    }
    // 置顶项在前，其余保持原顺序，裁剪到存储上限
    const pinned = dedup.filter(i => i.pinned)
    const others = dedup.filter(i => !i.pinned)
    const limited = [...pinned, ...others].slice(0, props.storageLimit)
    // 写回清理后的数据
    writeRecent(limited)
    // 展示层只显示前 maxItems
    items.value = limited
  } catch (_) {
    items.value = []
  }
}

function handleStorage(e) {
  if (e && e.key && e.key !== 'recentlyViewed') return
  readRecent()
}

function truncate(s, n) {
  if (!s) return ''
  const str = String(s)
  return str.length > n ? str.slice(0, n - 1) + '…' : str
}

const displayItems = computed(() => items.value.slice(0, props.maxItems))
const tooltip = computed(() => items.value.map(i => i.name).join('，'))

function goDetail(id) {
  if (!id) return
  router.push({ path: '/third', query: { id } })
}

function writeRecent(arr) {
  try { localStorage.setItem('recentlyViewed', JSON.stringify(arr)) } catch (_) {}
}

function togglePin(it) {
  try {
    const arr = items.value.slice()
    const idx = arr.findIndex(x => x.id === it.id)
    if (idx === -1) return
    arr[idx] = { ...arr[idx], pinned: !arr[idx].pinned }
    // 重新排位：置顶在前
    const pinned = arr.filter(i => i.pinned)
    const others = arr.filter(i => !i.pinned)
    const merged = [...pinned, ...others].slice(0, props.storageLimit)
    writeRecent(merged)
    items.value = merged
  } catch (_) {}
}

function removeOne(id) {
  try {
    const arr = items.value.filter(i => i.id !== id)
    writeRecent(arr)
    items.value = arr
  } catch (_) {}
}

function clearAll() {
  try {
    localStorage.removeItem('recentlyViewed')
    items.value = []
  } catch (_) {}
}

onMounted(() => {
  readRecent()
  window.addEventListener('storage', handleStorage)
  // 点击外部关闭下拉
  document.addEventListener('mousedown', onOutsideClick)
})

onBeforeUnmount(() => {
  window.removeEventListener('storage', handleStorage)
  document.removeEventListener('mousedown', onOutsideClick)
})

function onOutsideClick(e) {
  if (!showAll.value) return
  const root = rootEl.value
  if (root && !root.contains(e.target)) {
    showAll.value = false
  }
}
</script>

<style scoped>
.recent-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(60, 81, 72, 0.08);
  border: 1px solid rgba(60, 81, 72, 0.15);
  max-width: 60vw;
  position: relative; /* 作为下拉的定位参照 */
}
.recent-bar.dark {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.25);
}
.label {
  font-size: 12px;
  white-space: nowrap;
  color: #3A6B54;
}
.recent-bar.dark .label {
  color: #fff;
  opacity: 0.85;
}
.chips {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.chips::-webkit-scrollbar { display: none; }

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(60, 81, 72, 0.2);
  background: #fff;
  color: #3A6B54;
  font-size: 12px;
  cursor: pointer;
  transition: all .2s ease;
}
.dark .chip {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.35);
}
.chip:hover { transform: translateY(-1px); }

.chip.more { background: #fdf5e6; border-color: #f5d48a; color: #ad6800; }
.dark .chip.more { background: rgba(255, 229, 143, 0.2); color: #ffe58f; border-color: rgba(255,229,143,0.35); }

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #5D9C7F;
}
.dark .dot { background: #ffe58f; }

.name { white-space: nowrap; }

.pin { color: #f5a623; font-size: 12px; }

/* 下拉面板（显示在导航栏下方） */
.dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: min(720px, 80vw);
  max-height: 70vh;
  background: #fff;
  border: 1px solid rgba(0,0,0,0.08);
  border-radius: 12px;
  box-shadow: 0 12px 24px rgba(0,0,0,0.18);
  z-index: 1500; /* 高于导航，低于搜索建议(2000) */
  overflow: hidden;
}
.dropdown-header {
  padding: 12px 16px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fafafa;
}
.dropdown-header h4 { margin: 0; font-size: 16px; }
.dropdown-body { padding: 8px 12px 12px; overflow: auto; }
.list { list-style: none; margin: 0; padding: 0; }
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 8px 4px;
  border-bottom: 1px solid #f2f2f2;
}
.name-btn {
  background: transparent;
  border: none;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.row-actions { display: flex; gap: 8px; }
.btn { padding: 6px 10px; border-radius: 6px; border: 1px solid #ddd; background: #fafafa; cursor: pointer; }
.btn.link { border: none; background: transparent; color: #3A6B54; }
.btn.link.danger { color: #d9534f; }
</style>
