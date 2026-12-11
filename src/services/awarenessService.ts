import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export interface QuizAttemptRecord {
  id: string;
  quiz_id: string;
  score: number;
  total_questions: number;
  completed_at: string;
}

const LOCAL_QUIZ_KEY = 'internshield_quiz_attempts_v1';

function readLocalAttempts(): QuizAttemptRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_QUIZ_KEY);
    return raw ? (JSON.parse(raw) as QuizAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveQuizAttempt(
  quizId: string,
  score: number,
  totalQuestions: number,
  userId?: string
): Promise<QuizAttemptRecord> {
  const localAttempt: QuizAttemptRecord = {
    id: `local-${Date.now()}`,
    quiz_id: quizId,
    score,
    total_questions: totalQuestions,
    completed_at: new Date().toISOString(),
  };

  try {
    const existing = readLocalAttempts();
    localStorage.setItem(LOCAL_QUIZ_KEY, JSON.stringify([localAttempt, ...existing].slice(0, 15)));
  } catch {
    // ignore storage quota errors
  }

  if (!isSupabaseConfigured || !userId) {
    return localAttempt;
  }

  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('scam_quiz_attempts')
      .insert({
        user_id: userId,
        quiz_id: quizId,
        score,
        total_questions: totalQuestions,
      })
      .select('id, quiz_id, score, total_questions, completed_at')
      .single();

    if (error || !data) {
      return localAttempt;
    }
    return data as QuizAttemptRecord;
  } catch {
    return localAttempt;
  }
}

export async function fetchQuizAttempts(userId?: string): Promise<QuizAttemptRecord[]> {
  const local = readLocalAttempts();
  if (!isSupabaseConfigured || !userId) {
    return local;
  }

  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('scam_quiz_attempts')
      .select('id, quiz_id, score, total_questions, completed_at')
      .order('completed_at', { ascending: false })
      .limit(10);

    if (error || !data) {
      return local;
    }
    return data as QuizAttemptRecord[];
  } catch {
    return local;
  }
}
