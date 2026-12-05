# /herramientas — RECONCILIADO (fusión mejoras-todas, 2026-11-26)

## Estado actual

La reconciliación ya ocurrió en la rama `mejoras-todas`: los archivos
publicados en remoto (db459314) **sí están en este árbol** (venían de
la base, contenido remoto sync #72):

- `frontend/lib/herramientas.ts` — catálogo de 27 herramientas
- `frontend/components/HerramientasSection.tsx`
- `frontend/app/herramientas/page.tsx`
- la versión publicada de `frontend/app/sitemap.ts` (con /herramientas)

## Pack SEO aplicado (rama seo-pack-20261126, 2026-11-26, SIN PUBLICAR)

Fuente: `~/workspace/gemini-tareas/pack-seo-herramientas-2026-11-26.md`
(Gemini, 26 ítems: título ≤60, descripción ≤160, 1 FAQ por herramienta).

Cableado — SIN crear rutas nuevas y SIN romper el 404 de `[slug]`:

- Claves i18n `herramientas.<id>SeoTitle|SeoDesc|SeoFaqQ|SeoFaqA`
  (`frontend/lib/i18n/es.ts` y `en.ts`): ES es copia exacta del pack
  (verificado carácter a carácter contra el archivo fuente; los conteos
  que trae el propio pack están mal en varios ítems — p. ej. invertir
  dice 58/145 y el texto real mide 57/142 —, lo que vale es la longitud
  real); EN es traducción fiel, también dentro de los límites.
- `frontend/lib/herramientasSeo.ts`: adaptador puro i18n → metadatos
  (`getHerramientasSeo`, `herramientasFaqJsonLd`).
- `frontend/app/herramientas/page.tsx`: FAQPage JSON-LD con las 26
  preguntas/respuestas del pack (en español, mismo criterio que
  `generateMetadata`). Es el único consumo en runtime por ahora.
- `frontend/lib/herramientas.test.ts`: test que falla si algún título
  supera 60 caracteres, alguna descripción 160, o falta alguna FAQ
  (ES y EN), más FAQPage con 27 entradas y sin promesas/precios.

Pendiente (sin cambio): `SeoTitle`/`SeoDesc` quedan reservados para las
futuras páginas por herramienta. Cuando el catálogo gane páginas `[slug]`
reales, cada una usará su título/descripción de aquí; entonces sí:
`generateStaticParams()` por herramienta, rutas al sitemap e ItemList
al JSON-LD. Mientras tanto: sin entradas `[slug]` en el sitemap (dan
404) y sin ItemList inventado.

## Lo que sigue sin hacerse (y por qué)

La ruta `frontend/app/herramientas/[slug]/page.tsx` sigue devolviendo
404 para todo slug, **a propósito**: el catálogo real NO tiene
título/descripción/texto por herramienta — solo `id`, `categoria`,
`featureKey`, `href` (la ruta real de la herramienta en la app) y
`free`. Los títulos/descripciones viven en i18n dentro de
`HerramientasSection`, y cada herramienta se abre en su página real
(vía `href`), no en una página propia. Inventar un texto por
herramienta para rellenar `[slug]` violaría la regla de no inventar
contenido. Si algún día el catálogo gana texto propio por herramienta,
entonces sí: `generateStaticParams()` desde `lib/herramientas.ts`,
página por slug con 404 si no existe, y sus rutas al sitemap + ItemList
al JSON-LD. Mientras tanto: sin entradas `[slug]` en el sitemap (dan
404) y sin ItemList inventado.

## Motivo original (histórico, ya resuelto)

En mejoras-v1 (base b1d66d1) esos cuatro archivos no existían: la
sección vivía solo en main remota y traerla estaba bloqueado por un
control de riesgo de ejecución. La Fase 3 dejó solo la estructura de
`[slug]` (plantilla + `generateStaticParams()` vacío + 404 honesto) sin
inventar contenido, y la Fase 5b aplicó lo público a la calculadora de
interés compuesto del héroe (Copiar/Compartir + «Guardar creando
cuenta»); el resto quedó pendiente de esta reconciliación, que ya se
hizo aquí: los archivos llegaron con la base (contenido remoto sync
#72), no por descarga.
