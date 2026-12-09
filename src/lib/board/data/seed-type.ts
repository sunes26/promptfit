import type { z } from "zod";
import type { boardPostSchema } from "../schema";

/** 시드 입력 형태(기본값이 있는 필드는 생략 가능). index.ts에서 zod로 parse 한다. */
export type BoardPostSeed = z.input<typeof boardPostSchema>;
