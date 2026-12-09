// SSRF 방지용 호스트 검사.
// 한계: 문자열·리터럴 IP만 검사한다. DNS 해석 결과(공개 이름이 사설 IP로 풀리는 경우,
// DNS 리바인딩)는 막지 못한다. 신뢰할 수 없는 입력을 받는 서버가 아니라 에디터 로컬 CLI용이다.

function ipv4Octets(host: string): number[] | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  return o.every((n) => n <= 255) ? o : null;
}

function privateV4([a, b, c]: readonly number[]): boolean {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

function privateV6(host: string): boolean {
  const mapped = /^::ffff:(.+)$/.exec(host);
  if (mapped) {
    const rest = mapped[1];
    const v4 = ipv4Octets(rest);
    if (v4) return privateV4(v4);
    const hex = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(rest);
    if (hex) {
      const hi = parseInt(hex[1], 16);
      const lo = parseInt(hex[2], 16);
      return privateV4([hi >> 8, hi & 255, lo >> 8, lo & 255]);
    }
    return true;
  }
  if (host === "::" || host === "::1") return true;
  const first = parseInt(host.split(":")[0] || "0", 16);
  if (Number.isNaN(first)) return true;
  return (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00;
}

/** 공개 인터넷 호스트로 보이면 true. localhost·사설/예약 IP·단일 라벨 이름은 false. */
export function isPublicHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (host === "") return false;
  if (host.includes(":")) return !privateV6(host);
  const v4 = ipv4Octets(host);
  if (v4) return !privateV4(v4);
  if (/^[0-9x.]+$/i.test(host)) return false; // 8진·16진·정수 형태의 IP 표기
  if (!host.includes(".")) return false;
  return !/(^|\.)(localhost|local|internal|localdomain|lan|home|intranet)$/.test(host);
}

/** http(s) + 공개 호스트인 URL만 true. */
export function isFetchableUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (u.protocol === "http:" || u.protocol === "https:") && isPublicHost(u.hostname);
  } catch {
    return false;
  }
}
