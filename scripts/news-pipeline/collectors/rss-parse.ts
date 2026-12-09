import { XMLParser } from "fast-xml-parser";
import { z } from "zod";
import type { Candidate, Period } from "../types";
import { buildCandidate, inPeriod, parseDate, stripHtml } from "./shared";
import type { Source } from "./sources";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
  isArray: (name) => name === "item" || name === "entry" || name === "link",
});

const scalar = z.union([z.string(), z.number()]);
const textish = z.union([scalar, z.object({ "#text": scalar.optional() }).loose()]);
const feedSchema = z
  .object({
    rss: z.object({ channel: z.object({ item: z.array(z.unknown()).optional() }).loose() }).loose().optional(),
    feed: z.object({ entry: z.array(z.unknown()).optional() }).loose().optional(),
    "rdf:RDF": z.object({ item: z.array(z.unknown()).optional() }).loose().optional(),
  })
  .loose();

const entrySchema = z
  .object({
    title: textish.optional(),
    link: z.array(z.union([z.string(), z.object({ "@_href": z.string().optional(), "@_rel": z.string().optional() }).loose()])).optional(),
    guid: textish.optional(),
    id: textish.optional(),
    description: textish.optional(),
    summary: textish.optional(),
    "content:encoded": textish.optional(),
    content: textish.optional(),
    author: z.unknown().optional(),
    "dc:creator": z.unknown().optional(),
    pubDate: textish.optional(),
    "dc:date": textish.optional(),
    published: textish.optional(),
    updated: textish.optional(),
  })
  .loose();
type Entry = z.infer<typeof entrySchema>;

function text(v: z.infer<typeof textish> | undefined): string {
  if (v === undefined) return "";
  if (typeof v === "object") return v["#text"] === undefined ? "" : String(v["#text"]);
  return String(v);
}

function linkOf(e: Entry): string {
  for (const l of e.link ?? []) {
    if (typeof l === "string") return l.trim();
    if ((l["@_rel"] === undefined || l["@_rel"] === "alternate") && l["@_href"]) return l["@_href"].trim();
  }
  const guid = text(e.guid);
  return /^https?:\/\//i.test(guid) ? guid : "";
}

/** 문자열·{name}·{#text}·배열 어느 모양이든 첫 이름을 뽑는다. */
function nameOf(v: unknown): string {
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.map(nameOf).find((n) => n.length > 0) ?? "";
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return nameOf(o.name ?? o["#text"]);
  }
  return "";
}

function authorOf(e: Entry): string | null {
  const raw = nameOf(e.author) || nameOf(e["dc:creator"]);
  const cleaned = stripHtml(raw, 120).replace(/^S+@S+s*((.*))$/, "$1");
  return cleaned.length > 0 ? cleaned : null;
}

export interface ParsedFeed {
  readonly candidates: readonly Candidate[];
  readonly warnings: readonly string[];
}

/** RSS 2.0·RDF·Atom 본문을 후보로 바꾼다. 기간 밖·검증 실패 항목은 건너뛴다. */
export function parseFeed(xml: string, source: Source, period: Period, collectedAt: string): ParsedFeed {
  let root: unknown;
  try {
    root = parser.parse(xml);
  } catch {
    return { candidates: [], warnings: [`${source.name}: XML 파싱 실패`] };
  }
  const feed = feedSchema.safeParse(root);
  const rawEntries = feed.success
    ? (feed.data.rss?.channel.item ?? feed.data.feed?.entry ?? feed.data["rdf:RDF"]?.item)
    : undefined;
  if (!rawEntries) return { candidates: [], warnings: [`${source.name}: RSS/Atom 형식이 아님(HTML이거나 항목 없음)`] };

  const candidates: Candidate[] = [];
  const warnings: string[] = [];
  rawEntries.forEach((raw, i) => {
    const entry = entrySchema.safeParse(raw);
    if (!entry.success) {
      warnings.push(`${source.name}[${i}] 건너뜀: 항목 형식 오류(${entry.error.issues[0]?.path.join(".")}: ${entry.error.issues[0]?.message})`);
      return;
    }
    const e = entry.data;
    const dateText = text(e.pubDate) || text(e["dc:date"]) || text(e.published) || text(e.updated);
    const date = dateText ? parseDate(dateText) : null;
    if (!date) {
      warnings.push(`${source.name}[${i}] 건너뜀: 날짜 없음/해석 불가`);
      return;
    }
    if (!inPeriod(date, period)) return;
    const built = buildCandidate({
      source: source.name,
      kind: source.kind,
      tier: source.tier,
      url: linkOf(e),
      title: stripHtml(text(e.title), 300),
      summaryRaw: stripHtml(text(e.description) || text(e.summary) || text(e["content:encoded"]) || text(e.content)),
      author: authorOf(e),
      publishedAt: date.toISOString(),
      collectedAt,
      metrics: {},
      language: source.language,
      company: source.company ?? null,
    });
    if (built.ok) candidates.push(built.candidate);
    else warnings.push(`${source.name}[${i}] 건너뜀: ${built.reason}`);
  });
  return { candidates, warnings };
}
