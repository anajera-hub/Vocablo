// Cloudflare Pages Function: /api/fuente?f=<fuente>&p=<palabra>
// Intermediario mínimo: solo consulta las direcciones de esta lista (no es un proxy abierto)
// y devuelve la respuesta tal cual, con su content-type, para que el navegador la interprete.

const enc = encodeURIComponent;

const FUENTES = {
  rae:    w => `https://rae-api.com/api/words/${enc(w)}`,            // DLE estructurado (API no oficial)
  dle:    w => `https://dle.rae.es/${enc(w)}`,                       // DLE directo (respaldo)
  dpd:    w => `https://www.rae.es/dpd/${enc(w)}`,                   // Panhispánico de dudas
  wrdef:  w => `https://www.wordreference.com/definicion/${enc(w)}`, // Espasa (vía WordReference)
  wrsin:  w => `https://www.wordreference.com/sinonimos/${enc(w)}`,
  sincom: w => `https://www.sinonimos.com/sinonimo.php?palabra=${enc(w)}`,
  moliner:w => `https://elmariamoliner.es/?lema=${enc(w)}`,           // María Moliner (elmariamoliner.es)
  wikt:   w => `https://es.wiktionary.org/w/api.php?action=parse&format=json&prop=wikitext&redirects=1&page=${enc(w)}`,
};

const PALABRA = /^[\p{L}\p{M}][\p{L}\p{M} '’\-]{0,59}$/u;

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const f = url.searchParams.get('f') || '';
  const p = (url.searchParams.get('p') || '').trim().toLowerCase();
  const comoTexto = url.searchParams.has('texto'); // diagnóstico: devuelve el código fuente tal cual

  let destino;
  if (f === 'molruta') {
    // Diagnóstico: recursos del propio elmariamoliner.es (scripts, API) para estudiar cómo carga las entradas
    const r = url.searchParams.get('r') || '';
    if (!/^\/[\w\-./?=&%]{0,200}$/.test(r)) return new Response('ruta no válida', { status: 400 });
    destino = 'https://elmariamoliner.es' + r;
  } else {
    if (!FUENTES[f]) return new Response('fuente desconocida', { status: 400 });
    if (!PALABRA.test(p)) return new Response('palabra no válida', { status: 400 });
    destino = FUENTES[f](p);
  }
  try {
    const r = await fetch(destino, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
        'Accept': f === 'rae' || f === 'wikt' ? 'application/json' : 'text/html,application/xhtml+xml',
        'Accept-Language': 'es-ES,es;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(9000),
      cf: { cacheTtl: 60 * 60 * 24 * 7, cacheEverything: true }, // una semana en la caché de Cloudflare
    });
    const cuerpo = await r.arrayBuffer();
    if (comoTexto) {
      // Diagnóstico: el código fuente como cadena JSON, para poder leerlo literalmente
      const texto = new TextDecoder().decode(cuerpo);
      const cerca = url.searchParams.get('cerca');
      if (cerca) {
        const trozos = []; let i = -1;
        while (trozos.length < 6 && (i = texto.indexOf(cerca, i + 1)) !== -1) { trozos.push({ en: i, html: texto.slice(Math.max(0, i - 300), i + 1500) }); i += 1500; }
        return Response.json({ destino, estado: r.status, longitud: texto.length, trozos }, { headers: { 'Cache-Control': 'no-store' } });
      }
      const desde = Math.max(0, parseInt(url.searchParams.get('desde') || '0', 10) || 0);
      return Response.json({ destino, estado: r.status, tipo: r.headers.get('content-type'), longitud: texto.length, desde, fuente: texto.slice(desde, desde + 15000) },
        { headers: { 'Cache-Control': 'no-store' } });
    }
    return new Response(cuerpo, {
      status: r.status,
      headers: {
        'Content-Type': r.headers.get('content-type') || 'text/plain',
        'Cache-Control': r.ok ? 'public, max-age=86400' : 'no-store',
        'X-Origen': destino,
      },
    });
  } catch (e) {
    return new Response(`error al consultar ${f}: ${e.message}`, { status: 502 });
  }
}
