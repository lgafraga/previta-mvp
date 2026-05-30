import { useEffect } from 'react'

// Substituir pelo HubSpot Account ID (gratuito em app.hubspot.com)
// Formato: número de 8 dígitos — configurar VITE_HUBSPOT_ID no Vercel
const HUBSPOT_ID = import.meta.env.VITE_HUBSPOT_ID || ''

export function HubSpotTracking() {
  useEffect(() => {
    if (!HUBSPOT_ID) return
    // Só carrega depois do consent (checar se categoria "analytics" foi aceita)
    const hasConsent = document.cookie.includes('cc_cookie')
    if (!hasConsent) return

    const script = document.createElement('script')
    script.src = `//js.hs-scripts.com/${HUBSPOT_ID}.js`
    script.async = true
    script.defer = true
    script.id = 'hs-script-loader'
    document.head.appendChild(script)
  }, [])

  return null
}
