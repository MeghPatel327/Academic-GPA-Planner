import { AppStateData, Subject } from '../types';
import { computeSubjectGrade, calculateSGPA, calculateCGPA } from './gradeCalc';

const GEMINI_BASE_URL = import.meta.env.VITE_GEMINI_BASE_URL || import.meta.env.GEMINI_BASE_URL || 'https://gemini-web2api-clone.vercel.app/v1';
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY || 'anything';

export interface AIRecommendationRequest {
  userData: AppStateData;
  activeSemester: string;
  targetSGPA?: number;
  targetCGPA?: number;
  customPrompt?: string;
}

export interface AIRecommendationResponse {
  summary: string;
  actionItems: string[];
  weakAreas: string[];
  strategyTips: string[];
}

export async function fetchAIAdvice(request: AIRecommendationRequest): Promise<AIRecommendationResponse> {
  const { userData, activeSemester, targetSGPA, targetCGPA, customPrompt } = request;

  // Prepare context summary
  const activeSemData = userData.semesters[activeSemester];
  const activeSubjects: Subject[] = activeSemData?.subjects || [];
  const semSGPA = calculateSGPA(activeSubjects);
  const overallCGPA = calculateCGPA(userData.semesters);

  const subjectBreakdown = activeSubjects.map((s) => {
    const calc = computeSubjectGrade(s);
    return `- ${s.name} (${s.is_practical ? 'Practical' : 'Theory'}, ${s.credits} Credits): IA=${s.ia || 0}/${s.ia_max}, Mid=${s.is_practical ? 'N/A' : s.mid || 0}/${s.mid_max}, End=${s.end || 0}/${s.end_max} -> Current Grade: ${calc.grade} (Total: ${calc.total.toFixed(1)}/${s.total_marks})`;
  }).join('\n');

  const systemPrompt = `You are an expert Academic Advisor & GPA Strategist for college engineering and university students.
Your university grading rules:
1. Scale: O (80-100, 10 GP), A+ (70-79, 9 GP), A (60-69, 8 GP), B+ (55-59, 7 GP), B (50-54, 6 GP), C (45-49, 5 GP), P (40-44, 4 GP), F (0-39, 0 GP).
2. CRITICAL THEORY RULE: For theory subjects, End-sem exam must be >= 35 out of 100, otherwise student automatically fails (F) regardless of total marks!
3. Practical subjects: IA + End. Theory: IA + Mid + (End / 2). Total = 100.
High credit subjects impact SGPA drastically. Give practical, high-impact tactical advice to maximize their SGPA/CGPA.`;

  const userQuery = `Current Academic Profile:
- Active Semester: Semester ${activeSemester}
- Semester SGPA: ${semSGPA.sgpa !== null ? semSGPA.sgpa : 'In Progress'} (Credits: ${semSGPA.totalCredits})
- Overall CGPA: ${overallCGPA.cgpa !== null ? overallCGPA.cgpa : 'Not available'}
${targetSGPA ? `- Target SGPA for Semester: ${targetSGPA}` : ''}
${targetCGPA ? `- Target Cumulative CGPA: ${targetCGPA}` : ''}

Subject Details for Semester ${activeSemester}:
${subjectBreakdown || 'No subjects registered yet.'}

${customPrompt ? `Student's specific question: "${customPrompt}"` : 'Please provide strategic advice on maximizing my GPA.'}

Respond in strict valid JSON format with keys:
{
  "summary": "1-2 concise summary sentences outlining status and feasibility",
  "actionItems": ["specific step 1", "specific step 2", "specific step 3"],
  "weakAreas": ["risk factor or subject that needs urgent attention"],
  "strategyTips": ["tactical study/scoring advice, highlighting End >= 35 rule where applicable"]
}`;

  try {
    const response = await fetch(`${GEMINI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GEMINI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gemini-1.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userQuery },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '{}';

    try {
      // Parse JSON from code fences if present
      const cleanJson = content.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      const parsed = JSON.parse(cleanJson);
      return {
        summary: parsed.summary || 'Recommendations generated based on your academic marks.',
        actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : ['Focus on high-credit subjects.'],
        weakAreas: Array.isArray(parsed.weakAreas) ? parsed.weakAreas : ['Subjects below 50% current marks.'],
        strategyTips: Array.isArray(parsed.strategyTips) ? parsed.strategyTips : ['Ensure End exams are >= 35 marks.'],
      };
    } catch {
      return {
        summary: content.slice(0, 200),
        actionItems: ['Review your End exam requirements.'],
        weakAreas: ['Theory subjects with pending End exams.'],
        strategyTips: ['Keep End-semester score above 35 to prevent failing.'],
      };
    }
  } catch (err: unknown) {
    console.warn('AI Advisor call failed, using intelligent offline fallback', err);
    return generateOfflineAdvice(activeSubjects, targetSGPA);
  }
}

export function generateOfflineAdvice(subjects: Subject[], targetSGPA?: number): AIRecommendationResponse {
  const weak: string[] = [];
  const actions: string[] = [];
  const tips: string[] = [];

  for (const s of subjects) {
    const calc = computeSubjectGrade(s);
    if (!s.is_practical) {
      const endVal = parseFloat(String(s.end || '0')) || 0;
      if (s.end !== '' && endVal < 35) {
        weak.push(`Critical: ${s.name} has End mark ${endVal} < 35 (Immediate Fail Rule).`);
      }
    }
    if (calc.points < 6 && (Number(s.credits) || 0) >= 3) {
      weak.push(`${s.name} (${s.credits} Credits) is currently at Grade ${calc.grade}.`);
      actions.push(`Target higher End score in ${s.name} to salvage grade points.`);
    }
  }

  if (actions.length === 0) {
    actions.push('Maintain consistent internal assessment (IA) scores across all subjects.');
    actions.push('Prioritize 4-credit subjects during exam preparation.');
  }

  tips.push('Theory subjects require at least 35/100 in the End-Sem exam to pass.');
  if (targetSGPA) {
    tips.push(`To reach SGPA ${targetSGPA}, focus first on subjects where IA and Mid scores are already high.`);
  }

  return {
    summary: 'Strategic academic breakdown calculated from your current score distribution.',
    actionItems: actions,
    weakAreas: weak.length > 0 ? weak : ['None detected - steady performance!'],
    strategyTips: tips,
  };
}
