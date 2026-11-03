export function isRequired(value: string): boolean {
  return value.trim().length > 0;
}

export function isValidPhone(value: string): boolean {
  return value.replace(/\D/g, "").length >= 10;
}
