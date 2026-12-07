/** 최신호 표지의 신경망 일러스트. 장식이라 스크린리더에는 숨긴다. */
export function CoverIllustration({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 384 300"
      fill="none"
      className={className}
    >
      <circle cx="192" cy="130" r="150" stroke="white" strokeOpacity="0.14" />
      <circle cx="192" cy="130" r="112" stroke="white" strokeOpacity="0.08" />
      <path d="M192 80 L104 172 L62 232" stroke="white" strokeOpacity="0.7" strokeWidth="2" />
      <path d="M192 80 L280 172 L322 232" stroke="white" strokeOpacity="0.7" strokeWidth="2" />
      <path d="M62 232 H322" stroke="white" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 6" />
      <circle cx="104" cy="172" r="20" fill="#5b86f5" stroke="white" strokeOpacity="0.8" strokeWidth="2" />
      <circle cx="280" cy="172" r="20" fill="#5b86f5" stroke="white" strokeOpacity="0.8" strokeWidth="2" />
      <circle cx="62" cy="232" r="14" fill="#5b86f5" stroke="white" strokeOpacity="0.8" strokeWidth="2" />
      <circle cx="322" cy="232" r="14" fill="#5b86f5" stroke="white" strokeOpacity="0.8" strokeWidth="2" />
      <circle cx="192" cy="80" r="26" fill="white" />
      <path d="M180 80 L189 89 L205 71" stroke="#2f6bf2" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 40 L52 40 L60 18 M28 40 L34 34" stroke="white" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M326 52 H350 M338 40 V64" stroke="white" strokeOpacity="0.5" strokeWidth="2" />
      <path d="M312 120 H344 M312 130 H344" stroke="white" strokeOpacity="0.3" strokeWidth="2" />
      <rect x="38" y="156" width="10" height="10" stroke="white" strokeOpacity="0.4" strokeWidth="2" />
    </svg>
  );
}
