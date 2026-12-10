import type { BoardPost } from "@/lib/board/schema";
import { BoardTableRow } from "./BoardTableRow";

const HEAD = "px-1.5 py-2.5 text-[0.75rem] font-medium text-text-secondary";

interface BoardTableProps {
  notices: readonly BoardPost[];
  posts: readonly BoardPost[];
  /** 서버가 요청 시점에 만든 'YYYY-MM-DDTHH:mm'(KST). 날짜 칸의 같은 날 판정 기준. */
  now: string;
}

/** 데스크톱(md 이상) 표. 모바일에서는 숨겨 BoardMobileList만 읽히게 한다. */
export function BoardTable({ notices, posts, now }: BoardTableProps) {
  return (
    <table className="hidden w-full table-fixed border-collapse md:table">
      <caption className="sr-only">게시글 목록</caption>
      <colgroup>
        <col className="w-[110px]" />
        <col />
        <col className="w-[128px]" />
        <col className="w-[72px]" />
        <col className="w-[64px]" />
        <col className="w-[62px]" />
      </colgroup>
      <thead>
        <tr className="border-t-2 border-text-primary bg-bg-surface text-left">
          <th scope="col" className={`${HEAD} pl-4 text-left`}>
            분류
          </th>
          <th scope="col" className={`${HEAD} text-left`}>
            제목
          </th>
          <th scope="col" className={`${HEAD} text-left`}>
            글쓴이
          </th>
          <th scope="col" className={`${HEAD} text-center`}>
            날짜
          </th>
          <th scope="col" className={`${HEAD} text-right`}>
            조회
          </th>
          <th scope="col" className={`${HEAD} pr-4 text-right`}>
            추천
          </th>
        </tr>
      </thead>
      <tbody>
        {[...notices, ...posts].map((post) => (
          <BoardTableRow key={post.id} post={post} now={now} />
        ))}
      </tbody>
    </table>
  );
}
