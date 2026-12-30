
const { InterviewConfiguration } = require("../models");

const ALLOWED_LANGUAGES = ["Python", "Java"];
const ALLOWED_DIFFICULTIES = [
  "Beginner",
  "Intermediate",
  "Advanced",
];
const ALLOWED_STATUSES = ["Active", "Inactive"];

function validateConfiguration(data) {
  if (!data.title || !String(data.title).trim()) {
    throw new Error("Interview title is required.");
  }

  if (!ALLOWED_LANGUAGES.includes(data.language)) {
    throw new Error("Language must be Python or Java.");
  }

  if (
    data.difficulty &&
    !ALLOWED_DIFFICULTIES.includes(data.difficulty)
  ) {
    throw new Error("Invalid difficulty level.");
  }

  if (
    data.status &&
    !ALLOWED_STATUSES.includes(data.status)
  ) {
    throw new Error("Invalid configuration status.");
  }

  const duration = Number(data.duration);
  const questionCount = Number(data.questionCount);

  if (!Number.isInteger(duration) || duration < 1 || duration > 180) {
    throw new Error("Duration must be between 1 and 180 minutes.");
  }

  if (
    !Number.isInteger(questionCount) ||
    questionCount < 1 ||
    questionCount > 100
  ) {
    throw new Error("Question count must be between 1 and 100.");
  }

  if (data.topics !== undefined && !Array.isArray(data.topics)) {
    throw new Error("Topics must be an array.");
  }

  return {
    title: String(data.title).trim(),
    language: data.language,
    description: data.description || "",
    difficulty: data.difficulty || "Beginner",
    duration,
    questionCount,
    status: data.status || "Active",
    topics: (data.topics || [])
      .map((topic) => String(topic).trim())
      .filter(Boolean),
    instructions: data.instructions || "",
  };
}

async function createConfiguration(data) {
  const validatedData = validateConfiguration(data);

  const existing = await InterviewConfiguration.findOne({
    where: { language: validatedData.language },
  });

  if (existing) {
    throw new Error(
      `${validatedData.language} configuration already exists. Edit the existing configuration instead.`
    );
  }

  return InterviewConfiguration.create(validatedData);
}

async function getAllConfigurations() {
  return InterviewConfiguration.findAll({
    order: [["createdAt", "DESC"]],
  });
}

async function getConfigurationById(id) {
  const configuration = await InterviewConfiguration.findByPk(id);

  if (!configuration) {
    throw new Error("Interview configuration not found.");
  }

  return configuration;
}

async function getConfigurationByLanguage(language) {
  const normalizedLanguage =
    String(language || "").toLowerCase();

  if (!["python", "java"].includes(normalizedLanguage)) {
    throw new Error("Choose Python or Java.");
  }

  const configuration = await InterviewConfiguration.findOne({
    where: {
      language:
        normalizedLanguage === "python" ? "Python" : "Java",
      status: "Active",
    },
  });

  if (!configuration) {
    throw new Error(
      `No active ${normalizedLanguage} interview configuration found.`
    );
  }

  return configuration;
}

async function updateConfiguration(id, data) {
  const configuration = await getConfigurationById(id);
  const validatedData = validateConfiguration({
    ...configuration.toJSON(),
    ...data,
  });

  await configuration.update(validatedData);

  return configuration;
}

async function deleteConfiguration(id) {
  const configuration = await getConfigurationById(id);

  await configuration.destroy();

  return { id };
}

module.exports = {
  createConfiguration,
  getAllConfigurations,
  getConfigurationById,
  getConfigurationByLanguage,
  updateConfiguration,
  deleteConfiguration,
};
