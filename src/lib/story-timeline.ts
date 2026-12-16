export const STAGES = [
  {
    id: "dawn",
    start: 0,
    end: 0.08,
    title: "Sunrise",
    line: "Before anything was built, the sun came up over land that belonged to no one.",
  },
  {
    id: "plants",
    start: 0.08,
    end: 0.16,
    title: "Plants",
    line: "Small things reached for the light first.",
  },
  {
    id: "trees",
    start: 0.16,
    end: 0.26,
    title: "Trees",
    line: "Given time, they became a forest that held the ground.",
  },
  {
    id: "rain",
    start: 0.26,
    end: 0.34,
    title: "Rain",
    line: "The forest held water, and the water came back as rain.",
  },
  {
    id: "birds",
    start: 0.34,
    end: 0.46,
    title: "Birds",
    line: "Life filled the canopy. Nothing here was in a hurry.",
  },
  {
    id: "arrival",
    start: 0.46,
    end: 0.54,
    title: "Arrival",
    line: "Then people arrived, and the first road was cut through the trees.",
  },
  {
    id: "towers",
    start: 0.54,
    end: 0.64,
    title: "Towers",
    line: "The trees came down. Buildings and towers rose in their place.",
  },
  {
    id: "traffic",
    start: 0.64,
    end: 0.74,
    title: "Traffic",
    line: "One car became dozens, and the road never emptied.",
  },
  {
    id: "smoke",
    start: 0.74,
    end: 0.84,
    title: "Smoke",
    line: "Everything they burned rose and stayed in the air.",
  },
  {
    id: "shrink",
    start: 0.84,
    end: 0.9,
    title: "The trees shrink",
    line: "The forest lost the water it had been holding.",
  },
  {
    id: "dry",
    start: 0.9,
    end: 0.95,
    title: "The rain stops",
    line: "The cycle that fed everything had broken.",
  },
  {
    id: "end",
    start: 0.95,
    end: 1,
    title: "The ecosystem dies",
    line: "No single act did this. It was all of us, together.",
  },
] as const;

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Every visual and audio level is derived from scroll progress here
export function amounts(p: number) {
  return {
    growth: smooth(0.08, 0.2, p),
    birds: smooth(0.34, 0.4, p) * (1 - smooth(0.5, 0.56, p)),
    rain: smooth(0.26, 0.3, p) * (1 - smooth(0.88, 0.92, p)),
    cut: smooth(0.5, 0.62, p) * 0.6,
    city: smooth(0.52, 0.66, p),
    road: smooth(0.44, 0.5, p),
    cars:
      p < 0.58
        ? 0
        : p < 0.64
        ? 1
        : Math.min(12, Math.floor((p - 0.64) * 60) + 2),
    smog: smooth(0.7, 0.8, p),
    smoke: smooth(0.72, 0.78, p),
    shrink: smooth(0.84, 0.92, p),
    dead: smooth(0.9, 1, p),
  };
}

export type Amounts = ReturnType<typeof amounts>;
