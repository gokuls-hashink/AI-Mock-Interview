const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const InterviewAnswer = sequelize.define(
  "InterviewAnswer",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    sessionId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "session_id",
    },

    question: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    answer: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    topic: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    questionNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "question_number",
    },
  },
  {
    tableName: "interview_answers",
    underscored: true,
  }
);

module.exports = InterviewAnswer;