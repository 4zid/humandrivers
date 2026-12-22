// Cloudflare Worker: misma redirección por idioma que middleware.js (Vercel).
// Solo corre en "/" (run_worker_first en wrangler.jsonc); el resto lo sirve Cloudflare como estático.
// Prioridad: 1) lo que la persona eligió en el switch (cookie hd_lang), 2) país hispanohablante -> /es/, 3) inglés.
const ES_COUNTRIES = new Set([
  'AR', 'BO', 'CL', 'CO', 'CR', 'CU', 'DO', 'EC', 'ES', 'GQ', 'GT',
  'HN', 'MX', 'NI', 'PA', 'PE', 'PR', 'PY', 'SV', 'UY', 'VE',
]);

function pickLang(cookieHeader, country) {
  const chosen = /(?:^|;\s*)hd_lang=(en|es)/.exec(cookieHeader || '')?.[1];
  return chosen || (ES_COUNTRIES.has((country || '').toUpperCase()) ? 'es' : 'en');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/') {
      const lang = pickLang(request.headers.get('cookie'), request.cf?.country);
      if (lang === 'es') {
        return new Response(null, {
          status: 307,
          headers: { Location: '/es/', Vary: 'Cookie', 'Cache-Control': 'private, no-store' },
        });
      }
      const res = await env.ASSETS.fetch(request);
      const out = new Response(res.body, res);
      out.headers.set('Cache-Control', 'private, no-store');
      out.headers.append('Vary', 'Cookie');
      return out;
    }
    return env.ASSETS.fetch(request);
  },
};
