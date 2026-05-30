// Uso: <OptimizedLogo height={32} />
// Com vite-imagetools ativo, você pode importar diretamente:
//   import logoWebP from '/public/logo-mark.png?w=96&format=webp'
//   import logoPng  from '/public/logo-mark.png?w=96'
// e usar <picture> com fallback. Por ora usa img com dimensões explícitas
// para evitar CLS (Cumulative Layout Shift).

export function OptimizedLogo({ height = 32, alt = 'PreVita' }) {
  return (
    <img
      src="/logo.jpg"
      alt={alt}
      height={height}
      width={height}
      loading="eager"
      decoding="async"
      style={{ height, width: 'auto' }}
    />
  )
}
