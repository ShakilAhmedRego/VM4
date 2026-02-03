const blocked = [
  'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com',
  'aol.com', 'icloud.com', 'protonmail.com'
]

export function isWorkEmail(email: string): boolean {
  const parts = email.toLowerCase().split('@')
  if (parts.length !== 2) return false
  return !blocked.includes(parts[1])
}
