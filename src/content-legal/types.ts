export type LegalBlock =
  | { readonly type: "p"; readonly text: string }
  | { readonly type: "ul"; readonly items: readonly string[] }
  | {
      readonly type: "table";
      readonly caption: string;
      readonly head: readonly string[];
      readonly rows: readonly (readonly string[])[];
    };

export interface LegalSection {
  readonly id: string;
  readonly title: string;
  readonly blocks: readonly LegalBlock[];
}

export interface LegalDocumentData {
  readonly title: string;
  readonly intro: string;
  readonly sections: readonly LegalSection[];
}

/** 두 문서가 함께 쓰는 버전 표기. */
export const LEGAL_VERSION = "v2 · 시행 2026-12-16 (공고 2026-12-09)";
