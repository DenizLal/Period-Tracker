/**
 * Layout for the calendar time grid: turns timed items into blocks with a
 * vertical position and, when items overlap, side-by-side columns.
 */

export type Timed = { id: string; time: string; endTime?: string };
export type Block<T extends Timed> = { item: T; startMin: number; endMin: number; col: number; cols: number };

/** Shortest block drawn, so short items stay tappable. */
export const MIN_BLOCK_MIN = 30;

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function layoutDay<T extends Timed>(items: T[]): Block<T>[] {
  const blocks = items
    .map((item) => {
      const startMin = toMinutes(item.time);
      const rawEnd = item.endTime ? toMinutes(item.endTime) : startMin + 60;
      const endMin = Math.min(24 * 60, Math.max(rawEnd, startMin + MIN_BLOCK_MIN));
      return { item, startMin, endMin, col: 0, cols: 1 };
    })
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  // Group items that overlap (directly or through a chain) and give each a column.
  let group: typeof blocks = [];
  let groupEnd = -1;
  const flush = () => {
    const colEnds: number[] = [];
    for (const b of group) {
      let c = colEnds.findIndex((end) => end <= b.startMin);
      if (c === -1) {
        c = colEnds.length;
        colEnds.push(0);
      }
      colEnds[c] = b.endMin;
      b.col = c;
    }
    for (const b of group) b.cols = colEnds.length;
    group = [];
  };
  for (const b of blocks) {
    if (group.length && b.startMin >= groupEnd) flush();
    group.push(b);
    groupEnd = Math.max(groupEnd, b.endMin);
  }
  flush();
  return blocks;
}
