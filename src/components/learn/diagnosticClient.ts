import type { DiagnosticResultData } from "@/lib/content/diagnostic.types";
import { reportError } from "@/lib/monitoring";
import type { RequestOutcome } from "./quizClient";

const NETWORK_MESSAGE = "연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.";

interface DiagnosticEnvelope {
  success: boolean;
  data?: DiagnosticResultData;
  error?: string;
}

/** 진단 결과 API 호출. 정답과 추천은 이 응답으로만 받는다. */
export async function requestDiagnosticResult(
  answers: Readonly<Record<string, string>>,
): Promise<RequestOutcome<DiagnosticResultData>> {
  try {
    const res = await fetch("/api/diagnostic/result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    const body = (await res.json()) as DiagnosticEnvelope;
    if (res.ok && body.success && body.data) return { ok: true, data: body.data };
    return { ok: false, message: body.error ?? "결과를 만들지 못했어요. 다시 눌러 주세요." };
  } catch (error) {
    reportError(error, { where: "diagnostic-result" });
    return { ok: false, message: NETWORK_MESSAGE };
  }
}
