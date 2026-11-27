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
  if (marks < 0) return 'NA/Ab';
  const pct = (marks / totalMarks) * 100;
  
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
 * Get grade risk status for UI coloring
 */
export function getGradeRiskStatus(grade: Grade | 'NA/Ab' | null | undefined): 'safe' | 'risky' | 'impossible' {
  if (!grade) return 'impossible';
  
  if (['O', 'A+', 'A', 'B+'].includes(grade)) {
    return 'safe';
  } else if (['B', 'C', 'P'].includes(grade)) {
    return 'risky';
  }
  
  return 'impossible';
}

/**
 * Get grade color class based on risk status
 */
export function getGradeColorClass(grade: Grade | 'NA/Ab' | null | undefined): string {
  const status = getGradeRiskStatus(grade);
  
  switch (status) {
    case 'safe':
      return 'text-green-500';
    case 'risky':
      return 'text-yellow-500';
    case 'impossible':
    default:
      return 'text-red-500';
  }
}