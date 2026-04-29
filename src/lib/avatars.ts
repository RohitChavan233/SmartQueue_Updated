// Preset avatar emojis — students pick one instead of uploading a photo
export const PRESET_AVATARS = [
  "🦁", "🐯", "🐼", "🐧", "🦊", "🐨", "🐸", "🐵",
  "🦉", "🐺", "🐻", "🐰", "🐱", "🐶", "🦄", "🐲",
  "👨‍🎓", "👩‍🎓", "🧑‍💻", "🧙", "🥷", "🧑‍🚀",
];

export function getInitial(name?: string | null, email?: string | null): string {
  return (name?.[0] || email?.[0] || "U").toUpperCase();
}
