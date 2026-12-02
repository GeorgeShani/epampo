export interface QuizQuestion {
  id: string
  question: string
  options: [string, string, string, string]
  correct: 0 | 1 | 2 | 3
  explanation: string
}

export const QUESTIONS: QuizQuestion[] = [
  { id: 'q1', question: 'Which language is used in the .NET programs?', options: ['Java', 'C#', 'Python', 'Ruby'], correct: 1, explanation: 'The .NET programs teach C# for ASP.NET Core apps.' },
  { id: 'q2', question: 'Which language do you learn from scratch in the SAP program?', options: ['ABAP', 'Swift', 'Kotlin', 'Go'], correct: 0, explanation: 'The SAP program teaches ABAP from the beginning.' },
  { id: 'q3', question: 'Which tool packages an app and everything it needs into a container?', options: ['Git', 'Excel', 'Docker', 'Photoshop'], correct: 2, explanation: 'Docker packages an app and its dependencies so it runs the same everywhere.' },
  { id: 'q4', question: 'Which tool is used for version control?', options: ['Docker', 'Git', 'Power BI', 'Stripe'], correct: 1, explanation: 'Git tracks changes to code.' },
  { id: 'q5', question: 'Which language is used to query relational databases?', options: ['HTML', 'CSS', 'SQL', 'C++'], correct: 2, explanation: 'SQL is the standard database query language.' },
  { id: 'q6', question: 'In the January 2025 PYPL ranking cited on the EPAM Python page, which language ranked first?', options: ['Python', 'Java', 'C#', 'PHP'], correct: 0, explanation: 'The January 2025 PYPL ranking placed Python first.' },
  { id: 'q7', question: 'Which language is used in the featured Ukraine automated testing program?', options: ['JavaScript', 'C#', 'Ruby', 'Java'], correct: 3, explanation: 'The featured course is Automated Testing in Java.' },
  { id: 'q8', question: 'Which language is used in the featured Lithuania automated testing program?', options: ['JavaScript', 'Java', 'Python', 'ABAP'], correct: 0, explanation: 'The featured course is Automated Testing in JavaScript.' },
  { id: 'q9', question: 'Fill in the blank. Data blank Engineering makes sure data is accurate and trustworthy.', options: ['Speed', 'Quality', 'Color', 'Storage'], correct: 1, explanation: 'Data Quality Engineering keeps data reliable.' },
  { id: 'q10', question: 'Fill in the blank. Data blank turns raw data into charts and dashboards.', options: ['Deletion', 'Encryption', 'Migration', 'Visualization'], correct: 3, explanation: 'Data Visualization presents data so people can understand it.' },
]

// Spare questions: used when a wrong answer leaves lives, so the same door gets a fresh question.
export const SPARES: QuizQuestion[] = [
  { id: 's1', question: 'Which cloud platform is run by Amazon?', options: ['Azure', 'AWS', 'Heroku', 'Vercel'], correct: 1, explanation: 'AWS is Amazon Web Services.' },
  { id: 's2', question: 'Which language runs natively in every web browser?', options: ['JavaScript', 'Go', 'Rust', 'COBOL'], correct: 0, explanation: 'Browsers run JavaScript natively.' },
  { id: 's3', question: 'Which of these is a relational database?', options: ['Redis', 'Kafka', 'PostgreSQL', 'Nginx'], correct: 2, explanation: 'PostgreSQL is a relational database.' },
]

export const ALL_QUESTIONS = [...QUESTIONS, ...SPARES]
