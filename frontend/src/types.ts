export type CategoryName = "arabic" | "german" | "math" | "toddler";

export interface QuestionBase {
  id: string;
  prompt: string;
  speak_text?: string | null;
  speak_lang?: string | null;
  audio_file?: string | null;
  hint?: string | null;
}

export interface ChoiceOption {
  id: string;
  label: string;
  visual?: string | null;
}

export interface VisualGrid {
  rows: number;
  cols: number;
  icon: string;
}

export interface MultipleChoiceQuestion extends QuestionBase {
  type: "multiple_choice";
  visual?: string | null;
  highlight_word?: string | null;
  visual_grid?: VisualGrid | null;
  options: ChoiceOption[];
  correct_id: string;
}

export interface SortBucket {
  id: string;
  label: string;
  color: string;
}

export interface CategorySortQuestion extends QuestionBase {
  type: "category_sort";
  visual?: string | null;
  display_word: string;
  buckets: SortBucket[];
  correct_bucket: string;
}

export interface SequenceBuilderQuestion extends QuestionBase {
  type: "sequence_builder";
  visual?: string | null;
  tiles: string[];
  correct_sequence: string[];
  display_result?: string | null;
}

export interface CountGroup {
  icon: string;
  count: number;
}

export interface VisualCountQuestion extends QuestionBase {
  type: "visual_count";
  visual_groups: CountGroup[];
  operator?: "+" | null;
  choices: number[];
  correct_answer: number;
}

export interface CoinBuilderQuestion extends QuestionBase {
  type: "coin_builder";
  item_name: string;
  visual: string;
  price_label: string;
  target_cents: number;
  available_coins: number[];
}

export interface MemoryPair {
  id: string;
  left_label: string;
  left_lang: string;
  right_label: string;
  right_lang: string;
  visual: string;
  left_color?: string | null;
  left_audio_file?: string | null;
  right_audio_file?: string | null;
}

export interface MemoryMatchQuestion extends QuestionBase {
  type: "memory_match";
  round_label?: string | null;
  pairs: MemoryPair[];
}

export type PuzzleShapeKind =
  | "circle"
  | "square"
  | "triangle"
  | "star"
  | "heart"
  | "diamond"
  | "moon"
  | "hexagon";

export interface ShapePuzzlePiece {
  id: string;
  label: string;
  shape?: PuzzleShapeKind | null;
  visual?: string | null;
  color: string;
}

export interface ShapePuzzleQuestion extends QuestionBase {
  type: "shape_puzzle";
  theme?: string | null;
  pieces: ShapePuzzlePiece[];
}

export type VehicleTemplate =
  | "car"
  | "fire_truck"
  | "bus"
  | "dump_truck"
  | "tractor"
  | "police_car"
  | "plane"
  | "helicopter"
  | "rocket"
  | "boat"
  | "train"
  | "jet";

export interface VehiclePart {
  id: string;
  slot_id: string;
  part_kind: string;
  label: string;
  color: string;
}

export interface VehicleBuilderQuestion extends QuestionBase {
  type: "vehicle_builder";
  vehicle: VehicleTemplate;
  vehicle_name: string;
  parts: VehiclePart[];
}

export type Question =
  | MultipleChoiceQuestion
  | CategorySortQuestion
  | SequenceBuilderQuestion
  | VisualCountQuestion
  | CoinBuilderQuestion
  | MemoryMatchQuestion
  | ShapePuzzleQuestion
  | VehicleBuilderQuestion;

export interface Level {
  id: string;
  category: CategoryName;
  order: number;
  title: string;
  subtitle: string;
  age_range: string;
  icon: string;
  theme_color: string;
  rtl: boolean;
  questions: Question[];
}

export interface LevelSummary {
  id: string;
  category: CategoryName;
  order: number;
  title: string;
  subtitle: string;
  age_range: string;
  icon: string;
  theme_color: string;
  rtl: boolean;
  question_count: number;
  question_types: string[];
  best_stars: number;
  best_score: number;
  completed: boolean;
}

export interface CategorySummary {
  id: CategoryName;
  label: string;
  native_label: string;
  rtl: boolean;
  level_count: number;
  total_stars_earned: number;
  max_stars: number;
  levels: LevelSummary[];
}

export interface CategoriesResponse {
  categories: CategorySummary[];
  total_levels: number;
}

export interface Profile {
  id: number;
  name: string;
  avatar: string;
  created_at: string;
  total_stars: number;
  completed_levels: number;
}

export interface ProgressPayload {
  profile_id: number;
  level_id: string;
  stars: number;
  score: number;
  total_questions: number;
}
