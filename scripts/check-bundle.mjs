// Guard regresi: bundle produksi tidak boleh memuat modul mock.
// Gagal bila string penanda mock muncul di dist/assets/*.js.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "dist/assets";
const NEEDLES = ["mock.local", "booking.mock.session", "createMockGoogleCredential"];
let files;
try {
  files = readdirSync(DIR).filter((f) => f.endsWith(".js"));
} catch {
  console.error(`check-bundle: ${DIR} tidak ada — jalankan vite build dulu.`);
  process.exit(2);
}

const hits = [];
for (const f of files) {
  const text = readFileSync(join(DIR, f), "utf8");
  for (const n of NEEDLES) {
    if (text.includes(n)) hits.push(`${f}: ${n}`);
  }
}

if (hits.length > 0) {
  console.error("check-bundle: modul mock bocor ke bundle produksi:");
  for (const h of hits) console.error("  - " + h);
  process.exit(1);
}
console.log(`check-bundle: OK — ${files.length} file diperiksa, 0 penanda mock.`);
