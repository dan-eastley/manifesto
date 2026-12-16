/**
 * Check-in question sets (Blueprint v1.0 Appendix A, inherited by v1.1).
 * Radio/select only — never free text. Option `score` is optional and reflective;
 * `prompt` names a conversation prompt (config/locale `prompts.*`) the option triggers.
 * Question and option wording lives in config/locale (questions.<key>.*).
 */
import type { Level } from "./constants";

export type PromptKey =
  | "mismatch"
  | "wilting"
  | "thriving"
  | "divergence"
  | "each_other"
  | "no_longer"
  | "one_carrying_more"
  | "tension"
  | "be_retired"
  | "rethink";

export type QuestionOption = { key: string; score?: number; prompt?: PromptKey };
export type Question = { key: string; options: QuestionOption[] };

export const RETROSPECTIVE_QUESTIONS: Question[] = [
  {
    key: "cadence_feel",
    options: [
      { key: "very_consistent", score: 1 },
      { key: "some_slips", score: 0 },
      { key: "rarely", score: -1 },
    ],
  },
  {
    key: "blocker",
    options: [
      { key: "nothing_flowed" },
      { key: "time" },
      { key: "energy_motivation" },
      { key: "circumstances" },
      { key: "each_other", prompt: "each_other" },
    ],
  },
];

export const SEASONAL_QUESTIONS: Question[] = [
  {
    key: "still_true",
    options: [
      { key: "yes_strongly", score: 1 },
      { key: "mostly", score: 0 },
      { key: "less_than_before", score: -1, prompt: "no_longer" },
      { key: "no_longer", score: -2, prompt: "no_longer" },
    ],
  },
  {
    key: "direction",
    options: [
      { key: "steadily", score: 1 },
      { key: "slowly", score: 0 },
      { key: "stalled", score: -1 },
      { key: "drifting_away", score: -2 },
    ],
  },
  {
    key: "balance",
    options: [{ key: "well_balanced" }, { key: "one_carrying_more", prompt: "one_carrying_more" }],
  },
  {
    key: "nourished",
    options: [{ key: "our_habits" }, { key: "each_other" }, { key: "circumstances" }, { key: "little_lately" }],
  },
  {
    key: "neglected",
    options: [
      { key: "time_together" },
      { key: "communication" },
      { key: "follow_through" },
      { key: "nothing_major" },
    ],
  },
  {
    key: "tension",
    options: [{ key: "none" }, { key: "a_little" }, { key: "noticeable", prompt: "tension" }],
  },
  {
    key: "pride",
    options: [{ key: "real_progress" }, { key: "small_wins" }, { key: "showing_up" }, { key: "hard_season" }],
  },
  {
    key: "change_paths",
    options: [{ key: "keep_as_is" }, { key: "tweak" }, { key: "rethink", prompt: "rethink" }],
  },
  {
    key: "next_season",
    options: [
      { key: "stay_the_focus" },
      { key: "grow_in_importance" },
      { key: "ease_off" },
      { key: "be_retired", prompt: "be_retired" },
    ],
  },
  {
    key: "support",
    options: [
      { key: "more_time" },
      { key: "more_honesty" },
      { key: "more_patience" },
      { key: "more_fun" },
      { key: "more_structure" },
    ],
  },
];

export const QUESTIONS: Record<Level, Question[]> = {
  reflection: [],
  retrospective: RETROSPECTIVE_QUESTIONS,
  seasonal: SEASONAL_QUESTIONS,
};

export function findOption(level: Level, questionKey: string, optionKey: string) {
  const q = QUESTIONS[level].find((x) => x.key === questionKey);
  return q?.options.find((o) => o.key === optionKey);
}
