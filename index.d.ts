/** The kind of Instagram resource a URL points to. */
export type InstagramUrlType = 'profile' | 'post' | 'reel' | 'story' | 'highlight' | 'unknown';

export interface ParsedInstagramUrl {
  /** The original input value. */
  input: unknown;
  /** True when the URL is a recognized public Instagram profile, post, reel, story or highlight. */
  valid: boolean;
  type: InstagramUrlType;
  /** Lower-cased username for profiles, stories and user-prefixed post/reel URLs. */
  username: string | null;
  /** Shortcode for posts and reels (case-sensitive). */
  shortcode: string | null;
  /** Numeric story media id or highlight id. */
  id: string | null;
  /** Clean canonical URL, or null when not recognized. */
  canonicalUrl: string | null;
  /** Names of query parameters that were present and are dropped from the canonical URL. */
  removedParams: string[];
}

/**
 * Parse a public Instagram URL. Accepts full URLs, protocol-relative URLs and
 * bare "instagram.com/..." strings. Never performs network requests.
 */
export function parseInstagramUrl(url: string): ParsedInstagramUrl;

/** Return the canonical https://www.instagram.com/... URL, or null if not recognized. */
export function normalizeInstagramUrl(url: string): string | null;

/**
 * Validate an Instagram username: 1-30 characters, letters, numbers, periods and
 * underscores, no leading, trailing or consecutive periods. A leading "@" is ignored.
 */
export function isValidInstagramUsername(username: unknown): boolean;
