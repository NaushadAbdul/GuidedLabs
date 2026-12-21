import { z } from 'zod';
import {
  COLLEGE_BRANCHES,
  COLLEGE_EMAIL_ERROR,
  isCollegeEmail,
} from '@/lib/constants/academy';

export const collegeEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Please enter a valid college email address.')
  .refine(isCollegeEmail, { message: COLLEGE_EMAIL_ERROR });

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(72, 'Password cannot exceed 72 characters.')
  .regex(/[A-Z]/, 'Include at least one uppercase letter.')
  .regex(/[a-z]/, 'Include at least one lowercase letter.')
  .regex(/[0-9]/, 'Include at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Include at least one special character (e.g. !@#$%).');

export const rollNumberSchema = z
  .string()
  .trim()
  .min(4, 'Roll number must be at least 4 characters.')
  .max(24, 'Roll number cannot exceed 24 characters.')
  .regex(/^[A-Za-z0-9-]+$/, 'Roll number may only contain letters, numbers, and hyphens.')
  .transform((val) => val.toUpperCase());

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name.')
      .max(100, 'Full name is too long.'),
    rollNumber: rollNumberSchema,
    branch: z.enum(COLLEGE_BRANCHES, {
      errorMap: () => ({ message: 'Please select your branch or department.' }),
    }),
    yearOfStudy: z.coerce
      .number()
      .int()
      .min(1, 'Select a valid year (1st to 4th).')
      .max(4, 'Select a valid year (1st to 4th).'),
    email: collegeEmailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: collegeEmailSchema,
  password: z.string().min(1, 'Enter your password.'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  branch: z.enum(COLLEGE_BRANCHES),
  yearOfStudy: z.coerce.number().int().min(1).max(4),
  avatarSeed: z.string().trim().min(2).max(40),
  bio: z.string().trim().max(300).optional().default(''),
  careerGoal: z.string().trim().min(2).max(60),
  leaderboardOptIn: z.boolean(),
});

export const mentorRequestSchema = z.object({
  action: z.enum(['explain', 'hint', 'debug', 'practice', 'alternative', 'translate']),
  question: z.string().trim().min(2, 'Ask a specific question.').max(1500),
  code: z.string().max(12000).optional().default(''),
  language: z.string().max(30).optional().default('python'),
  lessonTitle: z.string().max(160).optional().default('Coding Playground'),
  lessonConcept: z.string().max(800).optional().default(''),
  errorMessage: z.string().max(1500).optional().default(''),
  targetLanguage: z.string().max(40).optional().default('English'),
  experienceLevel: z.string().max(30).optional().default('beginner'),
});

export const remoteExecutionSchema = z.object({
  language: z.enum(['python', 'c', 'cpp', 'java']),
  sourceCode: z.string().min(1, 'Code cannot be empty.').max(25000, 'Code exceeds 25KB limit.'),
  stdin: z.string().max(2000).optional().default(''),
});

export const assessmentSubmitSchema = z.object({
  experienceLevel: z.enum(['none', 'beginner', 'intermediate', 'advanced']),
  careerGoal: z.string().min(2).max(60),
  learningGoals: z.array(z.string().max(80)).max(6).default([]),
  questionIds: z.array(z.string()).min(5).max(30),
  answers: z.record(z.string(), z.string()),
});

export const lessonSubmissionSchema = z.object({
  courseSlug: z.string().min(1).max(120),
  lessonSlug: z.string().min(1).max(120),
  exerciseId: z.string().min(1).max(120),
  language: z.string().min(1).max(30),
  sourceCode: z.string().max(30000),
  stdout: z.string().max(20000).optional().default(''),
  stderr: z.string().max(10000).optional().default(''),
  durationMs: z.number().int().min(0).max(60000).optional().default(0),
});

export const lessonMetaSchema = z.object({
  courseSlug: z.string().min(1).max(120),
  lessonSlug: z.string().min(1).max(120),
  bookmarked: z.boolean().optional(),
  quizScore: z.number().int().min(0).max(50).optional(),
  quizTotal: z.number().int().min(1).max(50).optional(),
});

export function evaluatePasswordStrength(password: string) {
  const checks = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'Lowercase letter (a-z)', met: /[a-z]/.test(password) },
    { label: 'Number (0-9)', met: /[0-9]/.test(password) },
    { label: 'Special character (!@#$%)', met: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.met).length;
  const label =
    score <= 2 ? 'Weak' : score === 3 ? 'Fair' : score === 4 ? 'Strong' : 'Very Strong';
  return { checks, score, label };
}
