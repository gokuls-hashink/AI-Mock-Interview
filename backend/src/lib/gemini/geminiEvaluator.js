
const { ai, EVALUATION_MODEL } = require("./geminiClient");

function clampScore(value) {
  const score = Number(value);

  if (!Number.isFinite(score)) return 0;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function cleanStringArray(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

function parseGeminiJSON(text) {
  if (!text) {
    throw new Error("Gemini returned an empty evaluation.");
  }

  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace === -1) {
      throw new Error("Gemini did not return valid JSON.");
    }

    return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
  }
}

async function evaluateInterview(answers) {
  if (!Array.isArray(answers) || answers.length === 0) {
    throw new Error("No interview answers were provided for evaluation.");
  }

  const transcript = answers
    .sort((a, b) => {
      return (
        Number(a.questionNumber || 0) -
        Number(b.questionNumber || 0)
      );
    })
    .map((item, index) => ({
      questionNumber: item.questionNumber || index + 1,
      question: String(item.question || "").trim(),
      answer: String(item.answer || "").trim(),
    }));

  const prompt = `
You are a strict but fair Python technical interview evaluator.

Evaluate ONLY the interview transcript supplied below.

IMPORTANT EVALUATION RULES:
- Every score must be based on the learner's actual answer.
- Do not invent answers, questions, or evidence.
- Do not give a high score merely because an answer contains Python keywords.
- A short answer may receive a low score if it does not explain the concept.
- An incorrect answer must be identified as incorrect.
- Do not penalize the learner for topics that were never asked.
- Do not assume that a topic was assessed unless the questions support it.
- Evaluate correctness, conceptual understanding, reasoning, and explanation clarity.
- Do not evaluate accent, appearance, confidence, or eye contact.
- Generate feedback specifically from this transcript.
- Never reuse generic feedback that is unrelated to the learner's answers.
- The score must reflect the quality of the supplied answers.

SCORING:
- 0–39: Major misunderstanding or no meaningful answer.
- 40–59: Partial understanding with important gaps.
- 60–74: Basic understanding, but limited explanation or examples.
- 75–89: Good understanding with mostly correct explanations.
- 90–100: Excellent, accurate and well-explained understanding.

TOPIC SCORES:
- Create scores only for topics actually assessed by the questions.
- Use clear topic names such as Python fundamentals, Data structures,
  Functions, Object-oriented programming, or Exception handling.
- Do not automatically create scores for all five topics.
- If only one topic was assessed, return only that topic.
- Each topic score must be supported by the learner's answers.

Return ONLY valid JSON in this exact structure:
{
  "overallScore": 0,
  "topicScores": [
    {
      "topic": "Topic name",
      "score": 0,
      "feedback": "Specific explanation based on the answer"
    }
  ],
  "strengths": [
    "A specific demonstrated strength"
  ],
  "improvements": [
    "A specific weakness or missing concept"
  ],
  "recommendations": [
    "A practical learning action based on an identified weakness"
  ],
  "feedback": "A concise overall evaluation based on this interview"
}

The overall score should reflect the full set of answers, not an arbitrary average
of topics that were not assessed.

INTERVIEW TRANSCRIPT:
${JSON.stringify(transcript, null, 2)}
`;

  const response = await ai.models.generateContent({
    model: EVALUATION_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.2,
    },
  });

  const rawText = response.text;
  const parsed = parseGeminiJSON(rawText);

  const topicScores = Array.isArray(parsed.topicScores)
    ? parsed.topicScores.map((item) => ({
        topic: String(item.topic || "Python").trim(),
        score: clampScore(item.score),
        feedback: String(item.feedback || "").trim(),
      }))
    : [];

  const result = {
    overallScore: clampScore(parsed.overallScore),
    topicScores,
    strengths: cleanStringArray(parsed.strengths),
    improvements: cleanStringArray(parsed.improvements),
    recommendations: cleanStringArray(parsed.recommendations),
    feedback: String(parsed.feedback || "").trim(),
  };

  if (!result.feedback) {
    result.feedback = "The interview evaluation was generated.";
  }

  return result;
}

module.exports = { evaluateInterview };
