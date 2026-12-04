import type { Subject, GradeScaleItem, SemesterData } from '../types';

export const GRADE_SCALE: GradeScaleItem[] = [
  { grade: 'O', min: 80, max: 100, points: 10 },
  { grade: 'A+', min: 70, max: 79, points: 9 },
  { grade: 'A', min: 60, max: 69, points: 8 },
  { grade: 'B+', min: 55, max: 59, points: 7 },
  { grade: 'B', min: 50, max: 54, points: 6 },
  { grade: 'C', min: 45, max: 49, points: 5 },
  { grade: 'P', min: 40, max: 44, points: 4 },
  { grade: 'F', min: 0, max: 39, points: 0 },
];

export const GRADE_NAMES = GRADE_SCALE.filter((g) => g.grade !== 'F').map((g) => g.grade);

export function getGradePoint(grade: string): number {
  const match = GRADE_SCALE.find((g) => g.grade === grade);
  return match ? match.points : 0;
}

export function getGradeFromMarks(marks: number | null, totalMarks: number = 100): string {
  if (marks === null || isNaN(marks)) return 'F';
  const pct = totalMarks > 0 ? (marks / totalMarks) * 100 : 0;
  for (const item of GRADE_SCALE) {
    if (pct >= item.min && pct <= item.max) {
      return item.grade;
    }
  }
  return 'F';
}

/**
 * Theory subjects fail if End < 35 regardless of total marks.
 * Practical subjects do not have the End >= 35 strict floor.
 */
export function computeGradeWithEndRule(
  totalMarksObtained: number,
  totalMarksMax: number,
  endMarks: number,
  isPractical: boolean
): string {
  if (!isPractical && endMarks < 35) {
    return 'F';
  }
  if (totalMarksMax <= 0) return 'F';
  const pct = (totalMarksObtained / totalMarksMax) * 100;
  for (const item of GRADE_SCALE) {
    if (pct >= item.min && pct <= item.max) {
      return item.grade;
    }
  }
  return 'F';
}

/**
 * Checks if subject has all required marks entered:
 * Practical: IA != '' AND End != ''
 * Theory: IA != '' AND Mid != '' AND End != ''
 */
export function isSubjectFinalized(subj: Subject): boolean {
  const isPrac = subj.is_practical;
  const ia = String(subj.ia ?? '').trim();
  const end = String(subj.end ?? '').trim();

  if (ia === '' || end === '') return false;
  if (!isPrac) {
    const mid = String(subj.mid ?? '').trim();
    if (mid === '') return false;
  }
  return true;
}

/**
 * Computes the total scaled marks for a subject:
 * Practical: IA + End
 * Theory: IA + Mid + (End / 2)
 */
export function computeSubjectTotal(subj: Subject, iaVal?: number, midVal?: number, endVal?: number): number {
  const ia = iaVal ?? (parseFloat(String(subj.ia || '0')) || 0);
  const end = endVal ?? (parseFloat(String(subj.end || '0')) || 0);
  const isPrac = subj.is_practical;
  const totalMax = subj.total_marks || 100;

  let total = 0;
  if (isPrac) {
    total = ia + end;
  } else {
    const mid = midVal ?? (parseFloat(String(subj.mid || '0')) || 0);
    total = ia + mid + end / 2;
  }
  return Math.max(0, Math.min(total, totalMax));
}

/**
 * Computes grade for a subject based on its current marks
 */
export function computeSubjectGrade(subj: Subject): { grade: string; points: number; total: number; isFinal: boolean } {
  const isFinal = isSubjectFinalized(subj);
  const total = computeSubjectTotal(subj);
  const end = parseFloat(String(subj.end || '0')) || 0;
  const grade = computeGradeWithEndRule(total, subj.total_marks || 100, end, subj.is_practical);
  return {
    grade,
    points: getGradePoint(grade),
    total,
    isFinal,
  };
}

/**
 * Calculates semester SGPA from subjects list
 */
export function calculateSGPA(subjects: Subject[]): { sgpa: number | null; totalCredits: number } {
  if (!subjects || subjects.length === 0) return { sgpa: null, totalCredits: 0 };

  let weightedPoints = 0;
  let totalCredits = 0;

  for (const subj of subjects) {
    const cr = Number(subj.credits) || 0;
    const { points } = computeSubjectGrade(subj);
    weightedPoints += points * cr;
    totalCredits += cr;
  }

  if (totalCredits <= 0) return { sgpa: null, totalCredits: 0 };
  const rawSgpa = weightedPoints / totalCredits;
  return {
    sgpa: parseFloat(rawSgpa.toFixed(2)),
    totalCredits,
  };
}

/**
 * Calculates overall CGPA across all semesters
 */
export function calculateCGPA(semesters: Record<string, SemesterData>): { cgpa: number | null; totalCredits: number; countedSemesters: number } {
  let weightedPoints = 0;
  let totalCredits = 0;
  let countedSemesters = 0;

  for (const semKey of Object.keys(semesters)) {
    const sem = semesters[semKey];
    if (!sem) continue;

    // Use stored SGPA or derive from subjects
    let sgpa = sem.sgpa;
    if (sgpa === undefined || sgpa === null) {
      if (sem.subjects && sem.subjects.length > 0) {
        const calc = calculateSGPA(sem.subjects);
        sgpa = calc.sgpa;
      }
    }

    if (sgpa !== undefined && sgpa !== null && !isNaN(sgpa)) {
      const semCredits = (sem.subjects || []).reduce((acc, s) => acc + (Number(s.credits) || 0), 0);
      const effectiveCredits = semCredits > 0 ? semCredits : 20; // default 20 credits if not specified
      weightedPoints += sgpa * effectiveCredits;
      totalCredits += effectiveCredits;
      countedSemesters++;
    }
  }

  if (totalCredits <= 0 || countedSemesters === 0) {
    return { cgpa: null, totalCredits: 0, countedSemesters: 0 };
  }

  return {
    cgpa: parseFloat((weightedPoints / totalCredits).toFixed(2)),
    totalCredits,
    countedSemesters,
  };
}

/**
 * Grade point for a given End mark in SGPA distribution
 */
export function gradePointForEnd(
  ia: number,
  mid: number,
  end: number,
  isPractical: boolean,
  totalMarks: number = 100
): number {
  const total = isPractical ? ia + end : ia + mid + end / 2;
  const grade = computeGradeWithEndRule(Math.min(total, totalMarks), totalMarks, end, isPractical);
  return getGradePoint(grade);
}

/**
 * Minimum End exam mark required to achieve target grade points
 */
export function minEndForGrade(
  ia: number,
  mid: number,
  targetGp: number,
  isPractical: boolean,
  endMax: number,
  totalMarks: number = 100
): number | null {
  const candidates = GRADE_SCALE.filter((g) => g.points === targetGp);
  if (candidates.length === 0) return null;

  let bestEnd: number | null = null;
  for (const c of candidates) {
    const neededTotal = (c.min / 100) * totalMarks;
    let required: number;
    if (isPractical) {
      required = neededTotal - ia;
    } else {
      required = 2 * (neededTotal - ia - mid);
    }
    required = Math.max(0, required);
    if (!isPractical && required < 35) {
      required = 35;
    }
    if (required <= endMax) {
      if (bestEnd === null || required < bestEnd) {
        bestEnd = required;
      }
    }
  }
  return bestEnd;
}

/**
 * Interactive SGPA redistribution algorithm (from Python implementation)
 */
export function redistributeSGPATarget(
  subjects: Subject[],
  targetSGPA: number,
  currentState: Record<string, { targetEnd: number; locked: boolean; manual: boolean }>
): {
  success: boolean;
  allocations: Record<string, number>;
  predictedSGPA: number;
} {
  const totalCredits = subjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
  if (totalCredits === 0) return { success: false, allocations: {}, predictedSGPA: 0 };

  const requiredPoints = targetSGPA * totalCredits;
  const allocations: Record<string, number> = {};

  let lockedPoints = 0;
  for (const s of subjects) {
    const isFinal = isSubjectFinalized(s);
    const st = currentState[s.id] || {
      targetEnd: isFinal ? parseFloat(String(s.end || '0')) || 0 : 0,
      locked: isFinal,
      manual: isFinal,
    };

    if (st.locked || st.manual || isFinal) {
      const endVal = isFinal ? parseFloat(String(s.end || '0')) || 0 : st.targetEnd;
      allocations[s.id] = endVal;
      const gp = gradePointForEnd(
        parseFloat(String(s.ia || '0')) || 0,
        parseFloat(String(s.mid || '0')) || 0,
        endVal,
        s.is_practical,
        s.total_marks || 100
      );
      lockedPoints += gp * (Number(s.credits) || 0);
    }
  }

  const remainingPoints = requiredPoints - lockedPoints;
  const unlocked = subjects.filter((s) => {
    const isFinal = isSubjectFinalized(s);
    const st = currentState[s.id];
    return !isFinal && (!st || (!st.locked && !st.manual));
  });

  // Sort unlocked descending by credits
  unlocked.sort((a, b) => (Number(b.credits) || 0) - (Number(a.credits) || 0));

  const assignedGp: Record<string, number> = {};
  for (const s of unlocked) assignedGp[s.id] = 0;

  const maxGp: Record<string, number> = {};
  for (const s of unlocked) {
    maxGp[s.id] = gradePointForEnd(
      parseFloat(String(s.ia || '0')) || 0,
      parseFloat(String(s.mid || '0')) || 0,
      s.end_max || (s.is_practical ? 50 : 100),
      s.is_practical,
      s.total_marks || 100
    );
  }

  let totalAssigned = 0;
  let changed = true;
  while (totalAssigned < remainingPoints && changed) {
    changed = false;
    for (const s of unlocked) {
      if (totalAssigned >= remainingPoints) break;
      const cur = assignedGp[s.id];
      let nextGp: number | null = null;
      for (let gp = cur + 1; gp <= maxGp[s.id]; gp++) {
        const minEnd = minEndForGrade(
          parseFloat(String(s.ia || '0')) || 0,
          parseFloat(String(s.mid || '0')) || 0,
          gp,
          s.is_practical,
          s.end_max || (s.is_practical ? 50 : 100),
          s.total_marks || 100
        );
        if (minEnd !== null && minEnd <= (s.end_max || 100)) {
          nextGp = gp;
          break;
        }
      }
      if (nextGp !== null) {
        totalAssigned -= cur * (Number(s.credits) || 0);
        assignedGp[s.id] = nextGp;
        totalAssigned += nextGp * (Number(s.credits) || 0);
        changed = true;
      }
    }
  }

  for (const s of unlocked) {
    const gp = assignedGp[s.id];
    const end = minEndForGrade(
      parseFloat(String(s.ia || '0')) || 0,
      parseFloat(String(s.mid || '0')) || 0,
      gp,
      s.is_practical,
      s.end_max || (s.is_practical ? 50 : 100),
      s.total_marks || 100
    );
    allocations[s.id] = Math.max(0, end ?? 0);
  }

  // Compute final achieved SGPA
  let finalPoints = 0;
  for (const s of subjects) {
    const endVal = allocations[s.id] ?? 0;
    const gp = gradePointForEnd(
      parseFloat(String(s.ia || '0')) || 0,
      parseFloat(String(s.mid || '0')) || 0,
      endVal,
      s.is_practical,
      s.total_marks || 100
    );
    finalPoints += gp * (Number(s.credits) || 0);
  }

  const predictedSGPA = parseFloat((finalPoints / totalCredits).toFixed(2));
  const success = totalAssigned >= remainingPoints || predictedSGPA >= targetSGPA;

  return {
    success,
    allocations,
    predictedSGPA,
  };
}
