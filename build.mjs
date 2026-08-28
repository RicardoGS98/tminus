/**
 * Expande src/index.html a una página estática por idioma.
 * Sin dependencias. El visitante sigue recibiendo un único HTML ya traducido.
 */
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE = process.env.SITE_URL || "https://tminus-tau.vercel.app";
const OUT = join(ROOT, "dist");

/* "en" vive en la raíz y hace de x-default: así el crawler siempre
   encuentra contenido en / y no hay una /en duplicada. */
const ORDER = ["en", "es", "pt", "fr", "de"];
const pathOf = (l) => (l === "en" ? "/" : "/" + l);
const urlOf = (l) => SITE + pathOf(l);

/* claves que el JS necesita en runtime; el resto solo vive en el markup */
const RUNTIME = ["title", "untitled", "new", "delete",
  "copied", "copyFail", "remaining", "elapsed",
  "d1", "dn", "h1", "hn", "m1", "mn",
  "hintSame", "hintLocal", "localPrefix"];

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const tpl = await readFile(join(ROOT, "src/index.html"), "utf8");
const dict = JSON.parse(await readFile(join(ROOT, "src/i18n.json"), "utf8"));

for (const l of ORDER) if (!dict[l]) throw new Error("falta el idioma " + l);

function head(lang) {
  const t = dict[lang];
  const ogLocale = t.locale.replace("-", "_");
  const alt = ORDER.map(
    (l) => `<link rel="alternate" hreflang="${l}" href="${urlOf(l)}">`
  ).join("\n");
  const ldjson = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "T−MINUS",
    url: urlOf(lang),
    description: t.desc,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    inLanguage: lang,
    isAccessibleForFree: true,
  });
  return [
    `<title>${esc(t.title)}</title>`,
    `<meta name="description" content="${esc(t.desc)}">`,
    `<meta name="color-scheme" content="dark">`,
    `<meta name="theme-color" content="#08090b">`,
    `<link rel="canonical" href="${urlOf(lang)}">`,
    alt,
    `<link rel="alternate" hreflang="x-default" href="${SITE}/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="T−MINUS">`,
    `<meta property="og:title" content="${esc(t.title)}">`,
    `<meta property="og:description" content="${esc(t.ogDesc)}">`,
    `<meta property="og:url" content="${urlOf(lang)}">`,
    `<meta property="og:locale" content="${ogLocale}">`,
    ...ORDER.filter((l) => l !== lang).map(
      (l) => `<meta property="og:locale:alternate" content="${dict[l].locale.replace("-", "_")}">`
    ),
    `<meta name="twitter:card" content="summary">`,
    `<meta name="twitter:title" content="${esc(t.title)}">`,
    `<meta name="twitter:description" content="${esc(t.ogDesc)}">`,
    `<script type="application/ld+json">${ldjson}</script>`,
  ].join("\n");
}

function langLinks(lang) {
  return ORDER.map((l) => {
    const cur = l === lang ? ` aria-current="true"` : "";
    return `<a href="${pathOf(l)}" data-p="${pathOf(l)}" ` +
      `hreflang="${l}" lang="${l}"${cur}>${esc(dict[l].name)}</a>`;
  }).join("");
}

function render(lang) {
  const t = dict[lang];
  const runtime = {};
  for (const k of RUNTIME) runtime[k] = t[k];

  return tpl
    .replace(/\{\{HEAD_SEO\}\}/g, head(lang))
    .replace(/\{\{LANG_LINKS\}\}/g, langLinks(lang))
    .replace(/\{\{T_JSON\}\}/g, JSON.stringify(runtime))
    .replace(/\{\{LANG_UP\}\}/g, lang.toUpperCase())
    .replace(/\{\{LANG\}\}/g, lang)
    .replace(/\{\{LOCALE\}\}/g, t.locale)
    .replace(/\{\{t\.(\w+)\}\}/g, (_, k) => {
      if (!(k in t)) throw new Error(`falta la clave "${k}" en ${lang}`);
      return esc(t[k]);
    });
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

let total = 0;
for (const lang of ORDER) {
  const html = render(lang);
  const left = html.match(/\{\{[^}]+\}\}/g);
  if (left) throw new Error(`tokens sin sustituir en ${lang}: ${left.join(", ")}`);
  const dir = lang === "en" ? OUT : join(OUT, lang);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), html);
  total += Buffer.byteLength(html);
  console.log(`  ${pathOf(lang).padEnd(4)} ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${ORDER.map((l) => `  <url>
    <loc>${urlOf(l)}</loc>
${ORDER.map((a) => `    <xhtml:link rel="alternate" hreflang="${a}" href="${urlOf(a)}"/>`).join("\n")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>
  </url>`).join("\n")}
</urlset>
`;
await writeFile(join(OUT, "sitemap.xml"), sitemap);
await writeFile(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`\n${ORDER.length} idiomas · ${(total / 1024).toFixed(1)} KB en total · sitemap y robots incluidos`);
