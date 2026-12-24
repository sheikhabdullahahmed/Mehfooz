import Image from "next/image";

type CellProps = {
  // 1: tirchha samne se, 2: side se, 3: seedha samne se.
  kind: 1 | 2 | 3;
  // Sab se bada size jis par ye dikhega (px). Responsive size className se dein.
  size: number;
  className?: string;
};

// 3D blood cell, sirf sajawat ke liye.
export function Cell({ kind, size, className = "" }: CellProps) {
  return (
    <Image
      src={`/images/cell-${kind}.png`}
      alt=""
      width={size}
      height={size}
      loading="eager"
      className={`block max-w-none ${className}`}
    />
  );
}
