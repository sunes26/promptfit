import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { buildMergedRedirects } from "./src/lib/content/merged-redirects";
import { buildCspReportOnly } from "./src/lib/security/csp";

/** 파일명에 해시가 없는 정적 파일: 하루 캐시, 그 뒤 일주일은 낡은 걸 먼저 보여 주며 갱신(immutable 아님) */
const STATIC_FILE_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
/** 브라우저는 1시간, CDN은 하루 */
const DISCOVERY_FILE_CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

/** 대표 공유 이미지(/opengraph-image)는 주소에 해시가 없다. 바뀔 수 있으니 브라우저 1시간, CDN 하루. */
const ROOT_OG_IMAGE_CACHE = DISCOVERY_FILE_CACHE;

/**
 * 항목별 공유 이미지는 주소 끝 id로 내용이 갈린다. 없는 항목의 404가 1년 동안 굳지 않도록 CDN도 일주일만 둔다.
 */
const ITEM_OG_IMAGE_CACHE = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800";

const cacheRule = (source: string, value: string) => ({
  source,
  headers: [{ key: "Cache-Control", value }],
});

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    agentUpgrade: "security",
  },
  partialPrefetching: true,
  pageExtensions: ["ts", "tsx", "mdx"],
  poweredByHeader: false,
  compress: true,
  // 콘텐츠 로더(src/lib/content/files.ts)가 런타임에 읽을 수 있게 원고를 서버 추적에 넣는다.
  outputFileTracingIncludes: {
    "/*": ["./content/**/*"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // public 이미지는 파일명에 해시가 없어 제자리에서 바꾸면 낡은 그림이 남는다. 하루만 캐시한다.
    // 오래 캐시하고 싶은 그림은 파일명을 바꿔서 올린다(rename-on-change).
    minimumCacheTTL: 86400,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // 합쳐서 사라진 강의(mergedInto)의 옛 주소는 새 강의로 영구 이동(308)한다.
  async redirects() {
    return buildMergedRedirects();
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // 1년. includeSubDomains·preload는 운영 도메인과 하위 도메인 정책이 확정된 뒤에 검토한다.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          // 강제(Content-Security-Policy)가 아니라 보고 전용. 위반은 브라우저 콘솔에서만 본다.
          {
            key: "Content-Security-Policy-Report-Only",
            value: buildCspReportOnly(process.env.NODE_ENV === "production"),
          },
        ],
      },
      cacheRule("/img/:path*", STATIC_FILE_CACHE),
      cacheRule("/images/:path*", STATIC_FILE_CACHE),
      cacheRule("/icons/:path*", STATIC_FILE_CACHE),
      cacheRule("/icon.svg", STATIC_FILE_CACHE),
      cacheRule("/favicon.ico", STATIC_FILE_CACHE),
      cacheRule("/opengraph-image", ROOT_OG_IMAGE_CACHE),
      cacheRule("/:kind(skills|mcp)/:slug/opengraph-image/:id", ITEM_OG_IMAGE_CACHE),
      // 검색 색인은 검색 화면이 쓰는 파일이라 검색 결과에 올라올 필요가 없다.
      {
        source: "/search-index.json",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      // 관리자 화면은 검색 결과에 올라오면 안 된다(robots.txt + 메타 noindex + 이 헤더).
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      cacheRule("/sitemap.xml", DISCOVERY_FILE_CACHE),
      cacheRule("/robots.txt", DISCOVERY_FILE_CACHE),
    ];
  },
};

// Turbopack에서는 remark/rehype 플러그인을 문자열로 넘겨야 한다.
const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: ["remark-frontmatter", "remark-gfm"],
    rehypePlugins: ["rehype-slug"],
  },
});

export default withMDX(nextConfig);
