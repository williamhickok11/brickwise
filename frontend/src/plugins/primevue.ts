import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'
import { definePreset } from '@primevue/themes'
import type { App } from 'vue'

/** Sea teal on slate — primary scale for buttons, links, and focus rings. */
const BrickwisePreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f0fdfa',
      100: '#ccfbf1',
      200: '#99f6e4',
      300: '#5eead4',
      400: '#2dd4bf',
      500: '#0d9488',
      600: '#0f766e',
      700: '#115e59',
      800: '#134e4a',
      900: '#042f2e',
      950: '#022c22',
    },
  },
})

export function setupPrimeVue(app: App) {
  app.use(PrimeVue, {
    theme: {
      preset: BrickwisePreset,
      options: {
        darkModeSelector: false,
        cssLayer: false,
      },
    },
  })
}
