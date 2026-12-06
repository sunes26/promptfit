import { SEARCH_AREA_MIN_HEIGHT } from "./layout-constants";

/** 검색 화면이 준비되기 전 자리. 검색창과 같은 크기를 잡아 화면이 밀리지 않게 한다. */
export function SearchFallback() {
  return (
    <div className="mt-4" aria-hidden="true">
      <div>
        <div className="min-h-12 rounded-full bg-bg-search" />
      </div>
      <div className={SEARCH_AREA_MIN_HEIGHT} />
    </div>
  );
}
