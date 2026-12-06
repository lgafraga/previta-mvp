import { useEffect, useRef, useState } from 'react'

// O slug do evento vem de VITE_CAL_SLUG (ex: "previta/demo-previta").
// Enquanto a conta em cal.com não existir, a variável fica vazia e os
// componentes caem no fallback por e-mail — melhor que levar o visitante
// para uma página 404 do Cal.com.
// Pendente (passo externo): criar a conta em cal.com com
// contato@previtasaude.com.br, criar o evento "Demo PreVita — 30 min" e
// definir VITE_CAL_SLUG no Vercel e no .env.local.
const CAL_SLUG = (import.meta.env.VITE_CAL_SLUG || '').trim()
const CONTACT_EMAIL = 'contato@previtasaude.com.br'
const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Agendar demonstração da PreVita'
)}`

const EMBED_SRC = 'https://app.cal.com/embed/embed.js'

let embedPromise = null

// Carrega o embed do Cal.com uma única vez, mesmo com vários componentes
// montando ao mesmo tempo (o script é assíncrono: checar window.Cal não basta).
function loadCalEmbed() {
  if (window.Cal) return Promise.resolve(window.Cal)
  if (embedPromise) return embedPromise

  embedPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = EMBED_SRC
    script.async = true
    script.onload = () => {
      window.Cal('init', { origin: 'https://app.cal.com' })
      resolve(window.Cal)
    }
    script.onerror = () => {
      embedPromise = null
      script.remove()
      reject(new Error('Falha ao carregar o embed do Cal.com'))
    }
    document.head.appendChild(script)
  })

  return embedPromise
}

const BUTTON_STYLE = {
  fontFamily: "'Inter', sans-serif",
  fontWeight: 600,
  fontSize: 15,
  padding: '14px 28px',
  borderRadius: 10,
  border: 'none',
  cursor: 'pointer',
  color: '#0A2F5E',
  background: '#fff',
  boxShadow: '0 1px 3px rgba(10,47,94,0.08)',
  textDecoration: 'none',
  display: 'inline-block',
}

export function CalBookingButton({ label = 'Agendar demonstração', style }) {
  useEffect(() => {
    if (!CAL_SLUG) return
    loadCalEmbed().catch(() => {})
  }, [])

  // Sem slug configurado: cai para o e-mail de contato.
  if (!CAL_SLUG) {
    return (
      <a href={MAILTO} style={{ ...BUTTON_STYLE, ...style }}>
        {label}
      </a>
    )
  }

  return (
    <button
      data-cal-link={CAL_SLUG}
      data-cal-config='{"layout":"month_view"}'
      style={{ ...BUTTON_STYLE, ...style }}
    >
      {label}
    </button>
  )
}

export function CalBookingInline({ calLink }) {
  const slug = calLink || CAL_SLUG
  const containerRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    const container = containerRef.current

    loadCalEmbed()
      .then((Cal) => {
        if (cancelled || !container) return
        Cal('inline', {
          elementOrSelector: container,
          calLink: slug,
          config: { layout: 'month_view' },
        })
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
      // Evita embeds duplicados quando o slug muda ou o componente remonta.
      if (container) container.innerHTML = ''
    }
  }, [slug])

  if (!slug || failed) {
    return (
      <div
        style={{
          width: '100%',
          padding: '32px 24px',
          borderRadius: 14,
          background: '#F5F8FC',
          fontFamily: "'Inter', sans-serif",
          fontSize: 15,
          color: '#0A2F5E',
          textAlign: 'center',
        }}
      >
        Agende sua demonstração por e-mail:{' '}
        <a href={MAILTO} style={{ color: '#1E4F94', fontWeight: 600 }}>
          {CONTACT_EMAIL}
        </a>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      id="cal-embed"
      style={{ width: '100%', height: 600, borderRadius: 14, overflow: 'hidden' }}
    />
  )
}
