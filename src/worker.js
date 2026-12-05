// Punto de entrada para Cloudflare Workers (con recursos estáticos).
// Sirve public/ y atiende /api/fuente con el mismo código que la Pages Function.
import { onRequestGet } from '../functions/api/fuente.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/fuente') {
      if (request.method !== 'GET') return new Response('método no permitido', { status: 405 });
      return onRequestGet({ request });
    }
    return env.ASSETS.fetch(request);
  },
};
