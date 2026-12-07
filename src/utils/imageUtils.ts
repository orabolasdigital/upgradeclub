import { BRAND_LOGOS } from '../data/assets';

/**
 * Sanitizes image URLs to prevent duplicated prefixes (e.g. pasted twice: https://...https://...)
 * and provides a guaranteed fallback if the URL is empty or invalid.
 */
export function sanitizeImageUrl(url?: string | null, fallback: string = BRAND_LOGOS.squareColor): string {
  if (!url || typeof url !== 'string') return fallback;
  let cleaned = url.trim();
  if (!cleaned) return fallback;

  // Check if duplicate http(s):// found in the string
  const httpMatches = cleaned.match(/https?:\/\//gi);
  if (httpMatches && httpMatches.length > 1) {
    const secondIndex = cleaned.toLowerCase().indexOf('http', 4);
    if (secondIndex !== -1) {
      cleaned = cleaned.substring(0, secondIndex);
    }
  }

  return cleaned || fallback;
}
