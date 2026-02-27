// Simple linear regression-style scoring using weighted features.
// y = m1*x1 + m2*x2 + m3*x3 + c
// Weights: Attendance 40%, Study Hours 30%, Internal Test Scores 30%

export function calculateSuccessProbability({ attendance, studyHours, internalScore }) {
  const a = clampToNumber(attendance);
  const s = clampToNumber(studyHours);
  const i = clampToNumber(internalScore);

  // Normalize inputs to 0-1 scale where appropriate
  const normAttendance = clamp01(a / 100); // percentage
  const normStudy = clamp01(s / 12); // assume 0-12 study hours per day
  const normInternal = clamp01(i / 100); // percentage

  const weightAttendance = 0.4;
  const weightStudy = 0.3;
  const weightInternal = 0.3;

  const intercept = 0.05; // small baseline chance

  const score =
    weightAttendance * normAttendance +
    weightStudy * normStudy +
    weightInternal * normInternal +
    intercept;

  const probability = clamp01(score);

  // Return as percentage (0-100) rounded to 2 decimals
  return Number((probability * 100).toFixed(2));
}

function clamp01(value) {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function clampToNumber(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return 0;
  return n;
}
