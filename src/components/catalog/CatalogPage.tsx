import { Container } from "@/components/layout/Container";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import type { ReactNode } from "react";
import type { Catalog } from "@/lib/catalog";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { CatalogBrowser, type CatalogBrowserProps } from "./CatalogBrowser";
import { NextStepBand, type NextStepBandProps } from "./NextStepBand";
import { RepoStrip } from "./RepoStrip";

export interface CatalogPageProps {
  title: string;
  path: string;
  intro: string;
  catalog: Catalog;
  /** 칩 아래 한 줄 도움말(두 번째 줄은 안전 안내) */
  help: readonly [string, string];
  stripTitle: string;
  /** 저장소 모음 대신 넣을 영역(커넥터: AI별 메뉴) */
  strip?: ReactNode;
  browser: Pick<CatalogBrowserProps, "groups" | "sorts" | "search" | "copy" | "detailLabel" | "detailNote">;
  nextStep: NextStepBandProps;
  /** 목록 아래 "찾는 게 없으면" 문장 */
  requestText: string;
}

/** MCP·스킬 목록 화면의 공통 틀: 제목·검색, 칩, 도움말, 모음 영역, 필터 목록, 다음에 할 일. */
export function CatalogPage({
  title,
  path,
  intro,
  catalog,
  help,
  stripTitle,
  strip,
  browser,
  nextStep,
  requestText,
}: CatalogPageProps) {
  return (
    <div className="pt-8 md:pt-12">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: title, path },
        ])}
      />
      <Container>
        <Breadcrumb items={[{ label: "홈", href: "/" }, { label: title }]} />
        <CatalogBrowser
          {...browser}
          items={catalog.items}
          categories={catalog.categories}
          heading={
            <>
              <h1 className="text-h2 font-bold text-text-primary md:text-h1">{title}</h1>
              <p className="mt-3 text-body text-text-secondary">{intro}</p>
            </>
          }
          middle={
            <>
              <p className="text-body-sm text-text-primary">{help[0]}</p>
              <p className="mt-2 text-body-sm text-text-secondary">{help[1]}</p>
              {strip ?? <RepoStrip title={stripTitle} repos={catalog.repos} />}
            </>
          }
        />
        {/* 4안 템플릿 목록의 "원하는 템플릿이 없나요?" 패널(33:371)과 같은 모양 */}
        <div className="mt-12 flex flex-col items-start gap-4 rounded-panel bg-bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-h4 font-bold text-text-primary">{requestText}</p>
          <Button href="/courses#course-request" variant="secondary" className="shrink-0">
            알려 주기
          </Button>
        </div>
        <p className="mt-3 text-caption text-text-tertiary">
          별 개수와 지원 범위는 {catalog.lastVerified} 기준이에요. 자주 바뀌니 연결 전에 공식 안내를 한 번 더
          확인하세요.
        </p>
      </Container>
      <NextStepBand {...nextStep} />
    </div>
  );
}
