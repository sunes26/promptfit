import Image from "next/image";
import type { ReactNode } from "react";
import { figureSizes } from "./figure-sizes";
import { ZoomImage } from "./ZoomImage";
import type { ZoomRegion } from "./zoom-regions";

export interface FigureProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** "그림 N." 뒤에 붙는 설명 */
  caption?: ReactNode;
  /** 그림 번호 */
  number?: number;
  /** 있으면 전체 화면에서 이 곳들로 차례로 부드럽게 확대된다(그림 크기에 대한 백분율) */
  zoom?: readonly ZoomRegion[];
}

export function Figure({ src, alt, width, height, caption, number, zoom }: FigureProps) {
  return (
    <figure className="my-8">
      {zoom && zoom.length > 0 ? (
        <ZoomImage src={src} alt={alt} width={width} height={height} zoom={zoom} />
      ) : (
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={figureSizes(width)}
          className="h-auto max-w-full rounded-card border border-border-default"
        />
      )}
      {caption ? (
        <figcaption className="mt-2 text-caption text-text-secondary">
          {number !== undefined ? <span className="font-medium">그림 {number}. </span> : null}
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
