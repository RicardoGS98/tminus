/**
 * Extrae las funciones de zona horaria de src/index.html y las comprueba
 * contra Intl, incluidos los dos casos límite del cambio de hora.
 *   node test/tz.test.mjs
 */
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = await readFile(join(ROOT, "src/index.html"), "utf8");

const grab = (name) => {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw new Error("no encontrado: " + name);
  let depth = 0;
  for (let k = src.indexOf("{", i); k < src.length; k++) {
    if (src[k] === "{") depth++;
    else if (src[k] === "}") { depth--; if (!depth) return src.slice(i, k + 1); }
  }
};

const pad = (n, w) => { n = String(n); while (n.length < w) n = "0" + n; return n; };
const body = "var dtfCache=new Map();" +
  ["fmtParts", "tzOffset", "zonedToEpoch", "offLabel"].map(grab).join("\n") +
  "; return { tzOffset, zonedToEpoch, offLabel };";
const api = new Function("pad", body)(pad);

let fails = 0;
const eq = (label, got, want) => {
  const ok = got === want;
  if (!ok) fails++;
  console.log(`${ok ? "OK  " : "FAIL"} | ${label} | got=${got} want=${want}`);
};

/* referencia independiente: formatear el epoch de vuelta en su zona
   tiene que devolver exactamente la hora de pared de partida */
const back = (ts, tz) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(ts).replace(" ", "T");

const cases = [
  [2026, 9, 1, 10, 0, "Europe/Madrid"],
  [2026, 9, 1, 10, 0, "Asia/Tokyo"],
  [2026, 9, 1, 10, 0, "America/New_York"],
  [2026, 9, 1, 10, 0, "UTC"],
  [2026, 1, 15, 23, 30, "Europe/Madrid"],
  [2026, 12, 31, 23, 59, "Pacific/Auckland"],
  [2026, 6, 1, 8, 0, "Asia/Kolkata"],          // desfase de :30
  [2026, 8, 29, 12, 10, "America/Havana"],
  [2026, 3, 29, 1, 30, "Europe/Madrid"],       // justo antes del salto
  [2026, 10, 25, 3, 30, "Europe/Madrid"],      // justo después del salto
  [2026, 11, 1, 1, 30, "America/New_York"],    // hora ambigua (repetida)
];
for (const [y, mo, d, h, mi, tz] of cases) {
  const want = `${y}-${pad(mo, 2)}-${pad(d, 2)}T${pad(h, 2)}:${pad(mi, 2)}`;
  eq(`${want} @ ${tz}`, back(api.zonedToEpoch(y, mo, d, h, mi, tz), tz), want);
}

/* hora inexistente: el 29-mar en Madrid las 02:30 no existen */
const gap = api.zonedToEpoch(2026, 3, 29, 2, 30, "Europe/Madrid");
eq("hueco DST 2026-03-29 02:30 Madrid -> finito", Number.isFinite(gap), true);
eq("hueco DST resuelto hacia adelante", back(gap, "Europe/Madrid"), "2026-03-29T03:30");

eq("offset Madrid verano", api.offLabel(Date.UTC(2026, 6, 1), "Europe/Madrid"), "UTC+2");
eq("offset Madrid invierno", api.offLabel(Date.UTC(2026, 0, 1), "Europe/Madrid"), "UTC+1");
eq("offset Kolkata", api.offLabel(Date.UTC(2026, 6, 1), "Asia/Kolkata"), "UTC+5:30");
eq("offset Nueva York verano", api.offLabel(Date.UTC(2026, 6, 1), "America/New_York"), "UTC−4");
eq("offset UTC", api.offLabel(Date.UTC(2026, 6, 1), "UTC"), "UTC+0");

console.log(fails ? `\n${fails} FALLOS` : "\nTodo correcto");
process.exit(fails ? 1 : 0);
