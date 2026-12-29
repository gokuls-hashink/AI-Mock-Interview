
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
  if (!text || typeof text !== "string") {
    throw new Error("Gemini returned an empty evaluation.");
  }

  let cleaned = text.trim();

  // Remove Markdown code fences.
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  // Extract the JSON object if additional text exists.
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("Gemini response does not contain a JSON object.");
  }

  cleaned = cleaned.substring(firstBrace, lastBrace + 1);

  try {
    const parsed = JSON.parse(cleaned);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Evaluation must be a JSON object.");
    }

    return parsed;
  } catch (error) {
    console.error("Invalid Gemini evaluation JSON:", cleaned);
    console.error("JSON parsing error:", error.message);

    throw new Error(
      `Gemini returned malformed evaluation JSON: ${error.message}`
    );
  }
}

async function generateEvaluationResponse(prompt) {
  const response = await ai.models.generateContent({
    model: EVALUATION_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  return response.text;
}

async function evaluateInterview(answers, language = "python") {
  if (!Array.isArray(answers) || answers.length === 0) {
    throw new Error("No interview answers were provided for evaluation.");
  }

  const selectedLanguage =
    String(language).toLowerCase() === "java" ? "Java" : "Python";

  const transcript = [...answers]
    .sort(
      (a, b) =>
        Number(a.questionNumber || 0) -
        Number(b.questionNumber || 0)
    )
    .map((item, index) => ({
      questionNumber: item.questionNumber || index + 1,
      question: String(item.question || "").trim(),
      answer: String(item.answer || "").trim(),
    }));

  const languageTopics =
    selectedLanguage === "Java"
      ? `
JAVA TOPICS:
- Java fundamentals and features
- JVM, JDK and JRE
- Primitive and reference data types
- Classes, objects and constructors
- Encapsulation, inheritance, polymorphism and abstraction
- Interfaces and abstract classes
- Method overloading and overriding
- String, StringBuilder and StringBuffer
- Collections Framework
- Exception handling
- static and final keywords
- Garbage collection
- Basic multithreading concepts
`
      : `
PYTHON TOPICS:
- Python fundamentals and features
- Variables and data types
- Lists, tuples, sets and dictionaries
- Mutable and immutable objects
- Functions and arguments
- Classes and objects
- Inheritance and polymorphism
- Exception handling
- Modules and packages
- List comprehensions
- Iterators and generators
`;

  const prompt = `
You are a strict but fair ${selectedLanguage} technical interview evaluator.

Evaluate ONLY the ${selectedLanguage} interview transcript supplied below.

${languageTopics}

IMPORTANT EVALUATION RULES:
- Evaluate only the learner's actual answers.
- Do not invent answers, questions, or evidence.
- Do not give high scores merely for programming keywords.
- Identify incorrect answers.
- Do not penalize topics that were never asked.
- Evaluate correctness, conceptual understanding, reasoning and clarity.
- Use only ${selectedLanguage} concepts and terminology.
- Do not evaluate accent, appearance, confidence or eye contact.
- Generate feedback specifically from this transcript.
- Do not use generic feedback unrelated to the answers.
- Do not mix Python and Java evaluation criteria.

SCORING:
- 0–39: Major misunderstanding or no meaningful answer.
- 40–59: Partial understanding with important gaps.
- 60–74: Basic understanding with limited explanation.
- 75–89: Good understanding with mostly correct explanations.
- 90–100: Excellent, accurate and well-explained understanding.

TOPIC SCORES:
- Include only topics actually assessed.
- Each score must be supported by the answers.
- Do not automatically include every topic.

Return ONLY valid JSON. Do not use Markdown code fences.
Use exactly this structure:

{
  "overallScore": 0,
  "topicScores": [
    {
      "topic": "Topic name",
      "score": 0,
      "feedback": "Specific explanation"
    }
  ],
  "strengths": [
    "Specific demonstrated strength"
  ],
  "improvements": [
    "Specific weakness or missing concept"
  ],
  "recommendations": [
    "Practical learning action"
  ],
  "feedback": "Overall evaluation"
}

The overall score must reflect the full set of answers.

INTERVIEW TRANSCRIPT:
${JSON.stringify(transcript, null, 2)}
`;

  let parsed;

  // First attempt.
  try {
    const rawText = await generateEvaluationResponse(prompt);
    parsed = parseGeminiJSON(rawText);
  } catch (firstError) {
    console.error(
      "First Gemini evaluation attempt failed:",
      firstError.message
    );

    // Retry once with stricter JSON instructions.
    try {
      const retryPrompt = `
${prompt}

IMPORTANT: Your previous response was not valid JSON.
Generate the evaluation again.
Return one complete, syntactically valid JSON object.
Use double quotes for all keys and string values.
Do not include trailing commas.
Do not include comments or Markdown.
Escape quotation marks inside string values.
`;

      const retryText = await generateEvaluationResponse(retryPrompt);
      parsed = parseGeminiJSON(retryText);
    } catch (retryError) {
      console.error(
        "Gemini evaluation retry failed:",
        retryError.message
      );

      throw new Error(
        `Interview evaluation failed after retry: ${retryError.message}`
      );
    }
  }

  const topicScores = Array.isArray(parsed.topicScores)
    ? parsed.topicScores.map((item) => ({
        topic: String(item.topic || selectedLanguage).trim(),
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
