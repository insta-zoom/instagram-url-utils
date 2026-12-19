'use strict';

/**
 * instagram-url-utils
 * Pure, zero-dependency parser and normalizer for public Instagram URLs.
 * Makes no network requests.
 */

const INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
  'instagr.am',
  'www.instagr.am',
]);

// First path segments that are Instagram app routes, not profile usernames.
const RESERVED_PATHS = new Set([
  'p', 'reel', 'reels', 'stories', 'tv', 'explore', 'accounts', 'direct', 'about',
  'developer', 'legal', 'privacy', 'terms', 'challenge', 'emails', 'session',
  'web', 'graphql', 'api', 'oauth', 'your_activity', 'nametag', 'qr', 'share',
  'invites', 'topics', 'locations', 'directory', 'lite', 'download', 'help',
  'press', 'blog', 'jobs', 'static', 'igtv', 'language', 'settings',
]);

// Profile sub-pages that still identify the profile.
const PROFILE_TABS = new Set(['reels', 'tagged', 'saved', 'channel', 'guides', 'feed', 'following', 'followers']);

const SHORTCODE_RE = /^[A-Za-z0-9_-]{5,64}$/;
const NUMERIC_ID_RE = /^\d{1,25}$/;
const USERNAME_RE = /^[A-Za-z0-9._]{1,30}$/;

/**
 * Validate an Instagram username against Instagram's public rules:
 * 1-30 characters, letters, numbers, periods and underscores only,
 * and no leading, trailing or consecutive periods.
 * A single leading "@" is ignored.
 * @param {unknown} username
 * @returns {boolean}
 */
function isValidInstagramUsername(username) {
  if (typeof username !== 'string') return false;
  let name = username.trim();
  if (name.startsWith('@')) name = name.slice(1);
  if (!USERNAME_RE.test(name)) return false;
  if (name.startsWith('.') || name.endsWith('.')) return false;
  if (name.includes('..')) return false;
  return true;
}

function isProfileUsername(segment) {
  return !segment.startsWith('@') && isValidInstagramUsername(segment) && !RESERVED_PATHS.has(segment.toLowerCase());
}

function emptyResult(input) {
  return {
    input,
    valid: false,
    type: 'unknown',
    username: null,
    shortcode: null,
    id: null,
    canonicalUrl: null,
    removedParams: [],
  };
}

function toUrl(input) {
  if (typeof input !== 'string') return null;
  let s = input.trim();
  if (!s || /\s/.test(s)) return null;
  if (s.startsWith('//')) s = 'https:' + s;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  let url;
  try {
    url = new URL(s);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  if (!INSTAGRAM_HOSTS.has(url.hostname.toLowerCase())) return null;
  return url;
}

function safeDecode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function canonical(path) {
  return 'https://www.instagram.com' + path;
}

/**
 * Parse a public Instagram URL.
 * @param {string} url
 * @returns {{input: unknown, valid: boolean, type: 'profile'|'post'|'reel'|'story'|'highlight'|'unknown',
 *   username: string|null, shortcode: string|null, id: string|null, canonicalUrl: string|null, removedParams: string[]}}
 */
function parseInstagramUrl(url) {
  const result = emptyResult(url);
  const parsed = toUrl(url);
  if (!parsed) return result;

  result.removedParams = [...new Set([...parsed.searchParams.keys()])];

  const segments = parsed.pathname
    .split('/')
    .filter(Boolean)
    .map(safeDecode);
  if (segments.length === 0) return result;

  const first = segments[0].toLowerCase();
  const done = (type, fields, path) => {
    Object.assign(result, fields, { type, valid: true, canonicalUrl: canonical(path) });
    return result;
  };

  // /p/<code>, /tv/<code>, /reel/<code>, /reels/<code>
  if (['p', 'tv', 'reel', 'reels'].includes(first) && segments.length === 2) {
    const code = segments[1];
    if (!SHORTCODE_RE.test(code)) return result;
    const type = first === 'p' || first === 'tv' ? 'post' : 'reel';
    return done(type, { shortcode: code }, `/${type === 'post' ? 'p' : 'reel'}/${code}/`);
  }

  // /share/<code>, /share/p/<code>, /share/reel/<code>, /share/reels/<code>
  if (first === 'share') {
    if (segments.length === 3 && ['p', 'reel', 'reels', 'tv'].includes(segments[1].toLowerCase())) {
      const code = segments[2];
      if (!SHORTCODE_RE.test(code)) return result;
      const type = ['p', 'tv'].includes(segments[1].toLowerCase()) ? 'post' : 'reel';
      return done(type, { shortcode: code }, `/${type === 'post' ? 'p' : 'reel'}/${code}/`);
    }
    // Opaque share links (/share/<token>) cannot be resolved without a network request.
    return result;
  }

  // Stories and highlights
  if (first === 'stories') {
    if (segments.length >= 2 && segments[1].toLowerCase() === 'highlights') {
      const id = segments[2];
      if (segments.length !== 3 || !NUMERIC_ID_RE.test(id)) return result;
      return done('highlight', { id }, `/stories/highlights/${id}/`);
    }
    if (segments.length === 2 || segments.length === 3) {
      const user = segments[1];
      if (user.toLowerCase() === 'highlights' || !isProfileUsername(user)) return result;
      const username = user.toLowerCase();
      if (segments.length === 3) {
        const id = segments[2];
        if (!NUMERIC_ID_RE.test(id)) return result;
        return done('story', { username, id }, `/stories/${username}/${id}/`);
      }
      return done('story', { username }, `/stories/${username}/`);
    }
    return result;
  }

  // /<user>/p/<code>, /<user>/reel/<code>, /<user>/reels/<code>, /<user>/tv/<code>
  if (segments.length === 3 && ['p', 'reel', 'reels', 'tv'].includes(segments[1].toLowerCase())) {
    const user = segments[0];
    const code = segments[2];
    if (!isProfileUsername(user) || !SHORTCODE_RE.test(code)) return result;
    const kind = segments[1].toLowerCase();
    const type = kind === 'p' || kind === 'tv' ? 'post' : 'reel';
    return done(type, { username: user.toLowerCase(), shortcode: code }, `/${type === 'post' ? 'p' : 'reel'}/${code}/`);
  }

  // Profile: /<user> or /<user>/<tab>
  if (segments.length === 1 || (segments.length === 2 && PROFILE_TABS.has(segments[1].toLowerCase()))) {
    const user = segments[0];
    if (!isProfileUsername(user)) return result;
    const username = user.toLowerCase();
    return done('profile', { username }, `/${username}/`);
  }

  return result;
}

/**
 * Return the clean canonical https://www.instagram.com/... URL without tracking
 * parameters, or null if the input is not a recognized public Instagram URL.
 * @param {string} url
 * @returns {string|null}
 */
function normalizeInstagramUrl(url) {
  return parseInstagramUrl(url).canonicalUrl;
}

module.exports = {
  parseInstagramUrl,
  normalizeInstagramUrl,
  isValidInstagramUsername,
};
