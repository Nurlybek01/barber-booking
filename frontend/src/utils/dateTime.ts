export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("ru-RU").format(new Date(`${value}T00:00:00`));
}

export function formatTime(value: string): string {
  return value.slice(0, 5);
}
