// The small games: what they are called and how to play them. The games themselves load when they come into view.
// A project gets one by its name in "Small game" (content/portfolio.json, projects, game).
export interface GameInfo {
  name: string;
  /** What to do, in one or two short sentences. */
  rule: string;
  /** The same with a keyboard. */
  keys: string;
  /** The scores that earn one, two and three ticks. */
  ticks: [number, number, number];
}

export const GAMES: Record<string, GameInfo> = {
  plotter: {
    name: 'Two motors',
    rule: 'The pen never stops. Press to switch it from one motor to the other, and keep it on the paper.',
    keys: 'Space works too.',
    ticks: [25, 75, 150],
  },
  locker: {
    name: 'Open the locker',
    rule: 'Watch the code, then type it. It gets one number longer every time the door opens.',
    keys: 'The number keys work too.',
    ticks: [4, 8, 12],
  },
  forest: {
    name: 'Guard the forest',
    rule: 'Red waves mean someone is cutting a tree. Press the tree before it falls. Leave it alone if it is only the wind.',
    keys: 'The number keys 1 to 9 work too.',
    ticks: [25, 60, 110],
  },
  switches: {
    name: 'Eight switches',
    rule: 'Turn on the switches that add up to the number, before the line runs out.',
    keys: 'The keys 1 to 8 work too.',
    ticks: [15, 35, 60],
  },
};
