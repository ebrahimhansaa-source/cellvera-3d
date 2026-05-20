type Props = {
  size?: number
  className?: string
  showWordmark?: boolean
}

export function BrandMark({ size = 64, className, showWordmark = false }: Props) {
  const gradientId = `cv-gold-${size}`
  const sheenId = `cv-sheen-${size}`
  return (
    <div className={className} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: size * 0.18 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        aria-label="Cellvéra monogram"
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7a5d2e" />
            <stop offset="25%" stopColor="#d4af6a" />
            <stop offset="45%" stopColor="#f5e0aa" />
            <stop offset="60%" stopColor="#e8c87a" />
            <stop offset="80%" stopColor="#a8853f" />
            <stop offset="100%" stopColor="#6b4f24" />
          </linearGradient>
          <linearGradient id={sheenId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {/* Outer C — flowing crescent */}
        <path
          d="M86 22
             C 56 18, 28 36, 28 60
             C 28 84, 56 102, 86 98"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Outer C — inner shadow line for depth */}
        <path
          d="M82 30
             C 58 28, 36 42, 36 60
             C 36 78, 58 92, 82 90"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Inner counter-C — interlocked monogram */}
        <path
          d="M62 38
             C 84 38, 92 50, 92 60
             C 92 70, 84 82, 62 82"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Inner counter-C — sheen line */}
        <path
          d="M66 46
             C 82 46, 86 54, 86 60
             C 86 66, 82 74, 66 74"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Subtle highlight sheen overlay */}
        <ellipse cx="60" cy="46" rx="36" ry="10" fill={`url(#${sheenId})`} opacity="0.35" />
      </svg>

      {showWordmark && (
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 500,
            fontSize: size * 0.55,
            letterSpacing: '0.01em',
            lineHeight: 1,
            background:
              'linear-gradient(180deg,#f5e0aa 0%,#e8c87a 35%,#c9a35a 65%,#8a6f3d 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            textShadow: '0 1px 0 rgba(0,0,0,0.25)',
          }}
        >
          Cellvéra<span style={{ fontSize: '0.4em', verticalAlign: 'super', marginLeft: '0.1em' }}>®</span>
        </div>
      )}
    </div>
  )
}
