// The pattern shapes from the tuuslice banner, drawn around 0,0 in a 100-unit box.
// Shared by the canvas (Path2D) and by inline SVG.
const INVADER = ["..#....#..", "#..####..#", "#.######.#", "###.##.###", "##########", ".########.", "..#....#..", ".##....##."];
/** Pixel art as one clean outline, so scaling never shows seams between pixels. */
const pixels = (rows: string[], px: number) => {
  const W = rows[0].length;
  const on = (x: number, y: number) => rows[y]?.[x] === "#";
  const next = new Map<string, string[]>();
  const edge = (a: number[], b: number[]) => next.set(a.join(), [...(next.get(a.join()) ?? []), b.join()]);
  rows.forEach((row, y) =>
    [...row].forEach((_, x) => {
      if (!on(x, y)) return;
      if (!on(x, y - 1)) edge([x, y], [x + 1, y]);
      if (!on(x + 1, y)) edge([x + 1, y], [x + 1, y + 1]);
      if (!on(x, y + 1)) edge([x + 1, y + 1], [x, y + 1]);
      if (!on(x - 1, y)) edge([x, y + 1], [x, y]);
    }),
  );
  const at = (k: string) => k.split(",").map((v, i) => (Number(v) - (i ? rows.length : W) / 2) * px).join(" ");
  let d = "";
  for (const start of next.keys()) {
    let k = start;
    let out = "";
    while (next.get(k)?.length) {
      out += (out ? "L" : "M") + at(k);
      k = next.get(k)!.pop()!;
    }
    if (out) d += out + "Z";
  }
  return d;
};
const circle = (r: number, x = 0, y = 0) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

export const SHAPES = {
  invader: pixels(INVADER, 10),
  pad:
    "M-28-27C-46-27-52 0-50 18C-49 32-34 34-27 22L-20 12H20L27 22C34 34 49 32 50 18C52 0 46-27 28-27Z" +
    "M-32-16h8v7h7v8h-7v7h-8v-7h-7v-8h7z" +
    circle(4.6, 26, -15) + circle(4.6, 36, -5) + circle(4.6, 16, -5) + circle(4.6, 26, 5),
  tri: "M0-44L46 38H-46ZM0-18L-24 24H24Z",
  ring: circle(44) + circle(28),
  cross: "M-40-28L-28-40L0-12L28-40L40-28L12 0L40 28L28 40L0 12L-28 40L-40 28L-12 0Z",
  plus: "M-9-42H9V-9H42V9H9V42H-9V9H-42V-9H-9Z",
} as const;
export type ShapeName = keyof typeof SHAPES;
export const SHAPE_NAMES = Object.keys(SHAPES) as ShapeName[];
