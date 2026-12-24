import bank from './activityBank.json';

export const activities = Object.fromEntries(
  Object.entries(bank.activities).map(([mode, questions]) => [
    mode,
    questions.map(question => ({
      ...question,
      options: question.options.map(label => ({
        label,
        ...bank.symbols[label]
      }))
    }))
  ])
);