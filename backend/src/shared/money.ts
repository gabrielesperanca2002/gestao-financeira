export function moneyFromDb(value: string | null): number {
  if (value == null) return 0
  return Number(value)
}

export function moneyToDb(value: number): string {
  return value.toFixed(2)
}