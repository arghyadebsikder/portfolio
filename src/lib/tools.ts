// Things from the workbench, used by the tray in the footer. Single path data in a 100 x 100 box,
// so the same string works in SVG and in canvas (new Path2D).
export const TOOLS: Record<string, string> = {
  wheel: 'M50 6a44 44 0 1 0 .1 0M50 22a28 28 0 1 0 .1 0M50 42a8 8 0 1 0 .1 0M50 22v20M50 58v20M22 50h20M58 50h20M30 30l14 14M56 56l14 14M70 30L56 44M44 56L30 70',
  servo: 'M14 40h72v46H14zM6 52h8M86 52h8M6 68h8M86 68h8M30 40V26h22v14M41 26V16M20 16h42M20 12v8M62 12v8M24 56h30M24 70h20',
  stepper: 'M16 28h58v58H16zM74 46h14v22H74M45 57a18 18 0 1 0 .1 0M45 70a5 5 0 1 0 .1 0M45 70V14M24 36h.1M66 36h.1M24 78h.1M66 78h.1',
  pen: 'M38 6h24v56H38zM38 20h24M38 62l12 32l12-32M50 78v16M56 12v26',
  mic: 'M36 24a14 14 0 0 1 28 0v26a14 14 0 0 1-28 0ZM24 46c0 36 52 36 52 0M50 74v18M32 92h36M36 32h28M36 44h28',
  camera: 'M8 30h22l8-12h24l8 12h22v54H8zM50 40a18 18 0 1 0 .1 0M50 50a8 8 0 1 0 .1 0M76 42h6',
  trophy: 'M30 12h40v26c0 28-40 28-40 0ZM30 20H14c0 18 8 24 18 24M70 20h16c0 18-8 24-18 24M50 60v16M34 88h32M40 76h20v12H40z',
};

/** Letters cut from the same sheet as the tools, with their screws. Only the ones the first name needs. */
const LETTERS: Record<string, string> = {
  A: 'M6 90L37 10H63L94 90H71L65 73H35L29 90ZM42 55H58L50 32ZM50 19h.1M21 81h.1M79 81h.1',
  R: 'M14 10H58C96 10 96 57 69 60L92 90H66L46 62H36V90H14ZM36 28V45H56C68 45 68 28 56 28ZM25 19h.1M25 81h.1M75 81h.1',
  G: 'M90 31L72 41C62 22 32 27 32 50C32 74 60 80 70 64H52V47H93C97 102 9 106 9 50C9 -3 78 -6 90 31ZM20 50h.1M50 17h.1M82 56h.1',
  H: 'M10 10H33V39H67V10H90V90H67V59H33V90H10ZM21 19h.1M79 19h.1M21 81h.1M79 81h.1M50 49h.1',
  Y: 'M5 10H31L50 41L69 10H95L61 60V90H39V60ZM20 19h.1M80 19h.1M50 81h.1',
};

/** The shapes of a name, or nothing when a letter is missing above. */
export function nameShapes(name: string): string[] {
  const letters = [...name.toUpperCase()];
  return letters.every((l) => LETTERS[l]) ? letters.map((l) => LETTERS[l]) : [];
}
