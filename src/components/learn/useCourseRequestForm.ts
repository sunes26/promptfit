"use client";

import { useState, type FormEvent } from "react";
import { COURSE_REQUEST_MESSAGES } from "@/lib/course-request-shared";

export interface CourseRequestValue {
  text: string;
  tools: readonly string[];
}

export type CourseRequestSubmit = (value: CourseRequestValue) => void | Promise<void>;

export const REQUEST_TOOLS = ["ChatGPT", "Claude", "Gemini", "이미지·영상 AI", "코딩 AI", "잘 모르겠어요"] as const;
export const REQUEST_MIN_LENGTH = 5;
export const REQUEST_MAX_LENGTH = 300;
const UNSURE = "잘 모르겠어요";

export interface CourseRequestFormState {
  text: string;
  tools: readonly string[];
  error: string | null;
  sent: boolean;
  pending: boolean;
  setText: (value: string) => void;
  toggleTool: (tool: string) => void;
  addTopic: (topic: string) => void;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  reset: () => void;
}

/** 코스 요청 폼의 상태·검증·전송. 모양이 다른 폼(코스 목록 띠, 홈 블록)이 같은 규칙을 쓴다. */
export function useCourseRequestForm(onSubmit?: CourseRequestSubmit): CourseRequestFormState {
  const [text, setText] = useState("");
  const [tools, setTools] = useState<readonly string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  function toggleTool(tool: string) {
    setTools((prev) => {
      if (prev.includes(tool)) return prev.filter((t) => t !== tool);
      return tool === UNSURE ? [tool] : [...prev.filter((t) => t !== UNSURE), tool];
    });
  }

  function addTopic(topic: string) {
    setText((prev) => (prev.trim() ? `${prev.trim()} ${topic}` : topic).slice(0, REQUEST_MAX_LENGTH));
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (String(form.get("website") ?? "") !== "") {
      // 봇이 채운 숨은 칸: 성공한 것처럼 보이되 아무것도 보내지 않는다.
      setSent(true);
      return;
    }
    const trimmed = text.trim();
    if (trimmed.length < REQUEST_MIN_LENGTH) {
      setError(COURSE_REQUEST_MESSAGES.tooShort);
      return;
    }
    setError(null);
    setPending(true);
    try {
      await onSubmit?.({ text: trimmed, tools });
      setSent(true);
    } catch (err: unknown) {
      // 전송 함수가 던진 Error.message는 사용자에게 보여 줄 문장이다(400·429 안내 포함).
      setError(err instanceof Error && err.message ? err.message : COURSE_REQUEST_MESSAGES.server);
    } finally {
      setPending(false);
    }
  }

  function reset() {
    setText("");
    setTools([]);
    setSent(false);
  }

  return { text, tools, error, sent, pending, setText, toggleTool, addTopic, handleSubmit, reset };
}
