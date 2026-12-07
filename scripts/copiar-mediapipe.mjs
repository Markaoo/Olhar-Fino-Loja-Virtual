// Copia o motor do MediaPipe (wasm, ~15 MB) do node_modules para public/, antes do dev e do build.
// Assim o provador roda sem CDN externo e o arquivo grande não precisa ficar no repositório.
// O modelo do rosto (face_landmarker.task) não vem no pacote e fica versionado em public/provador/mediapipe.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const to = join(root, "public", "provador", "mediapipe");
mkdirSync(to, { recursive: true });
for (const file of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  copyFileSync(join(from, file), join(to, file));
}
console.log("provador: motor do MediaPipe copiado para public/provador/mediapipe");
