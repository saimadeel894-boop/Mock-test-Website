export enum UserRole {
  ADMIN = 'ADMIN',
  STUDENT = 'STUDENT',
  NONE = 'NONE'
}

export enum TestStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE'
}

export interface User {
  email: string;
  name: string;
  role: UserRole;
  isSubscribed: boolean; // For students
}

export interface Test {
  id: string;
  name: string;
  status: TestStatus;
  description?: string;
  isPremium: boolean;
  generatedContent?: TestContent;
}

export interface TestContent {
  readingPassage: string;
  readingQuestion: string;
  writingPrompt: string;
  listeningScript?: string;
  listeningQuestion?: string;
  listeningAudioBase64?: string; // Raw PCM Base64
  speakingPrompt?: string;
}

export interface TestSubmission {
  readingAnswer: string;
  writingAnswer: string;
  listeningAnswer: string;
  speakingAnswer?: string; // Transcript of the session
}

export interface GradingResult {
  testId: string;
  studentEmail: string;
  readingScore: number;
  writingScore: number;
  listeningScore: number;
  speakingScore: number;
  overallBand: number;
  feedback: string; // General/Summary feedback
  readingFeedback?: string;
  listeningFeedback?: string;
  writingFeedback?: string;
  speakingFeedback?: string;
  completedAt: string;
}