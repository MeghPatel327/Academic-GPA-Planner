export interface Subject {
  id: string;
  name: string;
  credits: number;
  total_marks: number;
  is_practical: boolean;
  ia_max: number;
  mid_max: number;
  end_max: number;
  ia: string | number;
  mid: string | number;
  end: string | number;
}

export interface SemesterData {
  sgpa?: number | null;
  subjects: Subject[];
}

export interface UserSettings {
  appearance_mode: 'Dark' | 'Light' | 'System';
  last_selected_semester: string;
  target_cgpa?: number;
}

export interface UserProfile {
  uid: string;
  username: string;
  displayName?: string;
  isGuest?: boolean;
  createdAt?: string;
}

export interface AppStateData {
  semesters: Record<string, SemesterData>;
  settings: UserSettings;
}

export interface GradeScaleItem {
  grade: string;
  min: number;
  max: number;
  points: number;
}

export interface PredictionTarget {
  targetGrade: string;
  achievable: boolean;
  neededEnd?: number;
  neededMid?: number;
  neededIA?: number;
  message: string;
}

export interface PlanSubjectState {
  subject: Subject;
  targetEnd: number;
  locked: boolean;
  manual: boolean;
  finalized: boolean;
  grade: string;
  gradePoints: number;
}
