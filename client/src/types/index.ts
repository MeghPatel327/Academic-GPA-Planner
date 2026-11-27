/**
 * Academic GPA Planner - TypeScript Types
 * Professional grade calculation types with strict typing
 */

export type Grade = 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'P' | 'F';

export interface GradeScale {
  grade: Grade | 'NA/Ab';
  min: number;
  max: number;
  points: number;
  isPass: boolean;
}

export interface Subject {
  id?: string;
  name: string;
  credits: number;
  is_practical: boolean;
  total_marks: number;
  ia_max: number;
  mid_max: number;
  end_max: number;
  ia: string;
  mid: string;
  end: string;
  grade?: Grade | 'NA/Ab' | null;
  grade_point?: number;
  finalized: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Semester {
  id: string;
  name?: string;
  sgpa: number;
  subjects: Subject[];
  last_updated?: string;
}

export interface UserSettings {
  appearanceMode: 'dark' | 'light';
  uiScale: number;
  lastOpenedSubject?: string;
}

export interface UserProfile {
  uid?: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt?: string;
  role?: 'user' | 'admin';
}

export interface UserData {
  uid?: string;
  profile: UserProfile;
  settings: UserSettings;
  semesters: Record<string, Semester>;
}

export interface GradeCalculationInput {
  marks: number;
  totalMarks: number;
  isPractical: boolean;
  endMarks?: number;
}

export interface GradeResult {
  grade: Grade | 'NA/Ab';
  points: number;
  percentage: number;
  passed: boolean;
  breakdown: {
    ia: number;
    mid: number | null;
    end: number;
    total: number;
  };
}

export interface AIRecommendationRequest {
  action: 'improvement' | 'grade_prediction' | 'optimization' | 'study_plan';
  data?: Record<string, unknown>;
}

export interface AIRecommendationResponse {
  success: boolean;
  response: string;
  metadata?: {
    action: string;
    timestamp: string;
  };
}

// Grade scale constant (matches Python implementation)
export const GRADE_SCALE: GradeScale[] = [
  { grade: 'O', min: 80, max: 100, points: 10, isPass: true },
  { grade: 'A+', min: 70, max: 79, points: 9, isPass: true },
  { grade: 'A', min: 60, max: 69, points: 8, isPass: true },
  { grade: 'B+', min: 55, max: 59, points: 7, isPass: true },
  { grade: 'B', min: 50, max: 54, points: 6, isPass: true },
  { grade: 'C', min: 45, max: 49, points: 5, isPass: true },
  { grade: 'P', min: 40, max: 44, points: 4, isPass: true },
  { grade: 'F', min: 0, max: 39, points: 0, isPass: false },
  { grade: 'NA/Ab', min: -1, max: -1, points: 0, isPass: false },
];

export const GRADE_NAMES: Grade[] = ['O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F'];