import { describe, it, expect } from 'vitest';
import { defaultProfile, validateProfile } from './profile';

const clone = () => structuredClone(defaultProfile);
describe('profile schema', () => {
  it('seeds six stable projects and the supplied career', () => {
    const p = validateProfile(defaultProfile);
    expect(p?.projects.map(a => a.id)).toEqual(['artifact-01', 'artifact-02', 'artifact-03', 'artifact-04', 'artifact-05', 'artifact-06']);
    expect(new Set(p?.projects.map(a => a.title)).size).toBe(6);
    expect(p?.career.length).toBeGreaterThanOrEqual(3);
    expect(p?.isSample).toBe(false);
  });
  it.each([null, {}, { version: 9 }, { ...defaultProfile, name: '' }, { ...defaultProfile, bio: 'x'.repeat(10001) }, { ...defaultProfile, pitches: {} }, { ...defaultProfile, projects: [] }])('rejects malformed profile %#', value => {
    expect(validateProfile(value)).toBeNull();
  });
  it('rejects duplicate IDs and incomplete artifact or career content', () => {
    const p = clone(); p.projects[1].id = 'artifact-01'; expect(validateProfile(p)).toBeNull();
    const q = clone(); q.projects[0].stack = []; expect(validateProfile(q)).toBeNull();
    const r = clone(); r.career[0].outcome = ''; expect(validateProfile(r)).toBeNull();
  });
});
