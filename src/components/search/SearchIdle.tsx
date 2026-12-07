import Link from "next/link";
import { POPULAR_SEARCHES } from "@/lib/search/popular";
import { SearchTermLinks } from "./SearchTermLinks";

/** 검색어가 없을 때 보여 주는 화면. */
export function SearchIdle() {
  return (
    <div className="mt-6 space-y-6">
      <section aria-labelledby="popular-searches">
        <h2 id="popular-searches" className="text-h4 font-semibold text-text-primary">
          많이 찾는 말
        </h2>
        <SearchTermLinks terms={POPULAR_SEARCHES} />
      </section>
      <p className="text-body text-text-secondary">
        처음이면{" "}
        <Link href="/courses/beginner" prefetch={false} className="font-medium text-accent underline underline-offset-2">
          초급 코스 1강부터
        </Link>{" "}
        시작해 보세요.
      </p>
    </div>
  );
}
