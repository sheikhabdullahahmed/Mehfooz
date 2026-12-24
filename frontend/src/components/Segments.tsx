// 3 hisson wali progress line (Search ke rounds, Check ke sawal).
export function Segments({ colors, className = "" }: { colors: string[]; className?: string }) {
  return (
    <span aria-hidden="true" className={`grid grid-cols-3 gap-1.5 md:gap-2 ${className}`}>
      {colors.map((color, i) => (
        <span key={i} className={`h-2 rounded-full md:h-2.5 ${color}`} />
      ))}
    </span>
  );
}
