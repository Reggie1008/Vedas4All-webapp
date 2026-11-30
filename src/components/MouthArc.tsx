/**
 * The places where sounds are made, drawn as one arc from the lips (left)
 * to the throat (right). The lesson walks it from the throat forward, so
 * the lit stretch of the arc grows from the right towards the active place.
 *
 * `active` is a place id, "all" to light the whole arc, or nothing for a
 * plain map.
 */

type Pt = [number, number];

// A quadratic curve: lips, the high point of the roof, throat.
const P0: Pt = [34, 112];
const P1: Pt = [220, -14];
const P2: Pt = [406, 112];

function at(t: number): Pt {
  const u = 1 - t;
  return [
    u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0],
    u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1],
  ];
}

/** The stretch of the curve from t to the throat, as its own quadratic. */
function tail(t: number): string {
  const s = at(t);
  const c: Pt = [(1 - t) * P1[0] + t * P2[0], (1 - t) * P1[1] + t * P2[1]];
  return `M${s[0]} ${s[1]} Q${c[0]} ${c[1]} ${P2[0]} ${P2[1]}`;
}

const FULL = `M${P0[0]} ${P0[1]} Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`;

export default function MouthArc({
  places,
  active,
}: {
  places: { id: string; label: string }[];
  active?: string;
}) {
  const n = places.length;
  const ts = places.map((_, i) => (n === 1 ? 0.5 : i / (n - 1)));
  const activeIndex = active === "all" ? 0 : places.findIndex((p) => p.id === active);
  const lit = activeIndex >= 0;

  return (
    <svg
      viewBox="0 0 440 156"
      className="mx-auto block w-full max-w-[26rem] overflow-visible"
      role="img"
      aria-label={
        lit && active !== "all"
          ? `Mouth map: ${places[activeIndex].label}`
          : "Mouth map: lips, teeth, roof, palate, throat"
      }
    >
      {/* The band of the mouth */}
      <path
        d={FULL}
        fill="none"
        strokeWidth="22"
        strokeLinecap="round"
        style={{ stroke: "color-mix(in srgb, var(--accent) 16%, transparent)" }}
      />
      <path
        d={FULL}
        fill="none"
        strokeWidth="2"
        strokeDasharray="2 7"
        strokeLinecap="round"
        style={{ stroke: "var(--hairline-hi)" }}
      />

      {/* How far the lesson has come, throat forward */}
      {lit && (
        <path
          key={active}
          d={tail(ts[activeIndex])}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="arc-draw"
          pathLength={1}
          style={{ stroke: "var(--accent)" }}
        />
      )}

      {places.map((p, i) => {
        const [x, y] = at(ts[i]);
        const isActive = lit && active !== "all" && i === activeIndex;
        const passed = lit && i >= activeIndex;
        return (
          <g key={p.id}>
            {isActive && (
              <circle
                cx={x}
                cy={y}
                r="17"
                className="arc-pulse"
                style={{ fill: "color-mix(in srgb, var(--accent) 30%, transparent)" }}
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={isActive ? 10 : 8}
              strokeWidth="3"
              style={{
                fill: passed ? "var(--accent)" : "var(--elevated)",
                stroke: passed ? "var(--accent)" : "var(--hairline-hi)",
                transition: "fill .4s, stroke .4s",
              }}
            />
            <text
              x={x}
              y={y + 32}
              textAnchor="middle"
              fontSize="15"
              fontWeight={isActive ? 700 : 600}
              style={{ fill: isActive ? "var(--ink)" : "var(--ink-3)" }}
            >
              {p.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
