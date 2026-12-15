import { createApp } from 'vue'

import '@fontsource-variable/source-serif-4'
import './assets/theme.css'
import './assets/base.css'
import './assets/motion.css'

import App from './App.vue'
import { useTheme } from './composables/useTheme'
import { installDesktop } from './desktop/installDesktop'
import router from './router'

installDesktop()

// Applied before mounting so the window does not flash the wrong theme
useTheme()

const app = createApp(App)

app.use(router)

app.mount('#app')
