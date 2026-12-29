
const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const InterviewSession = sequelize.define(
  "InterviewSession",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    learnerId: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "learner_id",
    },

    interviewType: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "Python Technical Interview",
      field: "interview_type",
    },

    status: {
      type: DataTypes.ENUM(
        "started",
        "in_progress",
        "completed",
        "cancelled"
      ),
      defaultValue: "started",
    },

    durationSeconds: {
      type: DataTypes.INTEGER,
      defaultValue: 300,
      field: "duration_seconds",
    },

    startedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "started_at",
    },

    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "completed_at",
    },

    // Interview recording metadata
    recordingPath: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "recording_path",
    },

    recordingMimeType: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "recording_mime_type",
    },

    recordingSize: {
      type: DataTypes.BIGINT,
      allowNull: true,
      field: "recording_size",
    },
  },
  {
    tableName: "interview_sessions",
    underscored: true,
  }
);

module.exports = InterviewSession;
