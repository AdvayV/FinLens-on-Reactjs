const { env } = require('../../config/env.cjs');
const { AppError } = require('../../lib/app-error.cjs');

async function generateAdvice({ prompt, history, data }) {
  if (!env.GEMINI_API_KEY) throw new AppError(503, 'AI advisor is not configured', 'AI_NOT_CONFIGURED');
  const systemPrompt = `You are FinLens, a concise financial education assistant. Give practical guidance, not guarantees, in at most four sentences.\nIncome: INR ${data.income}\nExpenses: INR ${data.expense}\nSavings rate: ${data.saveRatio.toFixed(1)}%\nDiscipline score: ${Math.round(data.score)}/100`;
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [...history, { role: 'user', parts: [{ text: prompt }] }],
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new AppError(502, 'AI provider is temporarily unavailable', 'AI_PROVIDER_ERROR');
  const body = await response.json();
  const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new AppError(502, 'AI provider returned an empty response', 'AI_PROVIDER_ERROR');
  return text;
}

module.exports = { generateAdvice };
