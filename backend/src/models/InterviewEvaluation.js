
const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const InterviewEvaluation = sequelize.define(
  "InterviewEvaluation",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    sessionId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      field: "session_id",
      references: {
        model: "interview_sessions",
        key: "id",
      },
    },

    overallScore: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "overall_score",
    },

    topicScores: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
      field: "topic_scores",
    },

    strengths: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },

    improvements: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },

    recommendations: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },

    feedback: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "interview_evaluations",
    timestamps: true,
    underscored: true,
  }
);

module.exports = InterviewEvaluation;
