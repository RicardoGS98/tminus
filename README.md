# T−MINUS

**https://tminus-tau.vercel.app**

Cuenta atrás en vivo hacia una fecha y hora exacta.

Fijas el objetivo **eligiendo la zona horaria de esa hora** (p. ej. «1 sep 2026,
10:00 en Europe/Madrid») y la web cuenta el tiempo restante **contra el reloj real
de quien la mira**. Compartes el enlace y alguien en México ve el mismo instante,
no la misma hora de pared.

## Cómo está hecho

Un único `index.html`: markup, CSS y JS inline, favicon como data-URI.
Sin dependencias, sin build, sin fuentes externas → **una sola petición HTTP**
de 23 KB, que viajan como ~9 KB con Brotli. Medido en producción: 0 recursos
adicionales, `DOMContentLoaded` a los 272 ms y carga completa en 349 ms.

- **Zonas horarias:** `Intl.DateTimeFormat` con dos pasadas para resolver
  correctamente los saltos de horario de verano. Sin librerías de fechas.
- **Tick:** `setTimeout` autocorregido, alineado al segundo real; se pausa con la
  pestaña oculta y recalcula al volver (sin deriva cuando el móvil se duerme).
- **Persistencia:** `localStorage` (`tminus.v1`), varios contadores guardados.
- **Compartir:** el estado vive en la URL, así que no hay backend ni base de datos.

## Formato de la URL

```
/?t=2026-09-01T10:00&tz=Europe/Madrid&n=Lanzamiento
```

| Parámetro | Qué es | Obligatorio |
|---|---|---|
| `t` | Hora de pared `YYYY-MM-DDTHH:mm`, **sin** `Z` ni desfase | sí |
| `tz` | Zona horaria IANA de esa hora | sí |
| `n` | Nombre del evento (máx. 60 caracteres) | no |

Si faltan `t` o `tz`, se carga el último contador guardado en el navegador.

## Desarrollo

No hay nada que instalar ni compilar. Para probar en local:

```bash
npx --yes serve@14 .        # o cualquier servidor estático
```

Ábrelo por `http://localhost:…`, no con `file://` (`localStorage` no es fiable
en ese origen).

## Despliegue

```bash
npx vercel deploy --yes           # preview
npx vercel deploy --prod --yes    # producción
```

Vercel sirve el directorio tal cual: sin framework preset ni paso de build.
