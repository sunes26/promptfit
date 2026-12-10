import "server-only";

import fs from "node:fs";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getConnectorCatalog, getMcpCatalog, getSkillCatalog } from "@/lib/catalog";
import { getGuides, getLessons, getPrompts } from "@/lib/content";
import { CONTENT_ROOT } from "@/lib/content/files";
import { getGlossaryVerifiedAt } from "@/lib/content/glossary";
import { extractLinks, extractShotNotes, type ContentPage } from "./content-check-model";

function readRaw(file: string): string {
  return fs.readFileSync(path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, file), "utf8");
}

function toPage(route: string, file: string, title: string, lastVerified: string): ContentPage {
  const raw = readRaw(file);
  return {
    path: route,
    source: `content/${file}`,
    title,
    lastVerified,
    links: extractLinks(raw),
    shotNotes: extractShotNotes(raw),
  };
}

/** 사이트에 나가는 원고 전부(숨김·미승인 제외). */
export function collectContentPages(): readonly ContentPage[] {
  return [
    ...getLessons().map((l) => toPage(`/courses/${l.course}/${l.slug}`, `${l.rel}.mdx`, l.title, l.lastVerified)),
    ...getGuides().map((g) => toPage(`/guides/${g.group}/${g.slug}`, `${g.rel}.mdx`, g.title, g.lastVerified)),
    ...getPrompts().map((p) => toPage(`/prompts/${p.slug}`, `${p.rel}.mdx`, p.title, p.lastVerified)),
    toPage("/connectors", "catalog/connectors.json", "커넥터 목록", getConnectorCatalog().lastVerified),
    toPage("/mcp", "catalog/mcp.json", "MCP 목록", getMcpCatalog().lastVerified),
    toPage("/skills", "catalog/skills.json", "스킬 목록", getSkillCatalog().lastVerified),
    toPage("/glossary", "glossary.json", "용어 사전", getGlossaryVerifiedAt()),
  ];
}

/** 아직 처리하지 않은 오류 제보 수(주소별). */
export async function getOpenReportCounts(supabase: SupabaseClient): Promise<Readonly<Record<string, number>>> {
  const results = await Promise.all(
    ["new", "triaged"].map((status) =>
      supabase.rpc("admin_error_report_groups", { p_status: status, p_query: "", p_limit: 100, p_offset: 0 }),
    ),
  );
  const counts: Record<string, number> = {};
  for (const { data, error } of results) {
    if (error) throw error;
    for (const row of (data ?? []) as { path: string; report_count: number }[]) {
      counts[row.path] = (counts[row.path] ?? 0) + Number(row.report_count);
    }
  }
  return counts;
}
