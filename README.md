# Fluxo

Canvas infinito para gerar vídeo e imagem com IA. Site estático + uma função serverless.

## Publicar na Vercel
1. Envie esta pasta para um repositório no GitHub.
2. Na Vercel: **Add New → Project**, importe o repositório e clique em **Deploy** (Framework: *Other*, sem build).
3. Ou, pela CLI: `npm i -g vercel` e depois `vercel --prod` dentro da pasta.

## Conectar uma API de geração (opcional)
Em **Settings → Environment Variables** crie `GEN_API_URL` e `GEN_API_KEY` e faça um novo deploy.
Sem essas variáveis o app roda em **modo simulado** (prévias ilustrativas).

Contrato esperado da API:
- `POST GEN_API_URL` com `{ mode, model, prompt, aspectRatio, resolution, duration, seed }` → `{ taskId }`
- `GET GEN_API_URL?taskId=...` → `{ status: "QUEUED|RUNNING|SUCCESS|FAILED", progress, url, error }`

Se o seu provedor usa outro formato, ajuste `api/generate.js`.
