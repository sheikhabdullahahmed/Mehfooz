type SpinnerProps = { size?: number; className?: string };

// Gol loader: halka poora ring + ghoomta hua arc. Rang text ka (currentColor) leta hai,
// is liye har button par khud match karta hai. Akele use karein to label ke saath (role="status").
export function Spinner({ size = 20, className = "" }: SpinnerProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`spinner shrink-0 ${className}`}>
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M21.5 12A9.5 9.5 0 0 0 12 2.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
