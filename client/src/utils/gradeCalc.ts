/**
 * Academic GPA Calculator - Grade Calculation Logic
 * Ported from Python to TypeScript with professional implementation
 */

import { Subject, Grade, GRADE_SCALE, GradeResult } from '../types';

/**
 * Get grade point value for a grade
 */
export function getGradePoint(grade: Grade | 'NA/Ab' | null | undefined): number {
  if (!grade) return 0;
  const entry = GRADE_SCALE.find(g => g.grade === grade);
  return entry ? entry.points : 0;
}

/**
 * Convert marks percentage to grade
 * Matches the Python implementation exactly
 */
export function getGradeFromMarks(marks: number, totalMarks: number = 100): Grade | 'NA/Ab' | null {
  if (marks === null || marks === undefined || marks < 0) return 'NA/Ab';
  const pct = totalMarks > 0 ? (marks / totalMarks) * 100 : 0;
  
  for (const { grade, min, max } of GRADE_SCALE) {
    if (pct >= min && pct <= max) {
      return grade;
    }
  }
  return 'F';
}

/**
 * Compute grade with the End ≥ 35 rule for theory subjects
 * Theory subjects fail if End exam < 35 regardless of total
 */
export function computeGradeWithEndRule(
  totalMarksObtained: number,
  totalMarksMax: number,
  endMarks: number,
  isPractical: boolean
): Grade | 'NA/Ab' | null {
  // Theory subjects fail if End < 35
  if (!isPractical && endMarks < 35) {
    return 'F';
  }
  
  if (totalMarksMax <= 0) {
    return 'F';
  }
  
  return getGradeFromMarks(totalMarksObtained, totalMarksMax);
}

/**
 * Check if a subject is finalized (all required marks entered)
 * Theory: IA, Mid, and End must be filled
 * Practical: IA and End must be filled
 */
export function isSubjectFinalized(subject: Subject): boolean {
  const ia = subject.ia;
  const end = subject.end;
  const mid = subject.mid;
  
  // All subjects need IA and End filled (non-empty strings)
  if (ia === '' || end === '') {
    return false;
  }
  
  // Theory subjects additionally need Mid
  if (!subject.is_practical) {
    return mid !== '';
  }
  
  return true;
}

/**
 * Calculate the actual final grade for a finalized subject
 */
export function computeFinalGrade(subject: Subject): Grade | 'NA/Ab' | null {
  if (!isSubjectFinalized(subject)) {
    return null;
  }
  
  const isPractical = subject.is_practical;
  const totalMarks = subject.total_marks;
  
  // Parse marks
  const ia = parseFloat(subject.ia) || 0;
  const end = parseFloat(subject.end) || 0;
  const mid = !isPractical ? (parseFloat(subject.mid) || 0) : 0;
  
  // Calculate total using same formula as SGPA tab
  let total: number;
  if (isPractical) {
    total = ia + end;
  } else {
    total = ia + mid + (end / 2);
  }
  
  total = Math.min(total, totalMarks);
  
  return computeGradeWithEndRule(total, totalMarks, end, isPractical);
}

/**
 * Calculate mark total for a subject
 */
export function calculateMarkTotal(subject: Subject): number {
  const ia = parseFloat(subject.ia) || 0;
  const end = parseFloat(subject.end) || 0;
  
  if (subject.is_practical) {
    return Math.min(ia + end, subject.total_marks);
  }
  
  const mid = parseFloat(subject.mid) || 0;
  return Math.min(ia + mid + (end / 2), subject.total_marks);
}

/**
 * Calculate individual subject grade point with End ≥ 35 rule
 */
export function calculateSubjectGradePoint(subject: Subject): number {
  const isPractical = subject.is_practical;
  const totalMarks = subject.total_marks;
  
  const ia = parseFloat(subject.ia) || 0;
  const end = parseFloat(subject.end) || 0;
  const mid = !isPractical ? (parseFloat(subject.mid) || 0) : 0;
  
  let total: number;
  if (isPractical) {
    total = ia + end;
  } else {
    total = ia + mid + (end / 2);
  }
  
  total = Math.min(total, totalMarks);
  
  const grade = computeGradeWithEndRule(total, totalMarks, end, isPractical);
  return getGradePoint(grade);
}

/**
 * Calculate SGPA for a semester
 * Formula: Σ(grade_point × credits) / total_credits
 */
export function calculateSGPA(subjects: Subject[]): number {
  if (!subjects || subjects.length === 0) {
    return 0;
  }
  
  let totalWeighted = 0;
  let totalCredits = 0;
  
  for (const subj of subjects) {
    const credit = subj.credits || 0;
    const gp = calculateSubjectGradePoint(subj);
    
    totalWeighted += gp * credit;
    totalCredits += credit;
  }
  
  return totalCredits > 0 ? totalWeighted / totalCredits : 0;
}

/**
 * Calculate CGPA across all semesters
 * Weighted by total credits per semester
 */
export function calculateCGPA(semesters: { sgpa: number; subjects: Subject[] }[]): number {
  let weightedSum = 0;
  let totalCredits = 0;
  
  for (const semData of semesters) {
    const sgpa = semData.sgpa;
    const semCredits = semData.subjects.reduce((sum, s) => sum + (s.credits || 0), 0);
    
    if (semCredits > 0) {
      weightedSum += sgpa * semCredits;
      totalCredits += semCredits;
    } else if (sgpa > 0) {
      // Fallback for semesters without credits recorded
      weightedSum += sgpa;
      totalCredits += 1;
    }
  }
  
  return totalCredits > 0 ? weightedSum / totalCredits : 0;
}

/**
 * Calculate minimum End mark needed to reach a specific grade point
 * Matches Python implementation (_plan_min_end_for_grade)
 */
export function getMinEndForGrade(
  subject: Subject,
  targetGp: number
): number | null {
  const candidates = GRADE_SCALE.filter(g => g.points === targetGp && g.grade !== 'NA/Ab');
  if (candidates.length === 0) return null;

  const ia = parseFloat(subject.ia) || 0;
  const mid = subject.is_practical ? 0 : (parseFloat(subject.mid) || 0);
  const endMax = subject.end_max;
  const totalMarks = subject.total_marks;

  let bestEnd: number | null = null;

  for (const cand of candidates) {
    const neededTotal = (cand.min / 100) * totalMarks;
    let required: number;
    if (subject.is_practical) {
      required = neededTotal - ia;
    } else {
      required = 2 * (neededTotal - ia - mid);
    }

    required = Math.max(0, required);
    if (!subject.is_practical && required < 35) {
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
 * Port of the Python desktop app's _plan_redistribute algorithm.
 * Distributes required End semester marks across unlocked subjects to achieve target SGPA.
 */
export function redistributeTargetMarks(
  subjects: Subject[],
  targetSgpa: number,
  lockedIds: Set<string> = new Set()
): { distributedMarks: Record<string, number>; achievable: boolean; predictedSgpa: number } {
  const totalCredits = subjects.reduce((sum, s) => sum + (s.credits || 0), 0);
  if (totalCredits === 0) {
    return { distributedMarks: {}, achievable: false, predictedSgpa: 0 };
  }

  const requiredPoints = targetSgpa * totalCredits;
  const distributedMarks: Record<string, number> = {};

  let lockedPoints = 0;
  const unlocked: Subject[] = [];

  subjects.forEach((subj, idx) => {
    const sId = subj.id || String(idx);
    const isLocked = lockedIds.has(sId) || isSubjectFinalized(subj);

    if (isLocked) {
      const endVal = parseFloat(subj.end) || 0;
      distributedMarks[sId] = endVal;
      const gp = calculateSubjectGradePoint({ ...subj, end: String(endVal) });
      lockedPoints += gp * (subj.credits || 0);
    } else {
      unlocked.push(subj);
      distributedMarks[sId] = 0;
    }
  });

  const remainingPoints = requiredPoints - lockedPoints;
  if (remainingPoints <= 0) {
    return {
      distributedMarks,
      achievable: true,
      predictedSgpa: calculateSGPA(subjects.map((s, idx) => ({
        ...s,
        end: String(distributedMarks[s.id || String(idx)] || 0),
      }))),
    };
  }

  // Sort unlocked subjects by highest credit first
  unlocked.sort((a, b) => (b.credits || 0) - (a.credits || 0));

  const assignedGp: Record<string, number> = {};
  unlocked.forEach((s, idx) => {
    assignedGp[s.id || String(idx)] = 0;
  });

  let totalAssigned = 0;
  let changed = true;

  while (totalAssigned < remainingPoints && changed) {
    changed = false;
    for (const s of unlocked) {
      const sId = s.id || String(unlocked.indexOf(s));
      if (totalAssigned >= remainingPoints) break;

      const current = assignedGp[sId];
      let nextGp: number | null = null;

      for (let gp = current + 1; gp <= 10; gp++) {
        const minEnd = getMinEndForGrade(s, gp);
        if (minEnd !== null && minEnd <= s.end_max) {
          nextGp = gp;
          break;
        }
      }

      if (nextGp !== null) {
        totalAssigned -= current * (s.credits || 0);
        assignedGp[sId] = nextGp;
        totalAssigned += nextGp * (s.credits || 0);
        changed = true;
      }
    }
  }

  const achievable = totalAssigned >= remainingPoints;

  unlocked.forEach((s) => {
    const sId = s.id || String(unlocked.indexOf(s));
    const gp = assignedGp[sId];
    const minEnd = getMinEndForGrade(s, gp);
    distributedMarks[sId] = Math.max(0, Math.ceil(minEnd || 0));
  });

  const predictedSubjects = subjects.map((s, idx) => ({
    ...s,
    end: String(distributedMarks[s.id || String(idx)] ?? (parseFloat(s.end) || 0)),
  }));

  const predictedSgpa = calculateSGPA(predictedSubjects);

  return { distributedMarks, achievable, predictedSgpa };
}
