export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  nitro: { compressPublicAssets: true },
  routeRules: { '/_nuxt/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } }, '/fonts/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } } },
  modules: ['@nuxt/image', '@nuxtjs/sitemap'],
  site: { url: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000' },
  sitemap: { sources: ['/api/sitemap'], exclude: ['/portal/**', '/apply/**', '/login', '/set-password', '/payment', '/confirmation', '/admin/**'] },
  image: { providers: { payload: { provider: '~/providers/payload' } } },
  css: ['~/assets/css/components.css', '~/assets/css/screens.css', '~/assets/css/main.css', '~/assets/css/public.css'],
  runtimeConfig: {
    revalidateSecret: process.env.NUXT_REVALIDATE_SECRET || '',
    cmsFormSecret: process.env.CMS_FORM_SECRET || '',
    turnstileSecret: process.env.TURNSTILE_SECRET || '',
    payloadInternalUrl: process.env.PAYLOAD_INTERNAL_URL || '',
    payloadPreviewSecret: process.env.PAYLOAD_PREVIEW_SECRET || '',
    public: {
      staging: process.env.NUXT_PUBLIC_STAGING === 'true',
      analyticsDomain: process.env.NUXT_PUBLIC_ANALYTICS_DOMAIN || '',
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY || '',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      payloadUrl: process.env.NUXT_PUBLIC_PAYLOAD_URL || 'http://localhost:3001',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'theme-color', content: '#12163A' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [
        { rel: 'preload', href: '/fonts/inter-latin.woff2', as: 'font', type: 'font/woff2', crossorigin: '' },
        { rel: 'preload', href: '/fonts/inter-tight-latin.woff2', as: 'font', type: 'font/woff2', crossorigin: '' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },


      ],
    },
  },
})
