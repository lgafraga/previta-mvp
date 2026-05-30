import { Helmet } from 'react-helmet-async'

export function SEO({
  title = 'PreVita — Prevenção de Glosa e Compliance ANS para Operadoras de Saúde',
  description = 'Plataforma de prevenção de glosa e compliance ANS com IA. Trilha de auditoria criptograficamente verificável. Modelo gain-share sem CAPEX para operadoras regionais.',
  path = '/',
  type = 'website',
}) {
  const url = `https://previtasaude.com.br${path}`
  const ogImage = 'https://previtasaude.com.br/og-image.png'

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MedicalOrganization',
    name: 'PreVita Tecnologia em Saúde',
    url: 'https://previtasaude.com.br',
    email: 'contato@previtasaude.com.br',
    foundingDate: '2026',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Salvador',
      addressRegion: 'BA',
      addressCountry: 'BR',
    },
    description:
      'Plataforma SaaS de compliance regulatório e prevenção de glosa com IA para operadoras de saúde suplementar.',
    sameAs: ['https://linkedin.com/company/previtahealthtech'],
    knowsAbout: ['Saúde Suplementar', 'ANS', 'Compliance Regulatório', 'Prevenção de Glosa'],
  }

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:site_name" content="PreVita" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Classificação PreVita */}
      <meta name="previta:classification" content="Público" />

      {/* JSON-LD */}
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>
  )
}
