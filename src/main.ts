import { createApp } from 'vue'

import '@fontsource-variable/source-serif-4'
import './assets/theme.css'
import './assets/base.css'
import './assets/motion.css'

import App from './App.vue'
import { useAppearance } from './composables/useAppearance'
import { installDesktop } from './desktop/installDesktop'
import router from './router'

installDesktop()

// The copy of the look is applied before mounting so the window does not flash the wrong colors;
// then the service says what is kept
const { load: loadAppearance } = useAppearance()
void loadAppearance()

const app = createApp(App)

app.use(router)

app.mount('#app')
