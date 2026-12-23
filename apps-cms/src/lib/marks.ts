export type Mark = 'here' | 'away'
/** Marks by student and then by day. A day set to null goes back to not marked. */
export type Marks = Record<string, Record<string, Mark | null>>

/** How many days someone came, out of the days that count so far. */
export const attended = (days: string[], marks: Marks, student: string, ended: boolean) => {
  // While a class runs, only days somebody has marked count. Once it ends, every day does.
  const counted = ended
    ? days
    : days.filter((day) => Object.values(marks).some((person) => person[day]))
  const came = counted.filter((day) => marks[student]?.[day] === 'here').length
  return { came, of: counted.length }
}
/** CLS-6: ticked for you only when they came on every training day. */
export const cameEveryDay = (days: string[], marks: Marks, student: string) =>
  days.length > 0 && days.every((day) => marks[student]?.[day] === 'here')
