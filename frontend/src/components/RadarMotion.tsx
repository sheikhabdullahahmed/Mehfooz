import { Cell } from "./Cell";

type RadarMotionProps = {
  // Sweep aur lehron ka size (px): bahar wala ring.
  size: number;
  // Jin rings par chhote cells chakkar lagate hain (diameter, px).
  orbits: number[];
  // Chhote cell ka size.
  cell?: number;
};

const centered = (size: number) => ({ width: size, height: size, margin: -size / 2 });

// Radar ke peeche ki harkat: ghoomta sweep, bahar jati lehrein, rings par ghoomte chhote blood cells.
// Parent isay center par rakhta hai (left/top 50%). Sirf sajawat: screen reader ke liye chhupa.
export function RadarMotion({ size, orbits, cell = 26 }: RadarMotionProps) {
  return (
    <span aria-hidden="true" className="contents">
      <span className="radar-sweep pointer-events-none absolute" style={centered(size)} />
      {[0, 1.4, 2.8].map((delay) => (
        <span key={delay} className="radar-wave pointer-events-none absolute" style={{ ...centered(size), animationDelay: `${delay}s` }} />
      ))}
      {orbits.map((ring, i) => (
        <span
          key={ring}
          className={`radar-orbit pointer-events-none absolute ${i % 2 ? "reverse" : ""}`}
          style={{ ...centered(ring), ["--orbit" as string]: `${22 + i * 10}s`, animationDelay: `${-i * 7}s` }}
        >
          <span className="absolute left-1/2" style={{ top: -cell / 2, marginLeft: -cell / 2 }}>
            <Cell kind={i % 2 ? 2 : 3} size={cell} className="opacity-90" />
          </span>
          <span className="absolute left-1/2 opacity-60" style={{ bottom: -cell * 0.35, marginLeft: -cell * 0.35 }}>
            <Cell kind={1} size={Math.round(cell * 0.7)} />
          </span>
        </span>
      ))}
    </span>
  );
}
