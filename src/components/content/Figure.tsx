import type { ReactNode } from "react";

export interface FigureProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** "그림 N." 뒤에 붙는 설명 */
  caption?: ReactNode;
  /** 그림 번호 */
  number?: number;
}

export function Figure({ src, alt, width, height, caption, number }: FigureProps) {
  return (
    <figure className="my-8">
      {/* eslint-disable-next-line @next/next/no-img-element -- 본문 그림은 원본 크기 그대로 쓴다 */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="h-auto max-w-full rounded-card border border-border-default"
      />
      {caption ? (
        <figcaption className="mt-2 text-caption text-text-secondary">
          {number !== undefined ? <span className="font-medium">그림 {number}. </span> : null}
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
