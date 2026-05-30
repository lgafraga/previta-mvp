import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App'
import { Privacidade } from './pages/Privacidade'
import { Termos } from './pages/Termos'
import './index.css'
import './styles/cookieconsent-override.css'
import { initLenis } from './lib/lenis'
import { initPostHog } from './lib/analytics'
import { initSentry } from './lib/monitoring'
import { inject as injectVercelAnalytics } from '@vercel/analytics'
import { injectSpeedInsights } from '@vercel/speed-insights'

// Inicializar na ordem correta
initSentry()          // 1. Monitoramento primeiro (captura erros de init)
initPostHog()         // 2. Analytics (opt-out por padrão até consent)
injectVercelAnalytics()
injectSpeedInsights()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="/termos" element={<Termos />} />
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
)

initLenis()           // 3. Scroll suave após render
