import { useEffect } from 'react'

// TODO: Criar conta em cal.com com contato@previtasaude.com.br,
// criar evento "Demo PreVita — 30 min" e substituir o slug abaixo.
// Também configurar VITE_CAL_SLUG no Vercel após criar a conta.
const CAL_SLUG = import.meta.env.VITE_CAL_SLUG || 'gustavo-previta/demo-previta'

export function CalBookingButton({ label = 'Agendar demonstração', style }) {
  useEffect(() => {
    // Carrega o embed script do Cal.com uma vez
    if (window.Cal) return
    const script = document.createElement('script')
    script.src = 'https://app.cal.com/embed/embed.js'
    script.async = true
    document.head.appendChild(script)

    script.onload = () => {
      window.Cal('init', { origin: 'https://app.cal.com' })
    }
  }, [])

  return (
    <button
      data-cal-link={CAL_SLUG}
      data-cal-config='{"layout":"month_view"}'
      style={{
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
        ...style,
      }}
    >
      {label}
    </button>
  )
}

export function CalBookingInline({ calLink }) {
  useEffect(() => {
    if (!window.Cal) {
      const script = document.createElement('script')
      script.src = 'https://app.cal.com/embed/embed.js'
      script.async = true
      script.onload = () => {
        window.Cal('init', { origin: 'https://app.cal.com' })
        window.Cal('inline', {
          elementOrSelector: '#cal-embed',
          calLink: calLink || CAL_SLUG,
          config: { layout: 'month_view' },
        })
      }
      document.head.appendChild(script)
    } else {
      window.Cal('inline', {
        elementOrSelector: '#cal-embed',
        calLink: calLink || CAL_SLUG,
        config: { layout: 'month_view' },
      })
    }
  }, [calLink])

  return (
    <div
      id="cal-embed"
      style={{ width: '100%', height: 600, borderRadius: 14, overflow: 'hidden' }}
    />
  )
}
