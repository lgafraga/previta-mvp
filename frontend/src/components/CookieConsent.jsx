import { useEffect } from 'react'
import 'vanilla-cookieconsent/dist/cookieconsent.css'

export function CookieConsent() {
  useEffect(() => {
    import('vanilla-cookieconsent').then(({ run }) => {
      run({
        guiOptions: {
          consentModal: {
            layout: 'box',
            position: 'bottom right',
            equalWeightButtons: false,
          },
          preferencesModal: { layout: 'box' },
        },
        categories: {
          necessary: {
            enabled: true,
            readOnly: true,
          },
          analytics: {
            enabled: false,
            autoClear: {
              cookies: [{ name: /^(_ga|_gid|ph_|posthog)/ }],
            },
          },
          marketing: {
            enabled: false,
            autoClear: {
              cookies: [{ name: /^(li_|LinkedIn|_li|JSESSIONID)/ }],
            },
          },
        },
        language: {
          default: 'pt',
          translations: {
            pt: {
              consentModal: {
                title: 'Usamos cookies',
                description:
                  'Utilizamos cookies para analisar o uso do site e melhorar sua experiência. Consulte nossa <a href="/privacidade">Política de Privacidade</a>.',
                acceptAllBtn: 'Aceitar todos',
                acceptNecessaryBtn: 'Somente necessários',
                showPreferencesBtn: 'Preferências',
              },
              preferencesModal: {
                title: 'Preferências de cookies',
                acceptAllBtn: 'Aceitar todos',
                acceptNecessaryBtn: 'Somente necessários',
                savePreferencesBtn: 'Salvar preferências',
                sections: [
                  {
                    title: 'Cookies necessários',
                    description: 'Essenciais para o funcionamento do site.',
                    linkedCategory: 'necessary',
                  },
                  {
                    title: 'Cookies de análise',
                    description:
                      'Usamos PostHog para entender como visitantes navegam no site (session recording, heatmaps). Dados anonimizados.',
                    linkedCategory: 'analytics',
                  },
                  {
                    title: 'Cookies de marketing',
                    description:
                      'LinkedIn Insight Tag para anúncios relevantes a profissionais de saúde.',
                    linkedCategory: 'marketing',
                  },
                ],
              },
            },
          },
        },
        onFirstConsent: ({ cookie }) => {
          if (cookie.categories.includes('analytics')) {
            window.__posthog_consent__ = true
            window.posthog?.opt_in_capturing()
          }
        },
        onChange: ({ cookie }) => {
          if (!cookie.categories.includes('analytics')) {
            window.posthog?.opt_out_capturing()
          }
        },
      })
    })
  }, [])

  return null
}
