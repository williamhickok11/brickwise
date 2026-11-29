/**
 * Layer 1 — normalize raw spoken / free-form transcript text.
 * Strips filler words and applies common speech-to-text mishear fixes.
 */

const FILLER_PATTERNS: RegExp[] = [
  /\b(?:um+|uh+|er+|ah+|hmm+|mm+)\b/gi,
  /\b(?:like)\b(?=\s+(?:um|uh|you know))/gi,
  /\byou know\b/gi,
  /\bkind of\b/gi,
  /\bsort of\b/gi,
  /\bbasically\b/gi,
  /\bliterally\b/gi,
  /\bi mean\b/gi,
  /\bright\b(?=\s*[,.])/gi,
]

/** Common ASR / voice mishears → intended Brickwise / REPS phrases */
const MISHEAR_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bsanden\b/gi, 'saindon'],
  [/\bsainden\b/gi, 'saindon'],
  [/\bsandon\b/gi, 'saindon'],
  [/\bwood bridge\b/gi, 'woodbridge'],
  [/\bmeadow lake\b/gi, 'meadowlake'],
  [/\bmoss dale\b/gi, 'mossdale'],
  [/\bold harden(?:ing)?\b/gi, 'old harding'],
  [/\bharding pike\b/gi, 'old harding pike'],
  [/\bpark ave\b/gi, 'park avenue'],
  [/\btaylor henry\b/gi, 'taylor henry'],
  [/\btailor henry\b/gi, 'taylor henry'],
  [/\breps\b/gi, 'reps'],
  [/\bpay or quit\b/gi, 'pay-or-quit'],
  [/\bapple pay\b/gi, 'apple pay'],
  [/\bcash app\b/gi, 'cash app'],
  [/\bfull drive\b/gi, 'full drive'],
  [/\broun?d ?trip\b/gi, 'round trip'],
]

export function normalizeTranscript(raw: string): string {
  let text = (raw ?? '').normalize('NFKC').trim()
  if (!text) return ''

  for (const [pattern, replacement] of MISHEAR_REPLACEMENTS) {
    text = text.replace(pattern, replacement)
  }

  for (const filler of FILLER_PATTERNS) {
    text = text.replace(filler, ' ')
  }

  // Collapse punctuation noise from voice engines
  text = text.replace(/\s+([,.!?])/g, '$1')
  text = text.replace(/([,.!?]){2,}/g, '$1')
  text = text.replace(/^[,.\s]+/, '')
  text = text.replace(/\s+/g, ' ').trim()

  return text
}
