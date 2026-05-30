import { SEO } from '../components/SEO'

export function Termos() {
  return (
    <>
      <SEO
        title="Termos de Uso — PreVita"
        description="Termos e condições de uso do site institucional da PreVita Tecnologia em Saúde."
        path="/termos"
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
          Termos de Uso
        </h1>
        <p style={{ color: '#64748B', marginBottom: 40 }}>Atualizados em 30 de maio de 2026</p>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            1. Aceitação
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Ao acessar e utilizar o site previtasaude.com.br, você concorda com estes Termos de Uso.
            O site é operado pela PreVita Tecnologia em Saúde Ltda, CNPJ 66.682.737/0001-40,
            Salvador/BA. Em caso de discordância, por favor encerre o acesso.
          </p>
        </section>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            2. Objeto do site
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Este site tem caráter exclusivamente institucional e informativo. As informações
            disponibilizadas descrevem os serviços e a plataforma SaaS da PreVita para operadoras
            de saúde suplementar. Não constitui oferta de serviço médico, diagnóstico clínico
            ou aconselhamento de saúde.
          </p>
        </section>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            3. Propriedade intelectual
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Todo o conteúdo deste site — textos, logotipos, identidade visual, código-fonte e
            materiais — é de propriedade exclusiva da PreVita ou de seus licenciadores.
            É proibida a reprodução, distribuição ou modificação sem autorização prévia por escrito.
          </p>
        </section>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            4. Limitação de responsabilidade
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            As informações deste site são fornecidas sem garantia de completude ou atualização
            contínua. A PreVita não se responsabiliza por decisões tomadas com base exclusiva
            no conteúdo aqui publicado. Para contratação de serviços, consulte nossa equipe
            comercial em{' '}
            <a href="mailto:contato@previtasaude.com.br" style={{ color: '#1E4F94' }}>
              contato@previtasaude.com.br
            </a>
            .
          </p>
        </section>

        <section style={{ marginBottom: 32 }}>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            5. Links externos
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Este site pode conter links para sites de terceiros. A PreVita não controla esses
            conteúdos e não se responsabiliza por suas práticas de privacidade ou precisão.
          </p>
        </section>

        <section>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            marginBottom: 12,
          }}>
            6. Foro e lei aplicável
          </h2>
          <p style={{ lineHeight: 1.7, color: '#334155' }}>
            Estes Termos são regidos pelas leis brasileiras. Fica eleito o foro da Comarca de
            Salvador/BA para dirimir eventuais controvérsias, com renúncia a qualquer outro,
            por mais privilegiado que seja.
          </p>
        </section>
      </main>
    </>
  )
}
