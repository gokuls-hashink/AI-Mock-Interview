
const express = require("express");
const router = express.Router();

const controller = require("../controllers/interviewConfigurationController");

router.post("/", controller.createConfiguration);

router.get("/", controller.getAllConfigurations);

router.get("/language/:language", controller.getConfigurationByLanguage);

router.get("/:id", controller.getConfigurationById);

router.put("/:id", controller.updateConfiguration);

router.delete("/:id", controller.deleteConfiguration);

module.exports = router;
