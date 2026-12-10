import type { Metadata, Viewport } from "next";
import { NoticeBannerBar } from "@/components/site/NoticeBannerBar";
import localFont from "next/font/local";
import { Suspense, type ReactNode } from "react";
// 글꼴 둘째 줄: 아래 사이트 전용 글꼴에 없는 글자(검색창에 직접 친 글자 등)만 글자 조각(unicode-range)으로 받는다.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import { siteVerification } from "@/lib/seo/verification";
import { SITE } from "@/lib/site";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { SkipLink } from "@/components/layout/SkipLink";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

// 첫째 줄 글꼴: 사이트가 직접 그리는 글자만 담은 Pretendard 가변 글꼴(pnpm font:subset으로 만든다). 미리 받아 둔다.
const pretendardSubset = localFont({
  src: "./fonts/PretendardSubset.woff2",
  weight: "400 900",
  display: "swap",
  preload: true,
  variable: "--font-pretendard-subset",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.locale,
    title: SITE.title,
    description: SITE.description,
  },
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  formatDetection: { telephone: false },
  verification: siteVerification({
    NEXT_PUBLIC_NAVER_SITE_VERIFICATION: process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION,
    NEXT_PUBLIC_BING_SITE_VERIFICATION: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION,
  }),
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

// LayoutProps<"/"> 도우미는 next typegen 이후에만 존재 → 새 checkout 의 `tsc` 가 깨지지 않게 명시 타입 사용.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${pretendardSubset.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ToastProvider>
          <SkipLink />
          <SiteChrome>
            <Header />
            <NoticeBannerBar />
          </SiteChrome>
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteChrome>
            <Footer />
            <Suspense fallback={null}>
              <MobileTabBar />
            </Suspense>
          </SiteChrome>
        </ToastProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
