
import { useCallback, useState } from "react";

const initialQuestions = [
  {
    question: "What is the difference between a list and a tuple in Python?",
    topic: "Python Data Structures",
  },
  {
    question: "Can you explain how dictionaries work in Python?",
    topic: "Python Data Structures",
  },
  {
    question: "What is the difference between == and is in Python?",
    topic: "Python Fundamentals",
  },
  {
    question: "Can you explain the concept of inheritance in Python?",
    topic: "Object-Oriented Programming",
  },
  {
    question: "How does exception handling work in Python?",
    topic: "Exception Handling",
  },
];

export default function useInterviewQuestions() {
  const [questions, setQuestions] = useState(initialQuestions);
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentQuestion = questions[currentIndex] || null;

  const nextQuestion = useCallback(() => {
    setCurrentIndex((previous) =>
      Math.min(previous + 1, questions.length - 1)
    );
  }, [questions.length]);

  const addQuestion = useCallback((question, topic) => {
    if (!question?.trim()) return;

    setQuestions((previous) => [
      ...previous,
      {
        question: question.trim(),
        topic: topic || "Python Fundamentals",
      },
    ]);
  }, []);

  const resetQuestions = useCallback(() => {
    setQuestions(initialQuestions);
    setCurrentIndex(0);
  }, []);

  return {
    questions,
    currentQuestion,
    currentIndex,
    nextQuestion,
    addQuestion,
    resetQuestions,
    isLastQuestion: currentIndex === questions.length - 1,
  };
}
