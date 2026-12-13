export const toDateInputValue = (timestamp: number): string => {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const toOptionalTimestamp = (date: string, currentTimestamp: number): number | undefined => {
  if (date === toDateInputValue(currentTimestamp)) return undefined

  return new Date(`${date}T00:00:00`).getTime()
}
