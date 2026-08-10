export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type UserRole = "user" | "admin";
export type Difficulty = "easy" | "moderate" | "hard";
export type ExamMode = "practice" | "mock";
export type AttemptStatus = "in_progress" | "submitted" | "expired";
export type EssayStatus = "submitted" | "graded" | "failed";

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  exam_time_multiplier: number;
  weekly_time_budget_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type DomainRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  sort_order: number;
  created_at: string;
}

export type QuestionRow = {
  id: string;
  domain_id: string;
  stem: string;
  difficulty: Difficulty;
  legal_citations: string[];
  tags: string[];
  correct_rationale: string;
  reference_module: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type QuestionOptionRow = {
  id: string;
  question_id: string;
  label: string;
  content: string;
  is_correct: boolean;
  rationale: string;
}

export type ExamConfigRow = {
  id: string;
  name: string;
  mode: ExamMode;
  domain_ids: string[];
  question_count: number;
  duration_seconds: number;
  passing_threshold: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export type AttemptRow = {
  id: string;
  user_id: string;
  config_id: string | null;
  mode: ExamMode;
  duration_seconds: number;
  passing_threshold: number;
  status: AttemptStatus;
  score_percentage: number | null;
  passed: boolean | null;
  report: Json | null;
  started_at: string;
  submitted_at: string | null;
}

export type AttemptQuestionRow = {
  id: string;
  attempt_id: string;
  question_id: string;
  position: number;
  selected_option_id: string | null;
  is_correct: boolean | null;
  time_spent_ms: number;
  answered_at: string | null;
}

export type EssayPromptRow = {
  id: string;
  title: string;
  prompt: string;
  kind: "essay" | "case";
  min_words: number;
  max_words: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export type EssaySubmissionRow = {
  id: string;
  user_id: string;
  prompt_id: string;
  content_html: string;
  content_text: string;
  word_count: number;
  status: EssayStatus;
  model: string | null;
  rubric_snapshot: Json | null;
  scores: Json | null;
  overall_score: number | null;
  feedback: string | null;
  error: string | null;
  submitted_at: string;
  graded_at: string | null;
}

export type RubricConfigRow = {
  id: boolean;
  model: string;
  strictness: number;
  temperature: number;
  system_prompt: string;
  criteria: Json;
  updated_by: string | null;
  updated_at: string;
}

export type SystemLogRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  metadata: Json;
  created_at: string;
}

type TableDef<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<ProfileRow, Omit<ProfileRow, "created_at" | "updated_at">>;
      domains: TableDef<DomainRow, Omit<DomainRow, "id" | "created_at"> & { id?: string }>;
      questions: TableDef<
        QuestionRow,
        Omit<QuestionRow, "id" | "created_at" | "updated_at"> & { id?: string }
      >;
      question_options: TableDef<QuestionOptionRow, Omit<QuestionOptionRow, "id"> & { id?: string }>;
      exam_configs: TableDef<ExamConfigRow, Omit<ExamConfigRow, "id" | "created_at"> & { id?: string }>;
      attempts: TableDef<
        AttemptRow,
        Omit<AttemptRow, "id" | "started_at" | "submitted_at" | "score_percentage" | "passed" | "report" | "status"> & {
          id?: string;
          status?: AttemptStatus;
        }
      >;
      attempt_questions: TableDef<
        AttemptQuestionRow,
        Omit<AttemptQuestionRow, "id" | "selected_option_id" | "is_correct" | "time_spent_ms" | "answered_at"> & {
          id?: string;
          selected_option_id?: string | null;
          is_correct?: boolean | null;
          time_spent_ms?: number;
          answered_at?: string | null;
        }
      >;
      essay_prompts: TableDef<EssayPromptRow, Omit<EssayPromptRow, "id" | "created_at"> & { id?: string }>;
      essay_submissions: TableDef<
        EssaySubmissionRow,
        Omit<EssaySubmissionRow, "id" | "submitted_at" | "graded_at"> & {
          id?: string;
          graded_at?: string | null;
        }
      >;
      rubric_config: TableDef<RubricConfigRow>;
      system_logs: TableDef<SystemLogRow, Omit<SystemLogRow, "id" | "created_at"> & { id?: string }>;
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
