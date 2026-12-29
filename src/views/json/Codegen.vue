<template>
  <div class="tool-page">
    <!-- Header -->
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
            <h1 class="tool-title">JSON 转结构体工具</h1>
            <p class="tool-description">将 JSON 数据转换为各种编程语言的结构体定义</p>
          </div>
        </div>
        <button @click="clearAll" class="btn btn-neutral w-fit">清空全部</button>
      </div>
    </div>

    <!-- 主内容区 - 左右布局 -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- 左边：输入设置 -->
      <div class="tool-card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="tool-card-title">输入设置</h3>
          <button
            @click="generateStruct"
            :disabled="!jsonInput || !selectedLanguage || !structName"
            class="btn btn-primary"
          >
            <span v-if="isGenerating">生成中...</span>
            <span v-else>生成结构体</span>
          </button>
        </div>

        <!-- JSON 输入 -->
        <div class="mb-4">
          <label class="tool-label">输入 JSON</label>
          <textarea
            v-model="jsonInput"
            placeholder="请输入 JSON 数据..."
            class="tool-input min-h-[300px] font-mono resize-none"
          ></textarea>
        </div>

        <!-- 语言选择和结构体名称 -->
        <div class="grid grid-cols-1 gap-4">
          <!-- 语言选择 -->
          <div>
            <label class="tool-label">目标语言</label>
            <select v-model="selectedLanguage" class="tool-input">
              <option v-for="lang in availableLanguages" :key="lang.value" :value="lang.value">
                {{ lang.label }}
              </option>
            </select>
          </div>

          <!-- 结构体名称 -->
          <div>
            <label class="tool-label">结构体名称</label>
            <input v-model="structName" type="text" placeholder="例如：Root" class="tool-input" />
          </div>

          <!-- 高级配置 -->
          <div>
            <label class="tool-label">高级配置</label>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- 所有属性可选 -->
              <div>
                <label class="flex items-center gap-2">
                  <input
                    v-model="configOptions.allPropertiesOptional"
                    type="checkbox"
                    class="rounded border-gray-300 text-blue-500 focus:ring-blue-500"
                  />
                  <span class="text-sm text-gray-700">所有属性可选</span>
                </label>
              </div>
              <!-- 按字母顺序排列属性 -->
              <div>
                <label class="flex items-center gap-2">
                  <input
                    v-model="configOptions.alphabetizeProperties"
                    type="checkbox"
                    class="rounded border-gray-300 text-blue-500 focus:ring-blue-500"
                  />
                  <span class="text-sm text-gray-700">按字母顺序排列属性</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右边：结果显示 -->
      <div class="tool-card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="tool-card-title">生成结果</h3>
          <div class="flex gap-2">
            <button @click="copyResult" :disabled="!structResult" class="btn btn-sm btn-primary">
              复制结果
            </button>
            <button
              @click="downloadResult"
              :disabled="!structResult"
              class="btn btn-sm btn-success"
            >
              下载结果
            </button>
          </div>
        </div>

        <!-- 结果显示 -->
        <div
          v-if="structResult"
          class="bg-gray-50 border border-gray-200 rounded-lg p-4 min-h-[300px]"
        >
          <pre class="font-mono text-sm whitespace-pre-wrap break-words">{{ structResult }}</pre>
        </div>
        <div
          v-else
          class="bg-gray-50 border border-gray-200 rounded-lg p-4 min-h-[300px] flex items-center justify-center"
        >
          <p class="text-gray-500">请输入 JSON 数据并点击生成按钮</p>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, watch } from 'vue'
import { quicktype, InputData, jsonInputForTargetLanguage } from 'quicktype-core'
import type { LanguageName } from 'quicktype-core/dist/language/types'
import { useToast } from '@/composables/useToast'
import { toastCopy } from '@/utils/clipboard'

const toast = useToast()

// 输入和设置
const jsonInput = ref('')
const selectedLanguage = ref<LanguageName>('typescript')
const structName = ref('Root')
const structResult = ref('')
const isGenerating = ref(false)
const configOptions = ref({
  allPropertiesOptional: false,
  alphabetizeProperties: true,
})

// 语言类型定义
interface LanguageOption {
  label: string
  value: string
  ext: string
}

// 可用语言列表
const availableLanguages: LanguageOption[] = [
  // 常用语言
  { label: 'TypeScript', value: 'typescript', ext: 'ts' },
  { label: 'JavaScript', value: 'javascript', ext: 'js' },
  { label: 'Python', value: 'python', ext: 'py' },
  { label: 'Java', value: 'java', ext: 'java' },
  { label: 'Go', value: 'go', ext: 'go' },
  { label: 'C#', value: 'csharp', ext: 'cs' },
  { label: 'Rust', value: 'rust', ext: 'rs' },
  { label: 'Swift', value: 'swift', ext: 'swift' },
  { label: 'Kotlin', value: 'kotlin', ext: 'kt' },
  { label: 'PHP', value: 'php', ext: 'php' },
  { label: 'Ruby', value: 'ruby', ext: 'rb' },
  { label: 'Dart', value: 'dart', ext: 'dart' },
  { label: 'C++', value: 'c++', ext: 'cpp' },

  // TypeScript 变体
  { label: 'TypeScript Zod', value: 'typescript-zod', ext: 'ts' },
  { label: 'TypeScript Effect Schema', value: 'typescript-effect-schema', ext: 'ts' },
  { label: 'Flow', value: 'flow', ext: 'js' },

  // JavaScript 变体
  { label: 'JavaScript PropTypes', value: 'javascript-prop-types', ext: 'js' },

  // 函数式语言
  { label: 'Elixir', value: 'elixir', ext: 'ex' },
  { label: 'Elm', value: 'elm', ext: 'elm' },
  { label: 'Haskell', value: 'haskell', ext: 'hs' },
  { label: 'Scala 3', value: 'scala3', ext: 'scala' },

  // 其他
  { label: 'Objective-C', value: 'objective-c', ext: 'm' },
  { label: 'Smithy4a', value: 'smithy4a', ext: 'smithy' },
  { label: 'JSON Schema', value: 'json-schema', ext: 'json' },
]

// 监听配置变化，自动重新生成
watch(
  [() => configOptions.value, () => selectedLanguage.value, () => structName.value],
  async () => {
    if (jsonInput.value && selectedLanguage.value && structName.value && structResult.value) {
      await generateStruct()
    }
  },
  { deep: true },
)

// 生成结构体
const generateStruct = async () => {
  if (!jsonInput.value || !selectedLanguage.value || !structName.value) return
  if (isGenerating.value) return

  isGenerating.value = true

  try {
    JSON.parse(jsonInput.value)
  } catch {
    toast.error('JSON 格式错误，请检查输入')
    isGenerating.value = false
    return
  }

  try {
    // 使用 quicktype-core 的基本 API
    const inputData = new InputData()
    const jsonInputInstance = jsonInputForTargetLanguage(selectedLanguage.value)
    await jsonInputInstance.addSource({
      name: structName.value,
      samples: [jsonInput.value],
    })
    inputData.addInput(jsonInputInstance)

    const result = await quicktype({
      lang: selectedLanguage.value,
      inputData,
      allPropertiesOptional: configOptions.value.allPropertiesOptional,
      alphabetizeProperties: configOptions.value.alphabetizeProperties,
      indentation: '  ',
      rendererOptions: {
        'just-types': true,
        'acronym-style': 'pascal',
        'sort-properties': configOptions.value.alphabetizeProperties,
      },
    })

    structResult.value = result.lines.join('\n')
    toast.success('生成成功')
  } catch (error) {
    console.error('生成错误:', error)
    toast.error('生成失败，请检查输入或尝试其他语言')
  } finally {
    isGenerating.value = false
  }
}

// 复制结果
const copyResult = () => {
  if (!structResult.value) return
  toastCopy(structResult.value)
}

// 下载结果
const downloadResult = () => {
  if (!structResult.value) return

  const language = availableLanguages.find((lang) => lang.value === selectedLanguage.value)
  const extension = language?.ext || 'txt'
  const blob = new Blob([structResult.value], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${structName.value}.${extension}`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)

  toast.success('下载成功')
}

// 清空全部
const clearAll = () => {
  jsonInput.value = ''
  structResult.value = ''
  toast.info('已清空全部')
}
</script>

<style scoped>
pre {
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
