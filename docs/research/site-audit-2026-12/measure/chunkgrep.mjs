// 사용: node chunkgrep.mjs <복사본폴더> <라벨> <청크파일명>  — 청크 안 Supabase 관련 문자열 개수 + bundle.json 요약 출력
import fs from "node:fs"; import path from "node:path";
const [copy, label, chunk] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const s = fs.readFileSync(path.join(path.resolve(copy), ".next/static/chunks", chunk), "utf8");
for (const m of ["@supabase", "GoTrue", "createBrowserClient", "supabase.co", "PostgrestClient", "supabase-js", "RealtimeClient", "StorageClient", "/auth/v1", "WebSocket", "gotrue-js", "getUser", "onAuthStateChange"]) console.log(m.padEnd(22), s.split(m).length - 1);
const b = JSON.parse(fs.readFileSync(path.join(root, "audit-results", label, "bundle.json"), "utf8"));
console.log("--- common"); for (const c of b.common) console.log(c.url.split("/").pop(), c.raw, c.gzip, c.supabase ? "SUPABASE" : "", c.markers.join(","));
console.log("--- top15"); for (const c of b.top15) console.log(c.url.split("/").pop(), c.raw, c.gzip, c.supabase ? "SUPABASE" : "", c.markers.join(","));
console.log("total chunks", b.totalChunks);
