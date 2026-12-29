/**
 * Normalize and validate a spoken name (VI-09, SEC-04).
 * Name is the only required registration field; no extra PII is collected.
 */
const NAME_PREFIX_PATTERN =
  /^(my name is|i am|i'm|this is|name is|it is|it's|call me)\s+/i;

export function normalizeSpokenName(transcript: string): string {
  const cleaned = transcript
    .trim()
    .replace(/[.?!,;:"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ');

  const withoutPrefix = cleaned.replace(NAME_PREFIX_PATTERN, '').trim();
  const candidate = withoutPrefix.length > 0 ? withoutPrefix : cleaned;
  if (candidate.length === 0) return '';

  return candidate
    .split(' ')
    .filter((part) => part.length > 0)
    .map((part) => {
      // Preserve already-capitalized initials/acronyms (e.g. "A. R." typed as AR).
      if (/^[A-Z0-9'-]+$/.test(part) && /[A-Z]/.test(part) && part.length <= 4) return part;
      const lower = part.toLocaleLowerCase();
      return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function isPlausibleName(name: string): boolean {
  const normalized = normalizeSpokenName(name);
  if (normalized.length < 2 || normalized.length > 60) return false;
  if (!/[\p{L}]/u.test(normalized)) return false;
  if (/\d/.test(normalized)) return false;
  return true;
}

export function validateSpokenName(transcript: string): {
  name: string | null;
  reason: 'empty' | 'unclear' | null;
} {
  const normalized = normalizeSpokenName(transcript);
  if (normalized.length === 0) return { name: null, reason: 'empty' };
  if (!isPlausibleName(normalized)) return { name: null, reason: 'unclear' };
  return { name: normalized, reason: null };
}
