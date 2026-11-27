import { onRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

const db = admin.firestore();

// Gemini API configuration
const GEMINI_BASE_URL = process.env.GEMINI_BASE_URL || 'https://gemini-web2api-clone.vercel.app/v1';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

/**
 * AI Proxy function for Gemini API
 * Provides grade improvement recommendations based on user's data
 */
export const aiRecommend = onRequest(async (request) => {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace('Bearer ', '');
  
  if (!token) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    const uid = decodedToken.uid;
    
    const { action, data } = await request.json();
    const validActions = ['improvement', 'grade_prediction', 'optimization', 'study_plan'];
    
    if (!validActions.includes(action)) {
      return new Response(JSON.stringify({ 
        error: 'Invalid action. Must be one of: ' + validActions.join(', ') 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    // Fetch user's semester data for context
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return new Response(JSON.stringify({ error: 'User data not found' }), { status: 404 });
    }
    
    const userData = userDoc.data() as any;
    const semesters = userData?.semesters || {};
    
    // Build the AI prompt based on action
    const prompt = buildAIPrompt(action, userData, data);
    
    // Call Gemini API
    const aiResponse = await callGeminiAPI(prompt, action);
    
    return new Response(JSON.stringify({ 
      success: true, 
      response: aiResponse 
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    console.error('AI proxy error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

/**
 * Build context-aware prompt for Gemini
 */
function buildAIPrompt(action: string, userData: any, data: any): string {
  const semesters = userData?.semesters || {};
  
  let prompt = `
  You are a senior academic advisor specializing in exam preparation and grade optimization.
  
  Analyze the following student data and provide professional, actionable recommendations.
  
  STUDENT DATA:
  ${formatUserDataForPrompt(userData, semesters)}
  
  REQUEST: ${action.replace('_', ' ').toUpperCase()}
  ${data ? `ADDITIONAL DATA: ${JSON.stringify(data, null, 2)}` : ''}
  
  FORMAT YOUR RESPONSE:
  - Be specific and actionable
  - Prioritize recommendations
  - Use clear, professional language
  - Include specific targets where possible
  `;
  
  return prompt;
}

/**
 * Format user data for AI prompt
 */
function formatUserDataForPrompt(userData: any, semesters: any): string {
  let formatted = `Email: ${userData.email || 'N/A'}\n`;
  formatted += `Current Role: ${semesters.length || 0} semester(s) tracked\n\n`;
  
  formatted += `SEMESTERS:\n`;
  for (const [semId, semData] of Object.entries(semesters)) {
    const sem = semData as any;
    formatted += `\nSemester ${semId} (SGPA: ${sem.sgpa || 'N/A'}):\n`;
    formatted += `  Subjects:\n`;
    for (const subj of (sem.subjects || [])) {
      const s = subj as any;
      const total = s.ia ? (parseInt(s.ia) + (s.mid ? parseInt(s.mid) : 0) + (parseInt(s.end) / 2)) : 0;
      formatted += `    - ${s.name} (${s.is_practical ? 'Practical' : 'Theory'}, Cr:${s.credits})\n`;
      formatted += `      IA: ${s.ia || '-'} | ${!s.is_practical ? `Mid: ${s.mid || '-'} | ` : ''}End: ${s.end || '-'}\n`;
      formatted += `      Current Score: ${total.toFixed(1)}/${s.total_marks} | Grade: ${s.grade || '-'}\n`;
    }
  }
  
  return formatted;
}

/**
 * Call Gemini API with the prepared prompt
 */
async function callGeminiAPI(prompt: string, action: string): Promise<string> {
  if (!GEMINI_API_KEY) {
    // Return educational response if no API key available
    return getFallbackRecommendation(action, prompt);
  }
  
  const response = await fetch(`${GEMINI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gemini-3.7-flash',
      messages: [
        { role: 'user', content: prompt }
      ],
      api_key: GEMINI_API_KEY
    }),
  });
  
  if (!response.ok) {
    const error = await response.text();
    console.error('Gemini API error:', response.status, error);
    
    // Fallback to local recommendations
    return getFallbackRecommendation(action, prompt);
  }
  
  const data = await response.json();
  return data?.choices?.[0]?.message?.content || getFallbackRecommendation(action, prompt);
}

/**
 * Fallback recommendations when Gemini API is unavailable
 */
function getFallbackRecommendation(action: string, prompt: string): string {
  const recommendations: Record<string, string> = {
    improvement: `
PROFESSIONAL GRADE IMPROVEMENT RECOMMENDATIONS

Based on your semester data, here are my prioritized recommendations:

1. SUBJECT PRIORITIZATION
   - Focus maximum study time on subjects with lowest grade points
   - Target subjects where you're 1-2 grade points below your target

2. STRATEGIC APPROACH
   - For Theory subjects: End exam carries 50% weight after midterm
   - For Practical subjects: End exam is 50% of total score
   - Always maintain End ≥ 35 to pass (theory rule)

3. ACTIONABLE STEPS
   - Review weak areas in past exam papers
   - Create a study schedule allocating more hours to critical subjects
   - Practice previous year's end exam questions
    `,
    
    grade_prediction: `
GRADE PREDICTION ANALYSIS

To get an accurate prediction, please provide:
- Your projected IA (Internal Assignment) marks
- Your expected Mid-term marks (theory only)
- Your target End exam marks
- Or let me know if you want to explore "what-if" scenarios

Example format:
"IA: 22, Mid: 18, End: 75" - I will calculate your expected grade.
    `,
    
    optimization: `
MARK OPTIMIZATION STRATEGY

To optimize your SGPA with limited study time:

1. HIGH IMPACT SUBJECTS: Focus on high-credit subjects first
2. EFFICIENT STUDY: Allocate time based on: (Credits × Current Gap to Next Grade)
3. END EXAM FOCUS: For theory, aim for End ≥ 35 minimum, then work upward
4. PRACTICAL STRATEGY: Since IA + End = Total, balance preparation

Calculate: Optimal End = (Target Grade Point × Credits) - (IA + Mid) for theory
    `,
    
    study_plan: `
PERSONALIZED STUDY PLAN

Based on your academic profile:

1. WEEKLY SCHEDULE
   - 40% time: Weak subjects (need most improvement)
   - 30% time: Medium subjects (maintain scores)
   - 20% time: Strong subjects (consolidate knowledge)
   - 10% time: Review and practice tests

2. STUDY TECHNIQUES
   - Active recall for theory
   - Past papers for end exam preparation
   - Topic-wise mock tests
   - Weekly progress tracking

3. MINDSET
   - Consistent daily study > Cramming
   - Focus on understanding, not memorization
   - Regular self-assessment
    `
  };
  
  return recommendations[action] || recommendations.improvement;
}

export default aiRecommend;