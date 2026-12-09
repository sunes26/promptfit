/** Select가 쓰는 순수 계산 함수 (옵션 목록은 바꾸지 않고 인덱스만 돌려준다). */

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

type Options = readonly SelectOption[];

export function isEnabled(options: Options, index: number): boolean {
  return index >= 0 && index < options.length && !options[index].disabled;
}

/** from에서 dir(+1/-1) 방향으로 가장 가까운 활성 항목. 끝에서 멈춘다(순환 없음). 없으면 from 유지. */
export function stepEnabled(options: Options, from: number, dir: 1 | -1): number {
  for (let i = from + dir; i >= 0 && i < options.length; i += dir) {
    if (isEnabled(options, i)) return i;
  }
  return from;
}

export function firstEnabled(options: Options): number {
  return options.findIndex((option) => !option.disabled);
}

export function lastEnabled(options: Options): number {
  for (let i = options.length - 1; i >= 0; i -= 1) {
    if (isEnabled(options, i)) return i;
  }
  return -1;
}

/** 열 때 처음 활성화할 항목: 선택 항목이 선택 가능하면 그것, 아니면 첫 활성 항목. */
export function initialActive(options: Options, value: string): number {
  const selected = options.findIndex((option) => option.value === value);
  return isEnabled(options, selected) ? selected : firstEnabled(options);
}

/**
 * typeahead: label이 query로 시작하는 활성 항목의 인덱스(없으면 -1).
 * 한 글자만 반복 입력하면 현재 다음 항목부터, 여러 글자면 현재 항목부터 찾는다.
 */
export function findTypeahead(options: Options, query: string, current: number): number {
  const needle = query.toLowerCase();
  if (!needle) return -1;
  const start = needle.length === 1 ? current + 1 : Math.max(current, 0);
  for (let offset = 0; offset < options.length; offset += 1) {
    const index = (start + offset) % options.length;
    if (isEnabled(options, index) && options[index].label.toLowerCase().startsWith(needle)) return index;
  }
  return -1;
}
