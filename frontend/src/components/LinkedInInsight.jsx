import { useEffect } from 'react'

// Substituir pelo Partner ID do LinkedIn Campaign Manager
// Obtido em: linkedin.com/campaignmanager > Account Assets > Insight Tag
// Configurar VITE_LI_PARTNER_ID no Vercel
const LI_PARTNER_ID = import.meta.env.VITE_LI_PARTNER_ID || ''

export function LinkedInInsight() {
  useEffect(() => {
    if (!LI_PARTNER_ID) return

    window._linkedin_partner_id = LI_PARTNER_ID
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || []
    window._linkedin_data_partner_ids.push(LI_PARTNER_ID)

    const script = document.createElement('script')
    script.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js'
    script.async = true
    document.head.appendChild(script)
  }, [])

  // Pixel de fallback para navegadores sem JS
  return (
    <noscript>
      <img
        height="1"
        width="1"
        style={{ display: 'none' }}
        alt=""
        src={`https://px.ads.linkedin.com/collect/?pid=${LI_PARTNER_ID}&fmt=gif`}
      />
    </noscript>
  )
}
