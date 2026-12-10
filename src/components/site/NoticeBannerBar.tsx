import { getActiveBanner } from "@/lib/site-settings-server";
import { BannerBox } from "./BannerBox";

/** 헤더 아래 공지 배너. 설정이 꺼져 있거나 기간 밖이면 아무것도 그리지 않는다. */
export async function NoticeBannerBar() {
  const banner = await getActiveBanner();
  if (!banner) return null;
  return (
    <aside aria-label="공지">
      <BannerBox kind={banner.kind} text={banner.text} className="justify-center border-x-0 border-t-0" />
    </aside>
  );
}
