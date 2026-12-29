<template>
  <div class="tool-page">
    <div class="tool-workspace flex-1">
      <!-- 顶栏：标题 + 全部操作 -->
      <div class="workbench-bar">
        <div class="workbench-brand">
          <svg
            class="w-5 h-5 text-blue-600 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
          <h1 class="workbench-title">JSON 格式化</h1>
          <span class="workbench-subtitle hidden sm:inline">格式化、压缩、转义与高亮预览</span>
        </div>
        <div class="workbench-actions">
          <button @click="formatJson" class="btn btn-sm btn-primary">格式化</button>
          <button @click="minifyJson" class="btn btn-sm btn-ghost">压缩</button>
          <button @click="escapeJson" class="btn btn-sm btn-ghost" title="将 JSON 转义为字符串">
            转义
          </button>
          <button
            @click="unescapeJson"
            class="btn btn-sm btn-ghost"
            title="将转义字符串还原为 JSON"
          >
            反转义
          </button>
          <span class="workbench-divider"></span>
          <button @click="copyOutput" class="btn btn-sm btn-secondary">复制</button>
          <button @click="downloadJson" class="btn btn-sm btn-ghost">下载</button>
          <button @click="clearInput" class="btn btn-sm btn-ghost hover:text-red-600">清空</button>
        </div>
      </div>

      <!-- 输入区与预览区并排 -->
      <div class="workbench-split">
        <!-- 输入 -->
        <div class="workbench-pane">
          <div class="workbench-pane-bar">
            <span class="workbench-pane-label">
              <span class="pane-dot bg-blue-500"></span>
              输入 JSON
              <span
                v-if="inputJson.trim()"
                :class="[
                  'text-xs px-1.5 py-0.5 rounded',
                  errorMessage ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600',
                ]"
              >
                {{ errorMessage ? '格式错误' : '格式正确' }}
              </span>
            </span>
            <span>{{ lineCount }} 行</span>
          </div>
          <textarea
            v-model="inputJson"
            placeholder="请输入或粘贴 JSON 字符串..."
            class="workbench-editor"
            spellcheck="false"
          />
        </div>

        <!-- 预览 -->
        <div class="workbench-pane">
          <div class="workbench-pane-bar">
            <span class="workbench-pane-label">
              <span class="pane-dot bg-green-500"></span>
              预览结果
            </span>
            <div class="flex items-center gap-1.5">
              <span>展开</span>
              <select
                v-model.number="currentExpandDepth"
                class="text-xs border border-gray-300 rounded-md px-2 py-0.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              >
                <option :value="0">折叠</option>
                <option :value="1">1 层</option>
                <option :value="2">2 层</option>
                <option :value="3">3 层</option>
                <option :value="5">5 层</option>
                <option :value="10">全部</option>
              </select>
            </div>
          </div>
          <div class="flex-1 min-h-0 overflow-auto">
            <div v-if="parsedJson !== null" class="p-3">
              <json-viewer
                :key="currentExpandDepth"
                :value="parsedJson"
                :expand-depth="currentExpandDepth"
                copyable
                sort
              />
            </div>
            <div
              v-else
              class="flex flex-col items-center justify-center text-gray-400 gap-2 h-full"
            >
              <svg
                class="w-10 h-10 opacity-40"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 7h18M3 12h18M3 17h18" />
              </svg>
              <span class="text-xs">等待输入有效的 JSON</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部状态栏 -->
      <div class="workbench-status">
        <span v-if="errorMessage" class="text-red-600 truncate">⚠ {{ errorMessage }}</span>
        <span v-else-if="inputSizeWarning" class="text-amber-600">{{ inputSizeWarning }}</span>
        <span v-else>所有处理均在本地浏览器完成</span>
        <span class="whitespace-nowrap">{{ charCount }} 字符 · {{ lineCount }} 行</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { downloader } from '@/utils/file'
import { ref, computed, watch, onUnmounted } from 'vue'
import JsonViewer from 'vue-json-viewer'
import 'vue-json-viewer/style.css'
import { useToast } from '@/composables/useToast'
import { debounce } from '@/utils/debounce'
import { toastCopy } from '@/utils/clipboard'
import { getCurrentDateTime } from '@/utils/date'
import { useJsonWorker } from '@/composables/useJsonWorker'

const toast = useToast()
const { parseJSON, terminate: terminateWorker } = useJsonWorker()
const inputJson = ref('')
const parsedJson = ref<unknown>(null)
const errorMessage = ref('')
const inputSizeWarning = ref('')

// 展开层级
const currentExpandDepth = ref(1)

const charCount = computed(() => inputJson.value.length)
const lineCount = computed(() => (inputJson.value ? inputJson.value.split('\n').length : 0))

watch(inputJson, (v) => {
  const len = v.length
  if (len > 5 * 1024 * 1024)
    inputSizeWarning.value = `${(len / 1024 / 1024).toFixed(1)}MB，解析可能较慢`
  else if (len > 1024 * 1024) inputSizeWarning.value = `${(len / 1024 / 1024).toFixed(1)}MB`
  else inputSizeWarning.value = ''
})

const getErrorMsg = (e: unknown) => `JSON 解析错误：${e instanceof Error ? e.message : '未知错误'}`

// 防抖解析 JSON
const parseJsonDebounced = debounce(async () => {
  if (!inputJson.value.trim()) {
    parsedJson.value = null
    errorMessage.value = ''
    return
  }
  try {
    parsedJson.value = await parseJSON(inputJson.value)
    errorMessage.value = ''
  } catch (e) {
    parsedJson.value = null
    errorMessage.value = getErrorMsg(e)
  }
}, 300)

watch(inputJson, () => parseJsonDebounced())

onUnmounted(() => {
  ;(parseJsonDebounced as unknown as { cancel: () => void }).cancel()
  terminateWorker()
})

// 格式化 / 压缩 / 转义 / 反转义 / 清空
const formatJson = () => {
  try {
    if (!inputJson.value.trim()) {
      toast.error('请输入 JSON 字符串')
      return
    }
    const parsed = JSON.parse(inputJson.value)
    inputJson.value = JSON.stringify(parsed, null, 2)
    parsedJson.value = parsed
    errorMessage.value = ''
    toast.success('格式化成功')
  } catch (e) {
    errorMessage.value = getErrorMsg(e)
    toast.error('格式化失败')
  }
}

const minifyJson = () => {
  try {
    if (!inputJson.value.trim()) return toast.error('请输入 JSON 字符串')
    const parsed = JSON.parse(inputJson.value)
    inputJson.value = JSON.stringify(parsed)
    parsedJson.value = parsed
    errorMessage.value = ''
    toast.success('压缩成功')
  } catch (e) {
    errorMessage.value = getErrorMsg(e)
    toast.error('压缩失败')
  }
}

const escapeJson = () => {
  try {
    if (!inputJson.value.trim()) return toast.error('请输入 JSON 字符串')
    // 先解析确保是有效 JSON，再转义
    const parsed = JSON.parse(inputJson.value)
    const formatted = JSON.stringify(parsed, null, 2)
    inputJson.value = JSON.stringify(formatted)
    toast.success('转义成功')
  } catch (e) {
    errorMessage.value = getErrorMsg(e)
    toast.error('转义失败：JSON 格式错误')
  }
}

const unescapeJson = () => {
  try {
    if (!inputJson.value.trim()) return toast.error('请输入字符串')
    // 尝试解析外层字符串
    const unescaped = JSON.parse(inputJson.value)
    if (typeof unescaped !== 'string') {
      toast.error('输入不是转义字符串')
      return
    }
    inputJson.value = unescaped
    toast.success('反转义成功')
  } catch (e) {
    errorMessage.value = getErrorMsg(e)
    toast.error('反转义失败')
  }
}

const clearInput = () => {
  inputJson.value = ''
  parsedJson.value = null
  errorMessage.value = ''
  toast.warning('已清空')
}

// 复制 / 下载
const copyOutput = () => {
  if (!parsedJson.value) return toast.error('没有可复制的内容')
  toastCopy(JSON.stringify(parsedJson.value, null, 2), 'JSON')
}

const downloadJson = () => {
  if (!parsedJson.value) return toast.error('没有可下载的内容')
  try {
    downloader.json(parsedJson.value, {
      filename: `formatted-${getCurrentDateTime()}.json`,
    })
    toast.success('下载成功')
  } catch {
    toast.error('下载失败')
  }
}
</script>

<style scoped>
textarea {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', 'source-code-pro', monospace;
  line-height: 1.5;
  tab-size: 2;
}
</style>
