import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/* 产物是单个自包含 HTML：JS/CSS 全部内联。
   输出 IIFE 格式并移除 script 的 module/crossorigin 标记，
   保证 Via 用 file:// 打开时内联脚本可直接执行。 */
function stripModuleAttrs() {
  return {
    name: 'strip-module-attrs',
    apply: 'build',
    enforce: 'post',
    closeBundle() {
      const file = path.resolve(process.cwd(), 'dist/index.html')
      if (!fs.existsSync(file)) return
      let html = fs.readFileSync(file, 'utf-8')

      /* 1. 去掉 module/crossorigin，让内联脚本作为普通脚本执行 */
      html = html.replace(/<script\b[^>]*>/g, (tag) =>
        tag
          .replace(/\s+type="module"/g, '')
          .replace(/\s+crossorigin(?:="[^"]*")?/g, '')
      )

      /* 2. 把内联脚本移到 </body> 前：普通 script 是同步执行的，
            留在 <head> 会在 #root 解析前就运行，React 挂载到 null → 白屏 */
      const m = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/)
      if (m && m.index != null) {
        const block = m[0]
        html = html.slice(0, m.index) + html.slice(m.index + block.length)
        html = html.replace('</body>', () => block + '\n</body>')
      }

      fs.writeFileSync(file, html)
    }
  }
}

export default defineConfig({
  plugins: [
    react(),
    viteSingleFile(),
    stripModuleAttrs()
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        format: 'iife'
      }
    }
  }
})
