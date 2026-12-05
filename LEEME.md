# Vocablo

Buscador de palabras: DLE, otro diccionario (solo si el DLE no tiene la palabra), Panhispánico de dudas, y sinónimos y antónimos fusionados.

## Estructura

- `public/index.html`: la web completa. Interpreta en el navegador lo que devuelve cada fuente.
- `functions/api/fuente.js`: intermediario que consulta las fuentes autorizadas. Lo necesita la web porque el navegador no puede leer esas páginas directamente.

## Publicar en Cloudflare Pages

La subida arrastrando la carpeta en el panel **no** admite Functions. Elige una de estas dos vías:

- **Con Wrangler**, desde esta carpeta: `npx wrangler pages deploy public --project-name vocablo`. Wrangler detecta solo la carpeta `functions/`.
- **Con Git:** sube esta carpeta a un repositorio y conéctalo en Pages. Deja el comando de compilación vacío y pon `public` como directorio de salida.

## Fuentes

| Apartado | Fuente |
|---|---|
| Significado | rae-api.com, que da el DLE en JSON e incluye los sinónimos de la RAE. Si no responde, se lee dle.rae.es directamente. |
| Otro diccionario | María Moliner (elmariamoliner.es, 1.ª ed.); si no está, Espasa a través de WordReference y, si tampoco, Wikcionario. |
| Dudas | rae.es/dpd |
| Sinónimos y antónimos | RAE, WordReference, sinonimos.com y Wikcionario. Se eliminan los duplicados y se ordenan según en cuántas fuentes aparece cada palabra. |

## Diagnóstico

Añade `&diag` a la dirección, por ejemplo `/?p=notorio&diag`. Aparecerá una tabla con el estado HTTP de cada fuente y cuántos elementos se han extraído de cada una. Si un apartado sale vacío sin motivo, esa tabla indica qué fuente ha fallado.
