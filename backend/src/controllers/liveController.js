
const { createLiveToken } = require("../lib/gemini/liveTokenService");

async function getLiveToken(req, res, next) {
  try {
    const token = await createLiveToken();

    return res.status(200).json({
      success: true,
      message: "Gemini Live token generated successfully.",
      data: {
        token,
        model: "gemini-3.8-live",
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getLiveToken };
