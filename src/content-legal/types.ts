/** 법적 문서의 공개 문의 메일(개인정보 문의·열람·정정·삭제 요청 창구) */
export const LEGAL_CONTACT_EMAIL = "oceancode0321@gmail.com";

export type LegalBlock =
  | { readonly type: "p"; readonly text: string }
  /** `label` 뒤에 mailto 링크로 메일 주소를 보여 주는 문단 */
  | { readonly type: "contact"; readonly label: string; readonly email: string }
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


