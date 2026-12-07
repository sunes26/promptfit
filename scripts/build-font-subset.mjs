// 사용법: pnpm font:subset
// 사이트가 직접 그리는 글자만 담은 Pretendard 가변 글꼴(woff2)을 만든다.
// 글자를 바꾸거나 콘텐츠를 추가한 뒤 다시 실행한다. 굵기 축(wght)은 사이트가 쓰는 범위(font-chars.mjs의 FONT_WEIGHT_RANGE)로 좁힌다.
// 필요: Python의 fontTools(pip install fonttools brotli).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectChars, FONT_WEIGHT_RANGE } from "./font-chars.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2");
const TARGET = path.join(ROOT, "src/app/fonts/PretendardSubset.woff2");

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function runPython(args, failure) {
  const result = spawnSync("python", args, { stdio: "inherit" });
  if (result.error || result.status !== 0) fail(failure);
}

/** 글자만 남긴 가변 글꼴을 tmpFile에 만든다. */
function runSubset(charsFile, tmpFile) {
  runPython(
    [
      "-m",
      "fontTools.subset",
      SOURCE,
      "--flavor=woff2",
      "--layout-features=*",
      `--text-file=${charsFile}`,
      `--output-file=${tmpFile}`,
    ],
    "pyftsubset 실행에 실패했어요. `python -m fontTools.subset --help`가 되는지 확인해 주세요.",
  );
}

/** wght 축을 [min, max]로 좁혀 TARGET에 쓴다(안 쓰는 가는 굵기의 변형 데이터를 덜어 낸다). */
function runInstancer(inputFile) {
  const [min, max] = FONT_WEIGHT_RANGE;
  runPython(
    ["-m", "fontTools.varLib.instancer", inputFile, `wght=${min}:${max}`, "--output", TARGET],
    "fontTools.varLib.instancer 실행에 실패했어요. `python -m fontTools.varLib.instancer --help`가 되는지 확인해 주세요.",
  );
}

function main() {
  if (!fs.existsSync(SOURCE)) fail(`원본 글꼴이 없어요: ${SOURCE} (pnpm install을 먼저 실행해 주세요)`);
  const chars = collectChars(ROOT);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "font-subset-"));
  const charsFile = path.join(tmp, "chars.txt");
  try {
    fs.writeFileSync(charsFile, chars, "utf8");
    fs.mkdirSync(path.dirname(TARGET), { recursive: true });
    const subsetFile = path.join(tmp, "subset.woff2");
    runSubset(charsFile, subsetFile);
    runInstancer(subsetFile);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const kb = (fs.statSync(TARGET).size / 1024).toFixed(1);
  process.stdout.write(`글자 ${[...chars].length}개 → ${path.relative(ROOT, TARGET)} (${kb}KB)\n`);
}

main();
