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
  /** 문서 맨 위에 보이는 버전·시행일 표기 */
  readonly version: string;
  readonly title: string;
  readonly intro: string;
  readonly sections: readonly LegalSection[];
}


