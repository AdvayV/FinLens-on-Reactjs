const express = require('express');
const auth = require('../middleware/auth.cjs');

const router = express.Router();

router.post('/advisor', auth, async (req, res) => {
  try {
    const { prompt, history, data } = req.body;
    const systemPrompt = `You are an expert AI financial advisor named FinLens integrated into a user's local web tracker. Keep responses under 4 sentences and practical.

User Context Snapshot:
- Total Income Tracked: ₹${data.income}
- Total Expenses Tracked: ₹${data.expense}
- Current Savings Rate: ${data.saveRatio.toFixed(1)}%
- App calculated Discipline Score: ${Math.round(data.score)}/100`;

    const contents = [];
    if (history && history.length > 0) {
      history.forEach((msg) => {
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.parts[0].text }],
        });
      });
    }
    contents.push({ role: 'user', parts: [{ text: prompt }] });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
        }),
      }
    );
    const aiData = await response.json();
    if (aiData.error) {
      throw new Error(aiData.error.message);
    }
    const responseText = aiData.candidates[0].content.parts[0].text;
    return res.json({ response: responseText });
  } catch (error) {
    return res.status(500).json({ message: 'AI generation failed', error: error.message });
  }
});

module.exports = router;
