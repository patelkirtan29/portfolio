import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';
import { describe, expect, it } from 'vitest';
import {
  JOB_BRIEFS,
  JOB_STAGES,
  jobBriefOrder,
  jobCamera,
  jobExpanded,
  jobQuadTransform,
} from './jobModel';

describe('Job Intelligence studio model', () => {
  it('produces finite camera coordinates and retraces them when scrubbed backward', () => {
    const times = Array.from({ length: 201 }, (_, index) => index / 2);
    const forward = times.map(jobCamera);

    for (const { position, target } of forward) {
      expect(position).toHaveLength(3);
      expect(target).toHaveLength(3);
      expect([...position, ...target].every(Number.isFinite)).toBe(true);
    }

    expect([...times].reverse().map(jobCamera)).toEqual([...forward].reverse());
  });

  it('preserves both camera endpoints and clamps out-of-range timeline values', () => {
    expect(jobCamera(0)).toEqual({ position: [-2.2, 4.2, 13.5], target: [-1.7, 0.1, 0] });
    expect(jobCamera(100)).toEqual({ position: [2.5, 4.4, 13.5], target: [1.8, 0.1, 0] });
    expect(jobCamera(-1)).toEqual(jobCamera(0));
    expect(jobCamera(101)).toEqual(jobCamera(100));
  });

  it('keeps interview stage frames in chronological order within the timeline', () => {
    expect(JOB_STAGES.map(({ name }) => name)).toEqual([
      'Recruiter Screen',
      'Systems Round',
      'ML Applied Round',
    ]);

    let previousFrame = -1;
    for (const { at } of JOB_STAGES) {
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThanOrEqual(100);
      expect(at).toBeGreaterThan(previousFrame);
      previousFrame = at;
    }
  });

  it('orders both brief cards with the expanded one first at each stage', () => {
    for (const [stage, { at }] of JOB_STAGES.entries()) {
      for (const time of [0, at, 69.5, 70, 100]) {
        const ids = jobBriefOrder(time, stage).map(({ id }) => id);
        expect(ids[0]).toBe(jobExpanded(time, stage));
        expect([...ids].sort()).toEqual(['seven', 'thirty']);
      }
    }

    expect(JOB_STAGES.map(({ at }, stage) => jobExpanded(at, stage))).toEqual([
      'seven',
      'thirty',
      'seven',
    ]);
  });

  it('preserves brief identities and the studio’s illustrative research status', () => {
    expect(JOB_BRIEFS.map(({ id, title }) => [id, title])).toEqual([
      ['seven', '7-Day Study Brief'],
      ['thirty', '30-Day Study Brief'],
    ]);
    expect(JOB_STAGES[0].text).toContain('illustrative brief modules');
    expect(JOB_STAGES[2].text).toContain('does not supply extraction-accuracy measurements');
  });
});

describe('Job Intelligence screen transform', () => {
  it.each([
    { shape: 'rectangle', quad: [[10, 20], [330, 20], [330, 290], [10, 290]] },
    { shape: 'trapezoid', quad: [[90, 20], [250, 20], [330, 290], [10, 290]] },
  ])('projects the screen corners onto a $shape', ({ quad }) => {
    const transform = jobQuadTransform(quad) ?? '';
    expect(transform).toMatch(/^matrix3d\(.+\)$/);
    const matrix = transform.slice('matrix3d('.length, -1).split(',').map(Number);
    expect(matrix).toHaveLength(16);
    expect(matrix.every(Number.isFinite)).toBe(true);

    const corners = [[0, 0], [640, 0], [640, 540], [0, 540]] as const;
    for (const [index, [x, y]] of corners.entries()) {
      const w = matrix[3]! * x + matrix[7]! * y + matrix[15]!;
      expect((matrix[0]! * x + matrix[4]! * y + matrix[12]!) / w).toBeCloseTo(quad[index]![0]!);
      expect((matrix[1]! * x + matrix[5]! * y + matrix[13]!) / w).toBeCloseTo(quad[index]![1]!);
    }
  });

  it('rejects incomplete, nonfinite, and collapsed quads and zero-width screens', () => {
    const square = [[0, 0], [1, 0], [1, 1], [0, 1]];
    expect(jobQuadTransform(square.slice(0, 3))).toBeNull();
    expect(jobQuadTransform([[0, 0], [1, 0], [NaN, 1], [0, 1]])).toBeNull();
    expect(jobQuadTransform([[0, 0], [1, 0], [2, 0], [3, 0]])).toBeNull();
    expect(jobQuadTransform(square, 0)).toBeNull();
  });
});

it('parses the Job Intelligence chamber TSX with Vite', async () => {
  const filename = fileURLToPath(
    new URL('../components/job-intelligence/JobIntelligenceChamber.tsx', import.meta.url),
  );
  const source = await readFile(filename, 'utf8');

  await expect(transformWithOxc(source, filename)).resolves.toHaveProperty('code');
});
