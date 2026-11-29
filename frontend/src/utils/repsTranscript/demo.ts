/**
 * Quick demo of transcript → time-entry pipeline.
 * Run: npx --yes tsx src/utils/repsTranscript/demo.ts  (from frontend/)
 */
import { transcriptToTimeEntry } from './index'

const samples = [
  'Um, yesterday I spent about 1.5 hours at Saindon talking to Taylor Henry about rent, uh, he said he can Venmo.',
  'Today 2 hours maintenance at Woodbridge, fixed the faucet, drove 22 miles full drive.',
  'May 20th spent 4 hours at 3500 Saindon Street collecting rent from Taylor, card and tips.',
  // Regression: mileage alone must NOT set full_drive
  'Spent 1 hour at Park Avenue, drove 1 mile.',
  // No activity keyword → default Property Management
  'Today half an hour at Mossdale checking on things.',
]

for (const raw of samples) {
  const result = transcriptToTimeEntry(raw)
  console.log('\n--- RAW ---')
  console.log(raw)
  console.log('normalized:', result.normalizedText)
  console.log('entities:', {
    propertyId: result.entities.propertyId,
    propertyName: result.entities.propertyName,
    resident: result.entities.residentName,
    category: result.entities.category,
    hours: result.entities.hours,
    date: result.entities.date,
    matched: result.entities.matched,
  })
  console.log('payload:', result.payload)
  console.log('confidence:', result.confidence, 'defaults:', result.defaultsApplied)
}
