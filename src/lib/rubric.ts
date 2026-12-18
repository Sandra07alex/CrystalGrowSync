// Scoring anchors shown next to each 1–5 picker so every manager scores
// against the same definitions (consistency across teams and months).

export type DimensionKey = "output_quality" | "attendance" | "teamwork";

export const RUBRIC: Record<DimensionKey, { label: string; help: string; levels: Record<1 | 2 | 3 | 4 | 5, string> }> = {
  output_quality: {
    label: "Output Quality",
    help: "Accuracy, thoroughness and reliability of the work delivered.",
    levels: {
      1: "Frequent errors; most work needed significant rework.",
      2: "Inconsistent; several items needed corrections.",
      3: "Meets expectations; occasional minor fixes.",
      4: "Reliable, accurate work with very few corrections.",
      5: "Consistently excellent; sets the standard for the team.",
    },
  },
  attendance: {
    label: "Attendance",
    help: "Punctuality, planned leave and availability during working hours.",
    levels: {
      1: "Repeated unplanned absences affected operations.",
      2: "Several late arrivals or unplanned leaves.",
      3: "Acceptable, with a couple of minor lapses.",
      4: "Punctual and dependable all month.",
      5: "Perfect attendance; always available when needed.",
    },
  },
  teamwork: {
    label: "Teamwork",
    help: "Collaboration, communication and support for colleagues.",
    levels: {
      1: "Hard to reach; collaboration broke down.",
      2: "Limited participation in shared work.",
      3: "Cooperative when asked.",
      4: "Proactively helps and keeps others updated.",
      5: "Lifts the whole team; mentors and unblocks others.",
    },
  },
};

export const DIMENSION_KEYS = Object.keys(RUBRIC) as DimensionKey[];

export const COMMENT_MIN = 20;
export const COMMENT_MAX = 2000;

/** The AI leaves "[add …]" where it has no facts. Those must be filled in before submitting. */
export const PLACEHOLDER = /\[add\b[^\]]*\]/i;
