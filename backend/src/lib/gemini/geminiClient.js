
const { GoogleGenAI } = require("@google/genai");
const { geminiApiKey } = require("../../config/env");

if (!geminiApiKey) {
  throw new Error("GEMINI_API_KEY is missing from backend .env");
}

const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
});

const EVALUATION_MODEL = "gemini-3.5-flash-lite";

module.exports = {
  ai,
  EVALUATION_MODEL,
};
