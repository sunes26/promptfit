// CLI --dry-run용 가짜 HttpClient. 네트워크 없이 픽스처를 돌려준다.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { HttpClient } from "../types";
import { loadSources } from "../collectors/sources";

const read = (name: string): string => readFileSync(fileURLToPath(new URL(`./${name}`, import.meta.url)), "utf8");

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function renderFeed(url: string): string | null {
  const source = loadSources().sources.find((s) => s.url === url);
  if (!source) return null;
  const template = /atom|nvidia/i.test(source.url) ? "atom-sample.xml" : "rss-sample.xml";
  return read(template).replaceAll("{{SOURCE}}", source.name).replaceAll("{{SLUG}}", slug(source.name));
}

function jsonFixture(url: string): string | null {
  const u = new URL(url);
  if (u.hostname === "hn.algolia.com" && u.pathname.startsWith("/api/v1/search")) return read("hn-algolia.json");
  if (u.hostname === "api.github.com" && u.pathname === "/search/repositories") return read("github-search.json");
  if (u.hostname === "www.googleapis.com" && u.pathname.endsWith("/playlistItems")) return read("youtube-playlist-items.json");
  if (u.hostname === "www.googleapis.com" && u.pathname.endsWith("/videos")) return read("youtube-videos.json");
  return null;
}

export function createFixtureHttp(): HttpClient {
  return {
    async getText(url) {
      const body = renderFeed(url) ?? jsonFixture(url);
      if (body === null) throw new Error(`픽스처에 없는 URL: ${url.replace(/key=[^&]+/, "key=***")}`);
      return body;
    },
    async getJson(url) {
      const body = jsonFixture(url);
      if (body === null) throw new Error(`픽스처에 없는 JSON URL: ${url.replace(/key=[^&]+/, "key=***")}`);
      return JSON.parse(body) as unknown;
    },
  };
}
