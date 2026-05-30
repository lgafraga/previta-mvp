import { SEO } from '../components/SEO'

export function Privacidade() {
  return (
    <>
      <SEO
        title="Política de Privacidade — PreVita"
        description="Como a PreVita coleta, usa e protege seus dados pessoais conforme a LGPD."
        path="/privacidade"
      />
      <main style={{
        maxWidth: 720,
        margin: '0 auto',
        padding: '96px 32px',
        fontFamily: "'Inter', sans-serif",
        color: '#0F172A',
      }}>
        <h1 style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontWeight: 800,
          fontSize: 36,
          letterSpacing: '-0.02em',
          marginBottom: 8,
        }}>
          Política de Privacidade
        </h1>
        <p style={{ color: '#64748B', marginBottom: 40 }}>Atualizada em 30 de maio de 2026</p>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            1. Controlador dos dados
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            PreVita Tecnologia em Saúde Ltda, CNPJ 66.682.737/0001-40, com sede na Av. Prof.
            Magalhães Neto, 1.550, Edif. Premier Tower, Pituba, Salvador/BA, CEP 41.810-012.
            Contato:{' '}
            <a href="mailto:contato@previtasaude.com.br" style={{ color: '#1E4F94' }}>
              contato@previtasaude.com.br
            </a>
          </p>
        </section>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            2. Dados coletados
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Coletamos apenas: (a) dados de navegação anonimizados via PostHog quando o usuário
            consente; (b) endereço de email fornecido voluntariamente em formulários de contato;
            (c) dados técnicos de sessão necessários para funcionamento do site (cookies necessários).
            Não coletamos dados sensíveis de saúde neste site institucional.
          </p>
        </section>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            3. Finalidade e base legal
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Dados de navegação são tratados com base no consentimento (LGPD Art. 7º, I) para
            melhoria do site. Emails são tratados com base no legítimo interesse para responder
            solicitações (Art. 7º, IX). Você pode retirar o consentimento a qualquer momento
            nas preferências de cookies.
          </p>
        </section>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            4. Seus direitos (LGPD Art. 18)
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Você tem direito a confirmar a existência de tratamento, acessar seus dados,
            corrigi-los, solicitar anonimização ou eliminação, portabilidade e revogação do
            consentimento. Envie solicitações para{' '}
            <a href="mailto:contato@previtasaude.com.br" style={{ color: '#1E4F94' }}>
              contato@previtasaude.com.br
            </a>
            . Respondemos em até 15 dias.
          </p>
        </section>

        <section>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            5. Retenção e segurança
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Dados de navegação são retidos por 90 dias. Emails são retidos pelo tempo necessário
            para resposta e até 2 anos para fins de registro. Utilizamos criptografia em trânsito
            (TLS 1.3) e controles de acesso. A plataforma está hospedada na Vercel (EUA) com
            adequações do GDPR aplicáveis.
          </p>
        </section>
      </main>
    </>
  )
}
