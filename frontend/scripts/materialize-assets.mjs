// Materializa activos binarios desde sus .b64 (2026-12-16): el push
// por la API de GitHub es solo UTF-8, así que las imágenes WebP viajan
// como texto base64 (mismo patrón que los PDF de la Academia en el
// backend) y se decodifican antes del build. Idempotente.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "public");
for (const name of readdirSync(dir)) {
  if (!name.endsWith(".b64")) continue;
  const target = join(dir, name.slice(0, -4));
  const data = Buffer.from(readFileSync(join(dir, name), "utf8").replace(/\s/g, ""), "base64");
  if (!existsSync(target) || !readFileSync(target).equals(data)) {
    writeFileSync(target, data);
    console.log(`materialized ${name.slice(0, -4)} (${data.length} bytes)`);
  }
}
