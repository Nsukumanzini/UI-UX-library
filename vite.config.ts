import { defineConfig } from 'vite'
const preview = { allowedHosts: ['.preview.chatgpt.site'] }
export default defineConfig({ server: preview, preview })
