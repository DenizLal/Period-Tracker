import { describe, expect, it } from 'vitest';
import { layoutDay } from './timeGrid';

describe('layoutDay', () => {
  it('positions a single item by its times', () => {
    const [b] = layoutDay([{ id: 'a', time: '09:30', endTime: '11:00' }]);
    expect(b).toMatchObject({ startMin: 570, endMin: 660, col: 0, cols: 1 });
  });

  it('defaults to one hour and enforces a minimum height', () => {
    const [a, b] = layoutDay([
      { id: 'a', time: '08:00' },
      { id: 'b', time: '12:00', endTime: '12:05' },
    ]);
    expect(a.endMin - a.startMin).toBe(60);
    expect(b.endMin - b.startMin).toBe(30);
  });

  it('puts overlapping items side by side', () => {
    const blocks = layoutDay([
      { id: 'a', time: '10:00', endTime: '12:00' },
      { id: 'b', time: '11:00', endTime: '11:30' },
      { id: 'c', time: '13:00', endTime: '14:00' },
    ]);
    const byId = Object.fromEntries(blocks.map((b) => [b.item.id, b]));
    expect(byId.a).toMatchObject({ col: 0, cols: 2 });
    expect(byId.b).toMatchObject({ col: 1, cols: 2 });
    expect(byId.c).toMatchObject({ col: 0, cols: 1 });
  });

  it('reuses a free column inside a busy group', () => {
    const blocks = layoutDay([
      { id: 'a', time: '09:00', endTime: '12:00' },
      { id: 'b', time: '09:00', endTime: '10:00' },
      { id: 'c', time: '10:30', endTime: '11:00' },
    ]);
    const c = blocks.find((b) => b.item.id === 'c')!;
    expect(c.col).toBe(1);
    expect(c.cols).toBe(2);
  });
});
