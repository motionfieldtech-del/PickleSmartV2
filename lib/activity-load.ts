/**
 * PickleSmart system activity-load classification.
 *
 * L1–L5 is a PickleSmart domain classification derived from Borg RPE 6–20
 * for future scheduling and activity-load decisions. It is not Borg's
 * original five-level standard scale.
 */
export type ActivityLoadLevel = "L1" | "L2" | "L3" | "L4" | "L5";

export type ActivityLoadClassification = {
  rpe: number;
  loadLevel: ActivityLoadLevel;
  label: "低負荷" | "偏低負荷" | "中等負荷" | "偏高負荷" | "高負荷";
};

const LOAD_LEVEL_LABELS: Record<ActivityLoadLevel, ActivityLoadClassification["label"]> = {
  L1: "低負荷",
  L2: "偏低負荷",
  L3: "中等負荷",
  L4: "偏高負荷",
  L5: "高負荷",
};

/**
 * Convert an integer Borg RPE value into PickleSmart's activity-load level.
 *
 * RPE 6–20 is retained as the raw measurement; L1–L5 is derived system data.
 * RPE must be an integer because the current MVP classification is defined by
 * integer boundaries and the existing project has no fractional-RPE model.
 */
export function getActivityLoadLevel(rpe: number): ActivityLoadLevel {
  if (!Number.isInteger(rpe) || rpe < 6 || rpe > 20) {
    throw new RangeError("RPE 必須是 6 至 20 的整數。 ");
  }

  if (rpe <= 9) {
    return "L1";
  }
  if (rpe <= 11) {
    return "L2";
  }
  if (rpe <= 13) {
    return "L3";
  }
  if (rpe <= 16) {
    return "L4";
  }
  return "L5";
}

/**
 * Keep raw RPE and its derived PickleSmart classification together when a
 * future player/activity data flow needs a serializable domain value.
 */
export function classifyActivityLoad(rpe: number): ActivityLoadClassification {
  const loadLevel = getActivityLoadLevel(rpe);
  return {
    rpe,
    loadLevel,
    label: LOAD_LEVEL_LABELS[loadLevel],
  };
}

export function getActivityLoadLabel(level: ActivityLoadLevel) {
  return LOAD_LEVEL_LABELS[level];
}
