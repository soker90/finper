export const toDateInputValue = (timestamp: number): string => {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const toOptionalTimestamp = (date: string, currentTimestamp: number): number | undefined =>
  date === toDateInputValue(currentTimestamp) ? undefined : new Date(date).getTime()
