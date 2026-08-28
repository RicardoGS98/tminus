# T−MINUS

**https://tminus-tau.vercel.app** · en · es · pt · fr · de

Cuenta atrás en vivo hacia una fecha y hora exacta.

Fijas el objetivo **eligiendo la zona horaria de esa hora** (p. ej. «1 sep 2026,
10:00 en Europe/Madrid») y la web cuenta el tiempo restante **contra el reloj real
de quien la mira**. Compartes el enlace y alguien en México ve el mismo instante,
no la misma hora de pared.

## Cómo está hecho

Una plantilla única se expande a una página estática por idioma. El visitante
recibe **una sola petición** de ~31 KB (~9 KB con Brotli) con el texto ya
traducido: sin dependencias, sin fuentes externas, sin recursos adicionales.

```
src/index.html   plantilla: markup + CSS + JS, con tokens {{clave}}
src/i18n.json    diccionario de los cinco idiomas
build.mjs        generador, sin dependencias
dist/            salida: /  /es  /pt  /fr  /de  + robots.txt + sitemap.xml
```

- **Zonas horarias:** `Intl.DateTimeFormat` con dos pasadas para resolver los
  saltos de horario de verano. Sin librerías de fechas. Cubierto por `test/`.
- **Tick:** `setTimeout` autocorregido alineado al segundo real; se pausa con la
  pestaña oculta y recalcula al volver, así no hay deriva cuando el móvil duerme.
- **Escala del reloj:** el número de dígitos cambia cuánto ocupa la línea, así que
  el factor `--k` la encoge cuando los días llegan a 3 o 4 cifras.
- **Persistencia:** `localStorage` (`tminus.v1`), varios contadores guardados.
- **Compartir:** el estado vive en la URL, así que no hay backend ni base de datos.

Lighthouse 100/100/100/100 en móvil y escritorio.

## Formato de la URL

```
/es?t=2026-09-01T10:00&tz=Europe/Madrid&n=Lanzamiento
```

| Parámetro | Qué es | Obligatorio |
|---|---|---|
| `t` | Hora de pared `YYYY-MM-DDTHH:mm`, **sin** `Z` ni desfase | sí |
| `tz` | Zona horaria IANA de esa hora | sí |
| `n` | Nombre del evento (máx. 60 caracteres) | no |

Si faltan `t` o `tz`, se carga el último contador guardado en el navegador.
Cambiar de idioma conserva la query, así que no se pierde la cuenta atrás.

## Idiomas y SEO

`/` sirve la versión en inglés y hace de `x-default`; el resto cuelga de `/es`,
`/pt`, `/fr`, `/de`. Cada página lleva su `canonical`, el juego completo de
`hreflang`, Open Graph con su locale y JSON-LD `WebApplication`. El `sitemap.xml`
declara las cinco URLs con sus alternates.

No hay redirección automática por idioma: Google la desaconseja explícitamente.
El cambio se hace desde el selector de la cabecera.

Para añadir un idioma: una clave nueva en `src/i18n.json` y su código en `ORDER`
dentro de `build.mjs`. El build falla si falta alguna clave de traducción.

**Hueco conocido:** no hay `og:image`. Las redes quieren PNG/JPG y generarlo sin
dependencias no salía a cuenta.

## Desarrollo

```bash
npm run build     # genera dist/
npm run dev       # genera y sirve en http://localhost:4173
npm test          # comprueba la conversión de zonas horarias
```

No hay dependencias que instalar: `npm install` no descarga nada.

## Despliegue

```bash
npx vercel deploy --yes           # preview
npx vercel deploy --prod --yes    # producción
```

Vercel ejecuta `node build.mjs` y publica `dist/`.
