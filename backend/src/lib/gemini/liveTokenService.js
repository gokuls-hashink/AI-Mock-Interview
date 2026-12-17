
const { GoogleGenAI } = require("@google/genai");
const { geminiApiKey } = require("../../config/env");

if (!geminiApiKey) {
  throw new Error("GEMINI_API_KEY is missing.");
}

const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: {
    apiVersion: "v1beta",
  },
});

async function createLiveToken() {
  const now = Date.now();

  const tokenResponse = await ai.authTokens.create({
    config: {
      uses: 1,

      expireTime: new Date(
        now + 10 * 60 * 1000
      ).toISOString(),

      newSessionExpireTime: new Date(
        now + 60 * 1000
      ).toISOString(),

      liveConnectConstraints: {
        model: "models/gemini-3.8-live",

        config: {
          responseModalities: ["AUDIO"],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      },
    },
  });

  if (!tokenResponse.name) {
    throw new Error("Gemini did not return an authentication token.");
  }

  return tokenResponse.name;
}

module.exports = { createLiveToken };
