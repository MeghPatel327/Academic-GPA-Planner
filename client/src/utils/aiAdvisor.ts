import { UserData, Semester, Subject } from '../types';
import { calculateMarkTotal, computeFinalGrade, calculateSGPA, getGradePoint } from './gradeCalc';

export interface AIAdviceResult {
  source: 'gemini' | 'heuristic';
  title: string;
  summary: string;
  highPrioritySubjects: {
    name: string;
    credits: number;
    reason: string;
    targetEndMarks: number;
    urgency: 'high' | 'medium' | 'low';
  }[];
  studyStrategy: string[];
  fullReport: string;
}

const GEMINI_API_URL = 'https://gemini-web2api-clone.vercel.app/v1/chat/completions';

/**
 * Generate context-aware academic advice using Gemini API with intelligent fallback
 */
export async function generateAcademicAdvice(
  userData: UserData,
  activeSemesterId: string,
  targetSgpa: number = 9.0
): Promise<AIAdviceResult> {
  const semester: Semester | undefined = userData.semesters[activeSemesterId];
  const subjects: Subject[] = semester?.subjects || [];
  const currentSgpa = semester ? calculateSGPA(subjects) : 0;

  // 1. Prepare analysis
  const analyzedSubjects = subjects.map(s => {
    const total = calculateMarkTotal(s);
    const grade = computeFinalGrade(s);
    const pts = getGradePoint(grade);
    const ia = parseFloat(s.ia) || 0;
    const mid = parseFloat(s.mid) || 0;
    const end = parseFloat(s.end) || 0;

    // Minimum end marks needed for theory pass
    const endPassThreshold = s.is_practical ? 0 : 35;
    const isAtRiskOfEndFail = !s.is_practical && end > 0 && end < 35;

    // For theory: total = ia + mid + end/2. For 80% (A+): need total >= 80
    // end = (80 - ia - mid) * 2
    let targetForA = s.is_practical ? Math.max(35, 70 - ia) : Math.max(35, Math.ceil((70 - ia - mid) * 2));
    targetForA = Math.min(s.end_max, Math.max(endPassThreshold, targetForA));

    let urgency: 'high' | 'medium' | 'low' = 'low';
    let reason = 'Good trajectory.';

    if (isAtRiskOfEndFail) {
      urgency = 'high';
      reason = `End semester score (${end}) violates End ≥ 35 theory requirement. Guaranteed fail unless ≥ 35.`;
    } else if (s.credits >= 4 && pts < 8) {
      urgency = 'high';
      reason = `High credit course (4 credits) with grade ${grade || 'Incomplete'}. Major drag on SGPA.`;
    } else if (pts < 7) {
      urgency = 'medium';
      reason = `Current grade point is ${pts}. Target at least 70% in remaining exams.`;
    }

    return {
      name: s.name,
      credits: s.credits,
      isPractical: s.is_practical,
      ia,
      mid,
      end,
      total,
      grade,
      points: pts,
      urgency,
      reason,
      targetEndMarks: targetForA,
    };
  });

  const highPriority = analyzedSubjects
    .filter(s => s.urgency !== 'low')
    .sort((a, b) => b.credits - a.credits)
    .map(s => ({
      name: s.name,
      credits: s.credits,
      reason: s.reason,
      targetEndMarks: s.targetEndMarks,
      urgency: s.urgency,
    }));

  // Heuristic Fallback Strategy
  const heuristicStrategies: string[] = [
    `Target SGPA: ${targetSgpa.toFixed(2)} (Current estimated: ${currentSgpa.toFixed(2)}). Focus 60% of prep time on 4-credit courses.`,
    `Mandatory rule: Theory subjects require End Sem ≥ 35 regardless of IA/Mid totals. Ensure you clear this threshold first.`,
    `Practical courses only depend on IA + End. Target maximum possible in IA to buffer the final practical exam.`,
    `In theory courses where IA + Mid are below 35, you must score at least 70/100 in End Sem to achieve grade A or higher.`
  ];

  const fallbackResult: AIAdviceResult = {
    source: 'heuristic',
    title: `Academic Performance Analysis - Semester ${activeSemesterId}`,
    summary: `Current SGPA is estimated at ${currentSgpa.toFixed(2)}. To hit your target of ${targetSgpa.toFixed(2)}, prioritize your highest-credit courses and ensure theory End Sem ≥ 35 marks.`,
    highPrioritySubjects: highPriority.length > 0 ? highPriority : analyzedSubjects.slice(0, 2).map(s => ({
      name: s.name,
      credits: s.credits,
      reason: 'Maintain strong study schedule for core subject.',
      targetEndMarks: s.targetEndMarks,
      urgency: 'medium' as const,
    })),
    studyStrategy: heuristicStrategies,
    fullReport: `### Semester ${activeSemesterId} Strategy Plan\n\n- **Target SGPA:** ${targetSgpa.toFixed(2)}\n- **Current SGPA:** ${currentSgpa.toFixed(2)}\n\n#### Focus Courses:\n${analyzedSubjects.map(s => `- **${s.name}** (${s.credits} Credits, ${s.isPractical ? 'Practical' : 'Theory'}): IA: ${s.ia}, Mid: ${s.mid || 'N/A'}, End: ${s.end || 'Pending'}. Grade: ${s.grade || 'Projected'}. Suggested End Mark: **${s.targetEndMarks}/${s.isPractical ? 50 : 100}**`).join('\n')}\n\n#### Action Items:\n${heuristicStrategies.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
  };

  // 2. Try calling Gemini API
  try {
    const prompt = `You are an expert university academic counselor and GPA optimizer.
Analyze this student's semester data:
Semester: ${activeSemesterId}
Target SGPA: ${targetSgpa}
Current SGPA: ${currentSgpa.toFixed(2)}
Subjects:
${analyzedSubjects.map(s => `- ${s.name} (${s.isPractical ? 'Practical' : 'Theory'}, ${s.credits} credits): IA=${s.ia}, Mid=${s.mid}, End=${s.end}, Current Total=${s.total.toFixed(1)}, Grade=${s.grade || 'Incomplete'}`).join('\n')}

University Rules:
1. SGPA = sum(grade_point * credits) / total_credits.
2. For Theory subjects: End Semester Exam MUST be >= 35 out of 100 to pass, regardless of total marks.
3. Total mark calculation: Practical = IA + End; Theory = IA + Mid + (End / 2).

Provide a concise, high-impact study plan:
1. Identify the top 2-3 highest leverage subjects based on credit weights.
2. Specific End Semester exam targets to reach the student's target SGPA.
3. Actionable preparation timeline.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer anything',
      },
      body: JSON.stringify({
        model: 'gemini-2.5-flash',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (content && typeof content === 'string' && content.trim().length > 20) {
        return {
          source: 'gemini',
          title: `Gemini AI Academic Strategy - Semester ${activeSemesterId}`,
          summary: `Personalized AI recommendations based on your current IA, Mid, and End marks for Semester ${activeSemesterId}.`,
          highPrioritySubjects: highPriority,
          studyStrategy: heuristicStrategies,
          fullReport: content,
        };
      }
    }
  } catch (e) {
    console.warn('Gemini API call failed or timed out, using heuristic advisor:', e);
  }

  return fallbackResult;
}
