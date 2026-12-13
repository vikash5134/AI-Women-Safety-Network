/**
 * GlassCard — re-implemented as a standard card
 *
 * The original used backdrop-filter: blur() + gradient fills (glassmorphism).
 * That's been replaced with the standard .card class — border only, no shadow,
 * no blur, no gradient — consistent with the rest of the design system.
 *
 * API is backward-compatible: same props, same rendered element.
 */

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export function GlassCard({ children, className = '', style, onClick }: GlassCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      className={`card ${className}`}
      style={{
        padding: '16px',
        ...style,
      }}
      onClick={onClick}
      {...(onClick && { type: 'button' as const })}
    >
      {children}
    </Tag>
  );
}
