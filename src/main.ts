import { createApp } from 'vue'
import '@fontsource/stix-two-text/latin-400.css'
import '@fontsource/stix-two-text/greek-400.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import './style.css'
import './sizes.css'
import './pages.css'
import './store.css'
import './archive.css'
import App from './App.vue'

createApp(App).mount('#app')

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // Storage can be disabled. The online game still works in this case.
    })
  })
}
