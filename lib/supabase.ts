import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Exam = {
  id: string;
  name: string;
  subject: string;
  score: number | null;
  exam_date: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Homework = {
  id: string;
  subject: string;
  homework_date: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Mistake = {
  id: string;
  source_type: 'exam' | 'homework';
  source_id: string;
  question_number: string;
  is_correct: boolean;
  correct_solution: string | null;
  student_answer: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};
