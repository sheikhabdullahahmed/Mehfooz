import { Cell } from "@/components/Cell";
import { UserIcon } from "@/components/icons";
import { Initials } from "@/components/portal/Initials";
import { RadarMotion } from "@/components/RadarMotion";

// Center se rx/ry px door, angle par ek donor.
type Spot = { rx: number; ry: number; angle: number; size: number };

type RadarLayout = {
  rings: { size: number; color: string }[];
  ping: number;
  cell: number;
  border: number;
  foundSize: number;
  firstRound: Spot[];
  // Pehli jagah us donor ki hai jo haan kahe: wahan kuch dhakta nahi.
  secondRound: Spot[];
};

const LAYOUTS: Record<"phone" | "web", RadarLayout> = {
  phone: {
    rings: [
      { size: 660, color: "border-ring-3" },
      { size: 470, color: "border-ring-2" },
      { size: 300, color: "border-ring-1" },
    ],
    ping: 190,
    cell: 168,
    border: 3,
    foundSize: 84,
    firstRound: [
      { rx: 150, ry: 150, angle: 200, size: 48 },
      { rx: 150, ry: 150, angle: 325, size: 52 },
      { rx: 150, ry: 150, angle: 80, size: 46 },
      { rx: 150, ry: 150, angle: 262, size: 44 },
    ],
    // Phone patla hai, is liye bahar wala ring yahan ellipse hai.
    secondRound: [
      { rx: 172, ry: 235, angle: 312, size: 62 },
      { rx: 172, ry: 235, angle: 218, size: 52 },
      { rx: 172, ry: 235, angle: 135, size: 50 },
      { rx: 172, ry: 235, angle: 48, size: 48 },
    ],
  },
  web: {
    rings: [
      { size: 1160, color: "border-ring-4" },
      { size: 900, color: "border-ring-3" },
      { size: 660, color: "border-ring-2" },
      { size: 430, color: "border-ring-1" },
    ],
    ping: 300,
    cell: 270,
    border: 4,
    foundSize: 124,
    firstRound: [
      { rx: 215, ry: 215, angle: 200, size: 76 },
      { rx: 215, ry: 215, angle: 330, size: 82 },
      { rx: 215, ry: 215, angle: 80, size: 74 },
      { rx: 215, ry: 215, angle: 262, size: 72 },
    ],
    secondRound: [
      { rx: 330, ry: 330, angle: 308, size: 88 },
      { rx: 330, ry: 330, angle: 222, size: 80 },
      { rx: 330, ry: 330, angle: 135, size: 78 },
      { rx: 330, ry: 330, angle: 40, size: 76 },
    ],
  },
};

const centered = (size: number) => ({ width: size, height: size, margin: -size / 2 });

type RadarProps = {
  layout: "phone" | "web";
  // Kitne donors se poocha ja chuka hai. Zyada se zyada 8 nishan.
  asked: number;
  round: number;
  // Haan kehne wale ka pehla naam. Baqi kaun hain, family ko nahi batate.
  found?: string;
};

// Beech mein cell, ird gird wo donors jin se poocha ja raha hai. Parent isay center par rakhta hai.
export function Radar({ layout, asked, round, found }: RadarProps) {
  const l = LAYOUTS[layout];
  const yes = l.secondRound[0];
  const others = (round > 1 ? [...l.firstRound, ...l.secondRound.slice(1)] : l.firstRound).slice(0, found ? Math.max(asked - 1, 0) : asked);
  const at = (spot: Spot, size: number) => {
    const angle = (spot.angle * Math.PI) / 180;
    return { left: Math.round(spot.rx * Math.cos(angle) - size / 2), top: Math.round(spot.ry * Math.sin(angle) - size / 2), width: size, height: size, borderWidth: l.border };
  };
  return (
    <>
      {l.rings.map((ring) => (
        <span key={ring.size} className={`absolute rounded-full border ${ring.color}`} style={centered(ring.size)} />
      ))}
      <RadarMotion
        size={l.rings[1].size}
        orbits={[l.rings[l.rings.length - 1].size, l.rings[l.rings.length - 2].size]}
        cell={layout === "web" ? 34 : 24}
      />
      <span className="absolute animate-ping-soft rounded-full bg-accent opacity-[0.18]" style={centered(l.ping)} />
      <span className="absolute" style={{ margin: -l.cell / 2 }}>
        <span className="block animate-bob">
          <Cell kind={1} size={l.cell} />
        </span>
      </span>
      {others.map((spot, i) => (
        <span
          key={`${spot.rx}-${spot.angle}`}
          className={`absolute box-border flex items-center justify-center rounded-full border-ink bg-panel text-on-ink-soft ${found ? "opacity-35" : "donor-dot"}`}
          style={{ ...at(spot, spot.size), animationDelay: `${i * 0.12}s, ${0.5 + i * 0.45}s, ${i * 0.7}s` }}
        >
          <UserIcon size={Math.round(spot.size * 0.42)} />
        </span>
      ))}
      {found && (
        <span className="donor-found absolute box-border rounded-full border-success-bright bg-ink" style={at(yes, l.foundSize)}>
          <Initials name={found} size={l.foundSize - l.border * 2} className="bg-white text-ink" />
        </span>
      )}
    </>
  );
}
