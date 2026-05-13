# PreVita Podcast — Interactive Transcript Player

EP. 01 · Saúde que Escala · "A Semana que Mudou Tudo"

Player web público com transcrição interativa do primeiro episódio do podcast PreVita.

## Stack

- React 19 + Vite 8
- Sem dependências externas além de react/react-dom
- Estilos inline (zero CSS framework)

## Rodar localmente

```bash
cd podcast
npm install
npm run dev
```

Abre em `http://localhost:5173`.

## Build de produção

```bash
npm run build
npm run preview
```

Saída em `podcast/dist/`.

## Deploy

### Vercel

```bash
cd podcast
vercel
```

O `vercel.json` já está configurado (framework Vite, rewrites para SPA).

### Netlify

```bash
cd podcast
netlify deploy --dir=dist --prod
```

Build command: `npm run build` · Publish directory: `dist`

### Qualquer host estático

Copie o conteúdo de `podcast/dist/` para o servidor.

## Edição de conteúdo

- Transcrição: `src/App.jsx` → array `transcript`
- Capítulos: `src/App.jsx` → array `chapters`
- Hero/metadados: `src/App.jsx` → bloco HERO, e `index.html` (meta tags)
