import { ErrorReportButton } from "./ErrorReportButton";
import { formatDate } from "./GuideMeta";

export interface GuideReportBoxProps {
  guide: { id: string; title: string; path: string; lastVerified: string };
}

/** 시안 33:243: 글 끝 "내용이 틀렸거나 화면이 달라요?" 패널. 확인한 날짜를 함께 적는다. */
export function GuideReportBox({ guide }: GuideReportBoxProps) {
  return (
    <aside
      aria-label="정보 확인"
      className="mt-12 flex flex-col gap-4 rounded-panel bg-bg-surface p-[18px] sm:flex-row sm:items-center sm:justify-between sm:gap-5 md:px-7 md:py-6"
    >
      <div>
        <p className="text-body-sm font-bold leading-[1.3] text-text-primary md:text-body-lg">
          내용이 틀렸거나 화면이 달라요?
        </p>
        <p className="mt-1.5 text-caption text-text-secondary md:text-body-sm">
          마지막 확인{" "}
          <time dateTime={guide.lastVerified} className="tabular-nums">
            {formatDate(guide.lastVerified)}
          </time>
          . 알려 주시면 확인하고 고칠게요.
        </p>
      </div>
      <ErrorReportButton
        guideId={guide.id}
        guideTitle={guide.title}
        path={guide.path}
        lastVerified={guide.lastVerified}
      />
    </aside>
  );
}
