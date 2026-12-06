import Image from "next/image";
import { RequestTemplateLink } from "@/components/prompt/RequestTemplateLink";
import { IMAGES } from "@/lib/images";

/** 결과 아래 안내(4안 33:519): 물음표 말풍선 그림 + 다른 말로 찾기·템플릿 요청. */
export function SearchMoreHelp() {
  const image = IMAGES.questionBubble;
  return (
    <section
      aria-labelledby="search-more-help"
      className="mt-12 flex flex-col items-center gap-3.5 pb-4 text-center md:mt-14"
    >
      <Image
        src={image.src}
        width={image.width}
        height={image.height}
        alt=""
        sizes="200px"
        className="size-[150px] rounded-[24px] object-cover md:size-[200px]"
      />
      <h2 id="search-more-help" className="text-h3 font-bold text-text-primary">
        찾는 결과가 없다면
      </h2>
      <p className="text-body-sm text-text-secondary">다른 말로 검색하거나 필요한 템플릿을 요청해 주세요.</p>
      <RequestTemplateLink />
    </section>
  );
}
