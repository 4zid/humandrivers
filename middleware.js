// Vercel Routing Middleware: elige el idioma inicial según el país del visitante.
// Si cambiás la lista de países, cambiala también en cloudflare/worker.js.
// Prioridad: 1) lo que la persona eligió en el switch (cookie hd_lang), 2) país hispanohablante -> /es/, 3) inglés.
export const config = { matcher: '/' };

const ES_COUNTRIES = new Set([
  'AR', 'BO', 'CL', 'CO', 'CR', 'CU', 'DO', 'EC', 'ES', 'GQ', 'GT',
  'HN', 'MX', 'NI', 'PA', 'PE', 'PR', 'PY', 'SV', 'UY', 'VE',
]);

export default function middleware(request) {
  const cookie = request.headers.get('cookie') || '';
  const chosen = /(?:^|;\s*)hd_lang=(en|es)/.exec(cookie)?.[1];
  const country = (request.headers.get('x-vercel-ip-country') || '').toUpperCase();
  const lang = chosen || (ES_COUNTRIES.has(country) ? 'es' : 'en');
  if (lang === 'es') {
    return Response.redirect(new URL('/es/', request.url), 307);
  }
  return new Response(null, { headers: { 'x-middleware-next': '1' } });
}
