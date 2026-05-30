import { useRef, useState, useEffect } from 'react'
import { useCountUp } from '../hooks/useCountUp'

export function StatCounter({ value, suffix = '', prefix = '', label, duration = 1800 }) {
  const [started, setStarted] = useState(false)
  const ref = useRef(null)
  const count = useCountUp(value, duration, started)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStarted(true) },
      { threshold: 0.5 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} style={{ textAlign: 'center' }}>
      <div style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontWeight: 800,
        fontSize: 48,
        letterSpacing: '-0.02em',
        lineHeight: 1,
        background: 'linear-gradient(135deg, #0A2F5E 0%, #1E4F94 45%, #22C55E 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
      }}>
        {prefix}{count.toLocaleString('pt-BR')}{suffix}
      </div>
      <div style={{ fontSize: 14, color: '#64748B', marginTop: 6 }}>{label}</div>
    </div>
  )
}
