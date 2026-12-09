/**
 * 운영(production)에서만 결과를 한 번 계산해 모듈에 보관하는 메모이제이션.
 *
 * - 개발(next dev)·테스트에서는 캐시하지 않는다: MDX를 고치면 바로 반영돼야 하고(HMR), 테스트는 CONTENT_DIR을 바꿔 가며 쓴다.
 * - 보관한 값은 호출자가 고칠 수 없게 호출할 때마다 복사본(structuredClone)을 돌려준다.
 *   파싱(파일 읽기·gray-matter·zod)보다 복사가 훨씬 싸고, 호출자가 중첩 배열을 바꿔도 다른 호출에 새지 않는다.
 */
export function memoizeInProduction<T>(compute: () => T): () => T {
  let cached: { value: T } | undefined;
  return () => {
    if (process.env.NODE_ENV !== "production") return compute();
    cached ??= { value: compute() };
    return structuredClone(cached.value);
  };
}
