# Human Drives · landing

Landing de Human Drives (orientación de carrera y talento). Astro estático, sin dependencias de runtime.

```bash
npm install
npm run dev     # http://localhost:4321
npm run build   # genera dist/ (deploy directo en Vercel o Cloudflare Pages)
```

- Marca: colores, DM Sans y logo vectorizado desde el manual de marca (`src/components/Logo.astro`, `Compass.astro`).
- Contenido: tomado del doc "[Human Driver] Web_Texto_Borrador". Programas y Resultados quedan fuera hasta tener datos reales.
- Ilustraciones: generadas con Higgsfield (`public/img`).
- Pendientes: destino real del CTA (WhatsApp / mail / formulario) y foto de Ignacio (ver `TODO` en `src/pages/index.astro`).

## Deploy en Cloudflare (Workers)

- Workers & Pages → Create → Import a repository → `4zid/humandrivers`, rama `claude/project-thread-7s9sw6`.
- Build command: `npm run build` · Deploy command: `npx wrangler deploy` (lee `wrangler.jsonc`).
- `cloudflare/worker.js` hace la redirección por país/cookie en `/`; el resto se sirve estático desde `dist/`.
- Vercel sigue usando `middleware.js` (misma lógica).
