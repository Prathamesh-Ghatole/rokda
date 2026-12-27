export function calculateAge(
  birthday: { year: number; month: number; day: number } | Date,
  now: Date = new Date()
): number {
  const b =
    birthday instanceof Date
      ? { year: birthday.getFullYear(), month: birthday.getMonth() + 1, day: birthday.getDate() }
      : birthday;
  let age = now.getFullYear() - b.year;
  const monthDiff = now.getMonth() + 1 - b.month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < b.day)) age--;
  return age;
}

export function ageToGroup(age: number): "teen" | "20s" | "30s" | "40s" | "50s+" {
  if (age < 20) return "teen";
  if (age < 30) return "20s";
  if (age < 40) return "30s";
  if (age < 50) return "40s";
  return "50s+";
}
