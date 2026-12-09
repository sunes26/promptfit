import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import type { Candidate, Collector, CollectorDeps, CollectorResult, Period } from "../types";
import { detectLanguage } from "./lang";
import { buildCandidate, errorMessage, inPeriod, maskSecrets, parseDate, stripHtml } from "./shared";

const API = "https://www.googleapis.com/youtube/v3";
const SKIP_REASON = "YOUTUBE_API_KEY 환경변수가 없어 건너뜀";
export const DEFAULT_CHANNELS_PATH = fileURLToPath(new URL("./youtube-channels.json", import.meta.url));

const channelSchema = z.object({
  name: z.string().min(1),
  channelId: z.string().regex(/^UC[\w-]{10,}$/),
  tier: z.number().int().min(1).max(3),
  enabled: z.boolean(),
  company: z.string().min(1).optional(),
  note: z.string().optional(),
});
type Channel = z.infer<typeof channelSchema>;

const playlistSchema = z.object({ items: z.array(z.unknown()).default([]) });
const playlistItemSchema = z.object({
  snippet: z.object({
    title: z.string(),
    description: z.string().optional(),
    publishedAt: z.string(),
    channelTitle: z.string().optional(),
    resourceId: z.object({ videoId: z.string().min(1) }),
  }),
  contentDetails: z.object({ videoId: z.string().optional(), videoPublishedAt: z.string().optional() }).optional(),
});
const videosSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      statistics: z
        .object({ viewCount: z.string().optional(), likeCount: z.string().optional(), commentCount: z.string().optional() })
        .optional(),
    }),
  ),
});

function loadChannels(path: string): { channels: Channel[]; warnings: string[] } {
  try {
    const raw: unknown = JSON.parse(readFileSync(path, "utf8"));
    const list = z.object({ channels: z.array(z.unknown()) }).parse(raw).channels;
    const channels: Channel[] = [];
    const warnings: string[] = [];
    list.forEach((c, i) => {
      const r = channelSchema.safeParse(c);
      if (r.success) channels.push(r.data);
      else warnings.push(`youtube-channels.json[${i}] 건너뜀: ${r.error.issues[0]?.message ?? "형식 오류"}`);
    });
    return { channels, warnings };
  } catch (e) {
    return { channels: [], warnings: [`youtube-channels.json을 읽지 못함: ${errorMessage(e)}`] };
  }
}

const count = (v: string | undefined): number | undefined => (v !== undefined && /^\d+$/.test(v) ? Number(v) : undefined);

export function createYoutubeCollector(channelsPath: string = DEFAULT_CHANNELS_PATH): Collector {
  return {
    name: "youtube",
    async collect(period: Period, deps: CollectorDeps): Promise<CollectorResult> {
      const key = deps.env.YOUTUBE_API_KEY?.trim();
      if (!key) return { collector: "youtube", candidates: [], skipped: SKIP_REASON, warnings: [] };

      const loaded = loadChannels(channelsPath);
      const warnings: string[] = [...loaded.warnings];
      const mask = (s: string): string => maskSecrets(s, [key]);
      const collectedAt = deps.now().toISOString();
      const found: Array<{ channel: Channel; videoId: string; title: string; desc: string; at: Date }> = [];

      for (const channel of loaded.channels.filter((c) => c.enabled)) {
        const playlistId = `UU${channel.channelId.slice(2)}`;
        const qs = new URLSearchParams({ part: "snippet,contentDetails", playlistId, maxResults: "25", key });
        try {
          const body = playlistSchema.safeParse(await deps.http.getJson(`${API}/playlistItems?${qs.toString()}`));
          if (!body.success) {
            warnings.push(`youtube ${channel.name}: 응답 형식 오류`);
            continue;
          }
          body.data.items.forEach((raw, i) => {
            const it = playlistItemSchema.safeParse(raw);
            const at = it.success ? parseDate(it.data.contentDetails?.videoPublishedAt ?? it.data.snippet.publishedAt) : null;
            if (!it.success || !at) {
              warnings.push(`youtube ${channel.name}[${i}] 건너뜀: 항목 형식 오류`);
              return;
            }
            const sn = it.data.snippet;
            if (!inPeriod(at, period) || /^(private|deleted) video$/i.test(sn.title)) return;
            found.push({ channel, videoId: sn.resourceId.videoId, title: sn.title, desc: sn.description ?? "", at });
          });
          deps.log.info(`youtube ${channel.name}: 조회 완료`);
        } catch (e) {
          const msg = mask(`youtube ${channel.name} 요청 실패 - ${errorMessage(e)}`);
          warnings.push(msg);
          deps.log.warn(msg);
        }
      }

      const stats = new Map<string, { views?: number; likes?: number; comments?: number }>();
      if (found.length > 0) {
        const ids = found.map((f) => f.videoId).slice(0, 50).join(",");
        const qs = new URLSearchParams({ part: "statistics", id: ids, key });
        try {
          const body = videosSchema.safeParse(await deps.http.getJson(`${API}/videos?${qs.toString()}`));
          if (body.success) {
            for (const v of body.data.items) {
              stats.set(v.id, { views: count(v.statistics?.viewCount), likes: count(v.statistics?.likeCount), comments: count(v.statistics?.commentCount) });
            }
          } else warnings.push("youtube 통계: 응답 형식 오류(조회수 없이 진행)");
        } catch (e) {
          warnings.push(mask(`youtube 통계 요청 실패(조회수 없이 진행) - ${errorMessage(e)}`));
        }
      }

      const seen = new Set<string>();
      const candidates: Candidate[] = [];
      for (const f of found) {
        if (seen.has(f.videoId)) continue;
        const s = stats.get(f.videoId) ?? {};
        const built = buildCandidate({
          source: `YouTube ${f.channel.name}`,
          kind: "video",
          tier: f.channel.tier,
          url: `https://www.youtube.com/watch?v=${f.videoId}`,
          title: stripHtml(f.title, 300),
          summaryRaw: stripHtml(f.desc),
          author: f.channel.name,
          publishedAt: f.at.toISOString(),
          collectedAt,
          metrics: {
            ...(s.views !== undefined ? { views: s.views } : {}),
            ...(s.likes !== undefined ? { likes: s.likes } : {}),
            ...(s.comments !== undefined ? { comments: s.comments } : {}),
          },
          language: detectLanguage(`${f.title} ${f.desc}`, "en"),
          company: f.channel.company ?? null,
        });
        if (built.ok) {
          seen.add(f.videoId);
          candidates.push(built.candidate);
        } else warnings.push(`youtube ${f.videoId} 건너뜀: ${built.reason}`);
      }
      return { collector: "youtube", candidates, warnings };
    },
  };
}

export const youtubeCollector: Collector = createYoutubeCollector();
