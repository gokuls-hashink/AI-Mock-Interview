
const configurationService = require("../services/interviewConfigurationService");

function handleError(res, error) {
  const message = error.message || "Something went wrong.";

  const statusCode =
    message.includes("not found") ? 404 :
    message.includes("already exists") ? 409 :
    message.includes("required") ||
    message.includes("must") ||
    message.includes("Choose") ||
    message.includes("No active") ? 400 : 500;

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

async function createConfiguration(req, res) {
  try {
    const configuration =
      await configurationService.createConfiguration(req.body);

    return res.status(201).json({
      success: true,
      message: "Interview configuration created successfully.",
      data: configuration,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getAllConfigurations(req, res) {
  try {
    const configurations =
      await configurationService.getAllConfigurations();

    return res.status(200).json({
      success: true,
      data: configurations,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getConfigurationById(req, res) {
  try {
    const configuration =
      await configurationService.getConfigurationById(req.params.id);

    return res.status(200).json({
      success: true,
      data: configuration,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getConfigurationByLanguage(req, res) {
  try {
    const configuration =
      await configurationService.getConfigurationByLanguage(
        req.params.language
      );

    return res.status(200).json({
      success: true,
      data: configuration,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function updateConfiguration(req, res) {
  try {
    const configuration =
      await configurationService.updateConfiguration(
        req.params.id,
        req.body
      );

    return res.status(200).json({
      success: true,
      message: "Interview configuration updated successfully.",
      data: configuration,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function deleteConfiguration(req, res) {
  try {
    await configurationService.deleteConfiguration(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Interview configuration deleted successfully.",
    });
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = {
  createConfiguration,
  getAllConfigurations,
  getConfigurationById,
  getConfigurationByLanguage,
  updateConfiguration,
  deleteConfiguration,
};
