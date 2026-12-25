import Image from "next/image";

type CellProps = {
  // 1: tirchha samne se, 2: side se, 3: seedha samne se.
  kind: 1 | 2 | 3;
  // Sab se bada size jis par ye dikhega (px). Responsive size className se dein.
  size: number;
  className?: string;
};

// 3D blood cell, sirf sajawat ke liye. Har cell 3D mein jhoolta hai (globals.css cell-3d); size aur kind se
// raftaar aur shuru ka lamha alag, taa ke ek safhe ke sab cells ek saath na hilen.
export function Cell({ kind, size, className = "" }: CellProps) {
  const timing = { animationDuration: `${9 + kind * 1.5 + (size % 5) * 0.4}s`, animationDelay: `-${(size * 7) % 11}s` };
  return (
    <Image
      src={`/images/cell-${kind}.png`}
      alt=""
      width={size}
      height={size}
      loading="eager"
      className={`cell-3d block max-w-none ${className}`}
      style={timing}
    />
  );
}
