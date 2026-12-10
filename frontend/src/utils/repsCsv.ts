import type { TimeEntry } from '@/types/time_entry'

/** Escape a CSV field; quote when needed. */
function csvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return ''
  }
  const s = String(value)
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

/**
 * Build a REPS CSV from the rows currently shown (filtered).
 * Cumulative Hours is computed at export time in chronological order — never read from storage.
 */
export function buildRepsCsv(
  entries: TimeEntry[],
  getPropertyName: (propertyId: number | null) => string,
): string {
  const sorted = [...entries].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date)
    if (byDate !== 0) return byDate
    return a.id - b.id
  })

  const header = [
    'Date',
    'Property',
    'Activity Category',
    'Description',
    'Time Spent (hrs)',
    'Cumulative Hours',
    'Mileage',
    'Notes',
  ].join(',')

  let cumulative = 0
  const lines = sorted.map((e) => {
    cumulative += e.hours
    return [
      csvField(e.date),
      csvField(getPropertyName(e.property_id)),
      csvField(e.category),
      csvField(e.description),
      csvField(e.hours),
      csvField(Number(cumulative.toFixed(4))),
      csvField(e.mileage ?? 0),
      csvField(e.notes ?? ''),
    ].join(',')
  })

  return [header, ...lines].join('\n') + '\n'
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}
