export function ErrorPage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Inter', sans-serif",
      background: '#F8FAFC',
      color: '#0F172A',
      gap: 16,
      padding: 32,
      textAlign: 'center',
    }}>
      <div style={{ fontSize: 48 }}>🛡️</div>
      <h1 style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 28 }}>
        Algo deu errado
      </h1>
      <p style={{ color: '#64748B', maxWidth: 400 }}>
        Nosso time foi notificado automaticamente. Tente recarregar a página.
      </p>
      <button
        onClick={() => window.location.reload()}
        style={{
          background: 'linear-gradient(135deg, #0A2F5E 0%, #1E4F94 45%, #22C55E 100%)',
          color: '#fff',
          border: 'none',
          borderRadius: 10,
          padding: '12px 24px',
          fontWeight: 600,
          cursor: 'pointer',
          fontSize: 15,
        }}
      >
        Recarregar página
      </button>
    </div>
  )
}
