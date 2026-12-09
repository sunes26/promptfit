// 설계안 8장·11장 시나리오용 W49 후보 7건. 제목은 실제 W49 후보에서 가져왔고, 요약·URL 일부는 룰 검증을 위해 만든 값이다.
import type { Candidate } from "../types";

const COLLECTED = "2026-12-05T01:00:00.000Z";

function make(over: Partial<Candidate> & Pick<Candidate, "source" | "url" | "title" | "publishedAt">): Candidate {
  return {
    kind: "official",
    tier: 1,
    summaryRaw: "",
    author: null,
    collectedAt: COLLECTED,
    metrics: {},
    language: "en",
    ...over,
  };
}

export const W49_CANDIDATES = {
  qwen: make({
    source: "Hugging Face Blog",
    company: "Hugging Face",
    url: "https://huggingface.co/blog/qwen4",
    title: "Welcome Qwen 4: Cutting-edge intelligence on-device",
    summaryRaw:
      "Qwen 4 is an open-weights model family under Apache-2.0 that runs on a laptop, up to 2x faster than Qwen 3. Model card: huggingface.co/Qwen/Qwen4",
    publishedAt: "2026-12-02T01:00:00.000Z",
  }),
  medgemma: make({
    source: "Google Research Blog",
    company: "Google",
    url: "https://research.google/blog/introducing-medgemma-2",
    title: "Introducing MedGemma 2: Our most capable open model for health AI development",
    summaryRaw: "MedGemma 2 reaches 87% on MedQA. Weights and model card at huggingface.co/google/medgemma-2.",
    publishedAt: "2026-12-02T15:00:00.000Z",
  }),
  geminiApi: make({
    source: "Google AI Blog (The Keyword)",
    company: "Google",
    url: "https://blog.google/innovation-and-ai/technology/ai/mid-conversation-instructions-gemini-api",
    title: "Introducing mid-conversation instructions in the Gemini API",
    summaryRaw: "Developers can change instructions while a chat is running. See the API docs for details.",
    publishedAt: "2026-12-03T16:00:00.000Z",
  }),
  googleRecap: make({
    source: "Google AI Blog (The Keyword)",
    company: "Google",
    url: "https://blog.google/innovation-and-ai/technology/ai/google-ai-updates-november-2026",
    title: "The latest AI news we announced in November 2026",
    summaryRaw: "A roundup of Gemini app, Workspace and Search updates, free for everyone in Korea and other countries.",
    publishedAt: "2026-12-01T02:00:00.000Z",
  }),
  hnOpinion: make({
    source: "hackernews",
    kind: "community",
    tier: 3,
    url: "https://example-essays.test/intellectual-debt-after-generative-ai",
    title: "Intellectual Debt After Generative AI",
    metrics: { points: 1698, comments: 900 },
    publishedAt: "2026-12-03T05:00:00.000Z",
  }),
  sierra: make({
    source: "OpenAI News",
    company: "OpenAI",
    url: "https://openai.com/customer-stories/sierra",
    title: "Sierra completes 3 months of work in 2 days with Codex",
    summaryRaw: "Sierra uses Codex to ship engineering work faster.",
    publishedAt: "2026-12-04T01:00:00.000Z",
  }),
  nvidiaKernel: make({
    source: "NVIDIA Technical Blog",
    company: "NVIDIA",
    url: "https://developer.nvidia.com/blog/combine-tile-code-and-simt-library-calls-in-one-kernel-with-nvidia-cuda",
    title: "Combine Tile Code and SIMT Library Calls in One Kernel with NVIDIA CUDA",
    summaryRaw: "Mix tile-based code with SIMT library calls inside a single GPU kernel.",
    publishedAt: "2026-12-03T10:00:00.000Z",
  }),
} as const satisfies Record<string, Candidate>;

/** 설계안 11장 수기 추정값. 정확히 맞출 필요는 없고 ±12 안에서만 검사한다. */
export const W49_ESTIMATES = {
  qwen: 65,
  medgemma: 52,
  geminiApi: 38,
  googleRecap: 27,
  hnOpinion: 16,
  sierra: 7,
  nvidiaKernel: 4,
} as const;

export const W49_ESTIMATE_TOLERANCE = 12;
