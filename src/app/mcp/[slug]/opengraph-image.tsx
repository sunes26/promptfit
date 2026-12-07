import { notFound } from "next/navigation";
import { getMcpItem } from "@/lib/catalog";
import { ITEM_OG_CONTENT_TYPE, ITEM_OG_SIZE, renderItemOgImage } from "@/lib/seo/item-og-image";

interface ImageProps {
  params: Promise<{ slug: string }>;
}

// 항목별 alt를 쓰려고 generateImageMetadata를 쓴다. 그러면 Next가 쪽의 generateStaticParams로
// 항목마다 이미지 주소를 미리 만든다(/mcp/<slug>/opengraph-image/item).
export async function generateImageMetadata({ params }: ImageProps) {
  const { slug } = await params;
  const item = getMcpItem(slug);
  return [
    {
      id: "item",
      alt: item?.name ?? "MCP",
      size: ITEM_OG_SIZE,
      contentType: ITEM_OG_CONTENT_TYPE,
    },
  ];
}

export default async function McpOpengraphImage({ params }: ImageProps) {
  const { slug } = await params;
  const item = getMcpItem(slug);
  if (!item) notFound();
  return renderItemOgImage("MCP", item);
}
