import { AppStateData, Subject } from '../types';
import { computeSubjectGrade, calculateSGPA, calculateCGPA } from './gradeCalc';

const GEMINI_BASE_URL =
  import.meta.env.VITE_GEMINI_BASE_URL ||
  import.meta.env.GEMINI_BASE_URL ||
  'https://gemini-web2api-clone.vercel.app/v1';
const GEMINI_API_KEY =
  import.meta.env.VITE_GEMINI_API_KEY ||
  import.meta.env.GEMINI_API_KEY ||
  'anything';

const DEFAULT_MODEL = 'gemini-3.7-flash';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isFallback?: boolean;
}

export interface AIChatRequest {
  userData: AppStateData;
  activeSemester: string;
  targetSGPA?: number;
  history: ChatMessage[];
  userMessage: string;
}

function buildAcademicContext(
  userData: AppStateData,
  activeSemester: string,
  targetSGPA?: number
): string {
  const activeSemData = userData.semesters[activeSemester];
  const activeSubjects: Subject[] = activeSemData?.subjects || [];
  const semSGPA = calculateSGPA(activeSubjects);
  const overallCGPA = calculateCGPA(userData.semesters);

  const semesterSummary = Object.entries(userData.semesters)
    .filter(([, s]) => s && (s.sgpa !== null && s.sgpa !== undefined))
    .map(([k, s]) => `Sem ${k}: ${s.sgpa}`)
    .join(', ');

  const subjectBreakdown = activeSubjects
    .map((s) => {
      const calc = computeSubjectGrade(s);
      return `- ${s.name} (${s.is_practical ? 'Practical' : 'Theory'}, ${s.credits} cr): IA=${s.ia || 0}/${s.ia_max}, Mid=${s.is_practical ? 'N/A' : `${s.mid || 0}/${s.mid_max}`}, End=${s.end || 0}/${s.end_max} -> Total=${calc.total.toFixed(1)}/${s.total_marks}, Grade=${calc.grade}`;
    })
    .join('\n');

  return `You are a concise, helpful Academic Advisor & GPA Strategist chatbot.
University Grading Rules:
- Scale: O (80-100, 10 GP), A+ (70-79, 9 GP), A (60-69, 8 GP), B+ (55-59, 7 GP), B (50-54, 6 GP), C (45-49, 5 GP), P (40-44, 4 GP), F (0-39, 0 GP). Round-up applies on percentage.
- Theory rule: End-sem exam must be >= 35/100 or automatic F regardless of total. Formula: IA + Mid + End/2.
- Practical formula: IA + End.

Student Profile:
- Overall CGPA: ${overallCGPA.cgpa !== null ? overallCGPA.cgpa.toFixed(2) : 'N/A'} (${overallCGPA.totalCredits} cr across ${overallCGPA.countedSemesters} sems)
- Recorded Semesters: ${semesterSummary || 'None'}
- Active Semester: Sem ${activeSemester} (SGPA: ${semSGPA.sgpa !== null ? semSGPA.sgpa.toFixed(2) : 'In progress'}, ${semSGPA.totalCredits} cr)
- Target CGPA: ${userData.settings?.target_cgpa ?? 'Not set'}${targetSGPA ? ` | Target SGPA: ${targetSGPA}` : ''}

Sem ${activeSemester} Subjects:
${subjectBreakdown || 'No subjects added yet.'}

Answer the student's question directly, using their actual numbers above. Keep responses clear, practical, and concise.`;
}

async function callCompletions(
  apiKey: string,
  messages: Array<{ role: string; content: string }>
): Promise<Response> {
  return fetch(`${GEMINI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      messages,
      temperature: 0.7,
    }),
  });
}

export async function sendAdvisorChat(request: AIChatRequest): Promise<{ content: string; isFallback: boolean }> {
  const { userData, activeSemester, targetSGPA, history, userMessage } = request;
  const systemPrompt = buildAcademicContext(userData, activeSemester, targetSGPA);

  const recentHistory = history.slice(-10).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const messages = [
    { role: 'system', content: systemPrompt },
    ...recentHistory,
    { role: 'user', content: userMessage },
  ];

  try {
    let response = await callCompletions(GEMINI_API_KEY, messages);
    if (response.status === 401 && GEMINI_API_KEY !== 'anything') {
      response = await callCompletions('anything', messages);
    }

    if (!response.ok) {
      throw new Error(`Gemini API returned ${response.status}`);
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new Error('Empty response from Gemini API');
    }

    return { content: reply, isFallback: false };
  } catch (err) {
    console.warn('AI chat request failed, using offline fallback:', err);
    return {
      content: buildOfflineReply(userData, activeSemester, userMessage),
      isFallback: true,
    };
  }
}

function buildOfflineReply(userData: AppStateData, activeSemester: string, userMessage: string): string {
  const subjects = userData.semesters[activeSemester]?.subjects || [];
  const { cgpa, countedSemesters } = calculateCGPA(userData.semesters);
  const { sgpa } = calculateSGPA(subjects);

  const atRisk = subjects.filter((s) => {
    const calc = computeSubjectGrade(s);
    const endNum = parseFloat(String(s.end || ''));
    return calc.points < 7 || (!s.is_practical && s.end !== '' && endNum < 35);
  });

  const lines = [
    `Offline mode (AI server unreachable). Here's a quick analysis for "${userMessage}":`,
    `• Current CGPA: ${cgpa !== null ? cgpa.toFixed(2) : '--'} (${countedSemesters} semesters) | Sem ${activeSemester} SGPA: ${sgpa !== null ? sgpa.toFixed(2) : '--'}.`,
  ];

  if (atRisk.length > 0) {
    lines.push(
      `• Watchlist subjects: ${atRisk.map((s) => `${s.name} (${computeSubjectGrade(s).grade})`).join(', ')}.`
    );
  } else if (subjects.length > 0) {
    lines.push(`• All ${subjects.length} subjects in Sem ${activeSemester} are in good standing.`);
  }

  lines.push('• Focus on high-credit Theory subjects and ensure End-Sem scores stay >= 35/100.');
  return lines.join('\n');
}
