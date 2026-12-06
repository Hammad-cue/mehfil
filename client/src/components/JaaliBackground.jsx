/** A faint Mughal jaali lattice behind every screen, fading out in the middle. */
export default function JaaliBackground() {
  return (
    <svg className="jaali" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="jaali-tile" width="48" height="48" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="14" y="14" width="20" height="20" />
            <rect x="14" y="14" width="20" height="20" transform="rotate(45 24 24)" />
            <path d="M0 0L14 14M48 0L34 14M0 48L14 34M48 48L34 34M0 24H9.9M38.1 24H48M24 0V9.9M24 38.1V48" />
          </g>
        </pattern>
        <linearGradient id="jaali-fade" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".42" stopColor="#fff" stopOpacity="0" />
          <stop offset=".78" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".75" />
        </linearGradient>
        <mask id="jaali-mask" maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill="url(#jaali-fade)" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="url(#jaali-tile)" opacity=".17" mask="url(#jaali-mask)" />
    </svg>
  );
}
