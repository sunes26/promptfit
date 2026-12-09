// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const rel = (p: string) => p.slice(ROOT.length + 1).replaceAll("\\", "/");

describe("관리자 접근 통제 정적 검사", () => {
  const adminApp = walk(join(ROOT, "src/app/admin"));

  it("모든 admin 페이지·레이아웃은 requireStaff/requireAdmin을 부른다", () => {
    const targets = adminApp.filter((f) => /\/(page|layout)\.tsx$/.test(f.replaceAll("\\", "/")));
    expect(targets.length).toBeGreaterThanOrEqual(7);
    const missing = targets.filter((f) => !/\brequire(Staff|Admin)\(\)/.test(readFileSync(f, "utf8"))).map(rel);
    expect(missing).toEqual([]);
  });

  it("모든 admin 페이지·레이아웃은 매 요청 렌더 설정(instant=false)을 둔다", () => {
    const targets = adminApp.filter((f) => /\/(page|layout)\.tsx$/.test(f.replaceAll("\\", "/")));
    const missing = targets.filter((f) => !/export const instant = false/.test(readFileSync(f, "utf8"))).map(rel);
    expect(missing).toEqual([]);
  });

  it("관리자 레이아웃은 색인을 막는다", () => {
    const layout = readFileSync(join(ROOT, "src/app/admin/layout.tsx"), "utf8");
    expect(layout).toMatch(/index:\s*false/);
    expect(layout).toMatch(/follow:\s*false/);
  });

  it("서버 액션은 'use server'이고, 내보낸 함수마다 운영자 확인을 한다", () => {
    const dir = join(ROOT, "src/lib/admin/actions");
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const src = readFileSync(join(dir, f), "utf8");
      expect(src.startsWith('"use server"'), `${f} 는 "use server"로 시작해야 해요`).toBe(true);
      const exported = src.match(/export async function \w+/g)?.length ?? 0;
      const guarded = src.match(/await resolve(Staff|Admin)\(\)/g)?.length ?? 0;
      expect(guarded, `${f}: 내보낸 액션 ${exported}개 모두 가드가 있어야 해요`).toBeGreaterThanOrEqual(exported);
      expect(src).not.toMatch(/createSupabaseAdminClient/);
    }
  });

  it("service_role 클라이언트는 admin 화면·컴포넌트에서 가져오지 않는다", () => {
    const files = [...adminApp, ...walk(join(ROOT, "src/components/admin"))].filter((f) => /\.tsx?$/.test(f));
    const offenders = files.filter((f) => /supabase\/admin|SUPABASE_SERVICE_ROLE_KEY/.test(readFileSync(f, "utf8"))).map(rel);
    expect(offenders).toEqual([]);
  });

  it("클라이언트 컴포넌트는 서버 전용 모듈을 가져오지 않는다", () => {
    const files = walk(join(ROOT, "src/components/admin")).filter((f) => /\.tsx$/.test(f));
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      if (!src.startsWith('"use client"')) continue;
      expect(src, rel(f)).not.toMatch(/lib\/admin\/(guard|queries)/);
    }
  });
});
