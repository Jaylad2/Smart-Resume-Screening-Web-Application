const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;

function getClient() {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
}

/**
 * Generate a concise AI summary for a screened candidate.
 * Returns a 2-3 sentence plain-text recruiting insight.
 */
async function generateCandidateSummary({ candidateName, jobTitle, jobType, totalScore, keywordScore, semanticScore, matchedSkills, missingSkills, experience, education }) {
  try {
    const client = getClient();
    const model  = client.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });

    const prompt = `You are a recruiting assistant. Write a concise 2-3 sentence candidate summary for a recruiter.

Candidate: ${candidateName || 'Unknown'}
Applying for: ${jobTitle} (${jobType || 'full-time'})
ATS Score: ${totalScore}/100 (Keyword: ${keywordScore}, Semantic: ${semanticScore})
Experience: ${experience || 0} years | Education: ${education || 'Not specified'}
Matched Skills: ${(matchedSkills || []).slice(0, 8).join(', ')}
Missing Skills: ${(missingSkills || []).slice(0, 5).join(', ')}

Write a recruiter-friendly 2-3 sentence summary highlighting strengths and fit. Be specific and action-oriented. Do NOT use bullet points.`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    // Graceful fallback — never block screening on AI failure
    return '';
  }
}

/**
 * Use Gemini to rank and explain the top candidates in a batch.
 * Returns an array of { rank, name, reason } objects.
 */
async function generateBatchInsights({ jobTitle, results }) {
  try {
    const client = getClient();
    const model  = client.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });

    const top = results.slice(0, 5).map((r, i) =>
      `${i + 1}. ${r.candidateName || 'Unknown'} — Score: ${r.totalScore}, Skills matched: ${(r.matchedSkills || []).join(', ')}`
    ).join('\n');

    const prompt = `You are a technical recruiter reviewing candidates for: ${jobTitle}

Top Candidates:
${top}

Write ONE paragraph (3-4 sentences) summarising the talent pool quality and the overall recommendation for the recruiter. Be concise and professional.`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch {
    return '';
  }
}

/**
 * Generate AI-powered resume improvement suggestions for students.
 * Returns structured suggestions to enhance resume quality.
 */
async function generateResumeImprovements({ resumeText, skills = [], targetRole = '' }) {
  try {
    const client = getClient();
    const model  = client.getGenerativeModel({ 
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096, // Increased from 2048
      }
    });

    const prompt = `You are an expert resume coach and ATS optimization specialist. Analyze this resume and provide actionable improvement suggestions.

RESUME TEXT:
${resumeText.substring(0, 3000) || 'No resume text provided'}

DETECTED SKILLS: ${skills.slice(0, 20).join(', ') || 'None detected'}
TARGET ROLE: ${targetRole || 'General tech position'}

IMPORTANT: Respond ONLY with a valid JSON object. Keep suggestions concise.

{
  "overallScore": 75,
  "strengths": ["strength1", "strength2"],
  "improvements": [
    {
      "category": "Keywords",
      "priority": "High",
      "issue": "brief problem description",
      "suggestion": "brief actionable fix",
      "example": ""
    }
  ],
  "missingKeywords": ["keyword1", "keyword2"],
  "atsReadability": "Good",
  "recommendedSections": ["Projects"],
  "summary": "2-3 sentence assessment"
}

Focus on: ATS formatting, action verbs, keywords, and metrics. Provide 4-6 improvements. Keep ALL text fields SHORT and concise.`;

    const result  = await model.generateContent(prompt);
    const raw     = result.response.text().trim();
    console.log('Gemini raw response length:', raw.length);
    console.log('First 200 chars:', raw.substring(0, 200));
    
    // Clean up response - remove markdown code blocks and extra whitespace
    let clean = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    
    // Try to find JSON object if there's extra text
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      clean = jsonMatch[0];
    }
    
    console.log('Cleaned JSON length:', clean.length);
    
    const parsed = JSON.parse(clean);
    
    // Validate structure
    if (!parsed.overallScore || !Array.isArray(parsed.improvements)) {
      throw new Error('Invalid response structure');
    }
    
    return parsed;
  } catch (err) {
    console.error('Gemini resume improvement error:', err.message);
    if (err instanceof SyntaxError) {
      console.error('JSON Parse Error - Response may be truncated');
    }
    return {
      overallScore: 0,
      strengths: [],
      improvements: [],
      missingKeywords: [],
      atsReadability: 'Unknown',
      recommendedSections: [],
      summary: 'Unable to generate improvements at this time. Please try again.',
    };
  }
}

module.exports = { generateCandidateSummary, generateBatchInsights, generateCandidateComparison, generateResumeImprovements };

/**
 * Use Gemini to compare two specific candidates and recommend whom to hire.
 * Returns { recommendation, winnerName, reasoning }
 */
async function generateCandidateComparison({ candidateA, candidateB, jobTitle, jobType }) {
  try {
    const client = getClient();
    const model  = client.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-pro' });

    const fmt = (c) =>
      `Name: ${c.candidateName || 'Unknown'}
ATS Score: ${c.totalScore}/100 (Keyword: ${c.keywordScore}, Semantic: ${c.semanticScore})
Experience: ${c.experience || 0} yrs | Education: ${c.education || 'N/A'}
Matched Skills: ${(c.matchedSkills || []).join(', ') || 'none'}
Missing Skills: ${(c.missingSkills || []).join(', ') || 'none'}`;

    const prompt = `You are a senior technical recruiter comparing two finalists for the ${jobTitle} (${jobType || 'full-time'}) role.

CANDIDATE A:
${fmt(candidateA)}

CANDIDATE B:
${fmt(candidateB)}

Respond in this exact JSON format (no markdown, no code blocks):
{
  "winnerName": "<name of recommended hire or 'Tie'>",
  "recommendation": "<one sentence hire recommendation>",
  "reasonA": "<one sentence strength of Candidate A>",
  "reasonB": "<one sentence strength of Candidate B>",
  "decisionReasoning": "<2-3 sentence explanation of why winner is preferred>"
}`;

    const result  = await model.generateContent(prompt);
    const raw     = result.response.text().trim();
    // Strip any accidental markdown fences
    const clean   = raw.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch {
    return {
      winnerName: 'N/A',
      recommendation: 'Could not generate AI comparison at this time.',
      reasonA: '',
      reasonB: '',
      decisionReasoning: '',
    };
  }
}
