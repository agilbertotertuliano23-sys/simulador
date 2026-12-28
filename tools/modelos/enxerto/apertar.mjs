// node tools/modelos/enxerto/apertar.mjs — comprime os modelos (.bin → .binz, sem perda) para baixar rápido no celular. Rodar depois de gerar qualquer .bin.
import fs from 'node:fs'; import path from 'node:path'; import { gzipSync, gunzipSync } from 'node:zlib';
const d = path.resolve(import.meta.dirname, '../../../jogos/enxerto/modelos');
for (const f of fs.readdirSync(d).filter((n) => n.endsWith('.bin'))) { const b = fs.readFileSync(path.join(d, f)), z = gzipSync(b, { level: 9 }); if (!gunzipSync(z).equals(b)) throw new Error(f); fs.writeFileSync(path.join(d, `${f}z`), z); console.log(f, `${(b.length / 1e6).toFixed(1)} MB → ${(z.length / 1e6).toFixed(1)} MB`); }
