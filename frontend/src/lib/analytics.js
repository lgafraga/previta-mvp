import posthog from 'posthog-js'

// Substituir pela Project API Key do PostHog (posthog.com, free tier)
// Configurar na variável de ambiente VITE_POSTHOG_KEY no Vercel
const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY || ''
const POSTHOG_HOST = import.meta.env.VITE_POSTHOG_HOST || 'https://app.posthog.com'

export function initPostHog() {
  if (!POSTHOG_KEY) return

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    // Mascarar campos sensíveis por padrão (LGPD)
    session_recording: {
      maskAllInputs: true,
      maskInputFn: (text, element) => {
        if (element?.type === 'email' || element?.type === 'tel') return '***'
        return text
      },
    },
    // Não capturar até consent (integração com cookie consent)
    opt_out_capturing_by_default: true,
    capture_pageview: true,
    capture_pageleave: true,
    loaded: (ph) => {
      if (import.meta.env.DEV) ph.debug()
    },
  })
}

export function trackEvent(event, properties = {}) {
  posthog.capture(event, properties)
}

export function identifyUser(id, traits = {}) {
  posthog.identify(id, traits)
}

export { posthog }
