export const DEPARTMENTS = [
  "Accounts Office",
  "Exam Cell",
  "Library",
  "Admissions Office",
  "Academic",
  "Hostel",
  "Other",
] as const;

export type Department = (typeof DEPARTMENTS)[number];
