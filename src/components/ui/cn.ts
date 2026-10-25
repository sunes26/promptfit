import clsx, { type ClassValue } from "clsx";

/** 클래스 이름을 조건부로 합친다. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
