import { describe, expect, it } from 'vitest';
import { COLLECTIONS, ROLES } from '../schema/constants';
import { getTimetableDocId, normalizeDepartment, normalizeSemester } from '../schema/normalize';

describe('shared Firestore contract', () => {
  it('normalizes legacy academic identifiers and keeps a stable timetable ID', () => {
    expect(normalizeDepartment('CSE')).toBe('CS');
    expect(normalizeSemester('Semester 5')).toBe('5');
    expect(getTimetableDocId('Computer Science', 5, 'Monday')).toBe('CS_5_Monday');
  });
  it('uses the same role and collection names in every standalone app', () => {
    expect(ROLES).toEqual(['student', 'teacher', 'guard', 'driver', 'admin']);
    expect(COLLECTIONS.GATE_PASSES).toBe('gate_passes');
    expect(COLLECTIONS.CLASS_SESSIONS).toBe('class_sessions');
  });
});
