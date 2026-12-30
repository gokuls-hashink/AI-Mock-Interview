
const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const InterviewSession = require("./InterviewSession");
const InterviewAnswer = require("./InterviewAnswer");
const InterviewEvaluation = require("./InterviewEvaluation");
const InterviewConfiguration = require("./InterviewConfiguration");

// Interview session -> answers
InterviewSession.hasMany(InterviewAnswer, {
  foreignKey: {
    name: "sessionId",
    field: "session_id",
    type: DataTypes.UUID,
  },
  as: "answers",
  onDelete: "CASCADE",
});

InterviewAnswer.belongsTo(InterviewSession, {
  foreignKey: {
    name: "sessionId",
    field: "session_id",
    type: DataTypes.UUID,
  },
  as: "session",
});

// Interview session -> one evaluation
InterviewSession.hasOne(InterviewEvaluation, {
  foreignKey: {
    name: "sessionId",
    field: "session_id",
    type: DataTypes.UUID,
  },
  as: "evaluation",
  onDelete: "CASCADE",
});

InterviewEvaluation.belongsTo(InterviewSession, {
  foreignKey: {
    name: "sessionId",
    field: "session_id",
    type: DataTypes.UUID,
  },
  as: "session",
});

module.exports = {
  sequelize,
  InterviewSession,
  InterviewAnswer,
  InterviewEvaluation,
  InterviewConfiguration,
};
