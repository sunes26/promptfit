import { z } from "zod";

/**
 * 앱 전체가 쓰는 zod 진입점. "zod"를 직접 가져오지 말고 여기서 가져온다.
 *
 * jitless: zod 4는 빠른 검사기를 만들려고 처음에 `Function("")`으로 eval 가능 여부를 떠본다.
 * 사이트 CSP는 'unsafe-eval'을 허용하지 않아(src/lib/security/csp.ts) 브라우저가 이 시도를 막고
 * 콘솔에 CSP 위반을 남긴다. 처음부터 JIT를 끄면 떠보지도 않는다. 검사 결과는 같다.
 */
z.config({ jitless: true });

export { z };
