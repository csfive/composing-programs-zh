import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'composing-programs-zh',
    compatibilityDate: '2026-12-08',
    domains: ['composingprograms.csfive.org'],
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: '404-page',
    },
  },
})
