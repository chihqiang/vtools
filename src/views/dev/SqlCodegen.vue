<template>
  <div class="tool-page">
    <div class="tool-card">
      <div class="tool-header">
        <div class="flex items-center gap-3">
          <svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
          <div>
            <h1 class="tool-title">SQL 转结构体</h1>
            <p class="tool-description">
              将 SQL DDL 语句转换为 TypeScript / Go / GORM / XORM 结构体定义
            </p>
          </div>
        </div>
        <button @click="clearAll" class="btn btn-neutral w-fit">清空全部</button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- 左边：输入设置 -->
      <div class="tool-card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="tool-card-title">输入设置</h3>
          <button @click="generate" :disabled="!sqlInput || !selectedLang" class="btn btn-primary">
            生成结构体
          </button>
        </div>

        <div class="mb-4">
          <label class="tool-label">SQL DDL</label>
          <textarea
            v-model="sqlInput"
            placeholder="请输入 SQL DDL 语句..."
            class="tool-input min-h-[300px] font-mono resize-none"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="tool-label">目标语言</label>
            <select v-model="selectedLang" class="tool-input">
              <option v-for="opt in languageOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>
          <div>
            <label class="tool-label">数据库方言</label>
            <select v-model="dialect" class="tool-input">
              <option value="mysql">MySQL</option>
              <option value="postgresql">PostgreSQL</option>
            </select>
          </div>
          <div>
            <label class="tool-label">命名空间 / 包名</label>
            <input v-model="namespace" type="text" placeholder="例如：models" class="tool-input" />
          </div>
          <div>
            <label class="tool-label">数据库名称</label>
            <input v-model="dbName" type="text" placeholder="例如：my_db" class="tool-input" />
          </div>
        </div>
      </div>

      <!-- 右边：结果显示 -->
      <div class="tool-card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="tool-card-title">生成结果</h3>
          <div class="flex gap-2">
            <button @click="copyResult" :disabled="!result" class="btn btn-sm btn-primary">
              复制结果
            </button>
            <button @click="downloadResult" :disabled="!result" class="btn btn-sm btn-success">
              下载结果
            </button>
          </div>
        </div>

        <div v-if="result" class="bg-gray-50 border border-gray-200 rounded-lg p-4 min-h-[300px]">
          <pre class="font-mono text-sm whitespace-pre-wrap break-words">{{ result }}</pre>
        </div>
        <div
          v-else
          class="bg-gray-50 border border-gray-200 rounded-lg p-4 min-h-[300px] flex items-center justify-center"
        >
          <p class="text-gray-500">请输入 SQL DDL 并点击生成按钮</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { generateCode } from 'sql-quicktype'
import { useToast } from '@/composables/useToast'
import { toastCopy } from '@/utils/clipboard'
import { downloader } from '@/utils/file'

const toast = useToast()

const sqlInput = ref('')
const selectedLang = ref('typescript')
const dialect = ref('mysql')
const namespace = ref('')
const dbName = ref('')
const result = ref('')

const languageOptions = [
  { value: 'typescript', label: 'TypeScript' },
  { value: 'go', label: 'Go' },
  { value: 'gorm', label: 'Go GORM' },
  { value: 'xorm', label: 'Go XORM' },
]

const generate = () => {
  if (!sqlInput.value.trim()) {
    toast.error('请输入 SQL DDL 语句')
    return
  }
  try {
    result.value = generateCode(sqlInput.value, {
      language: selectedLang.value as 'typescript' | 'go' | 'gorm' | 'xorm',
      namespace: namespace.value || undefined,
      dialect: dialect.value || undefined,
      dbName: dbName.value || undefined,
    })
    toast.success('生成成功')
  } catch (e) {
    toast.error(`生成失败：${e instanceof Error ? e.message : '未知错误'}`)
  }
}

const copyResult = () => {
  if (!result.value) return
  toastCopy(result.value)
}

const downloadResult = () => {
  if (!result.value) return
  const extMap: Record<string, string> = { typescript: 'ts', go: 'go', gorm: 'go', xorm: 'go' }
  const ext = extMap[selectedLang.value] || 'txt'
  downloader.text(result.value, { filename: `model.${ext}`, mimeType: 'text/plain;charset=utf-8' })
  toast.success('下载成功')
}

const clearAll = () => {
  sqlInput.value = ''
  result.value = ''
  toast.info('已清空全部')
}
</script>

<style scoped>
pre {
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
