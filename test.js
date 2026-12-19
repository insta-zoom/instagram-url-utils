'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseInstagramUrl,
  normalizeInstagramUrl,
  isValidInstagramUsername,
} = require('./index.js');

// ---------- usernames ----------

test('isValidInstagramUsername accepts valid usernames', () => {
  for (const u of ['a', 'instagram', 'insta.zoom', 'insta_zoom', 'Insta.Zoom_1', '123', '_hidden', 'x'.repeat(30), '@insta.zoom', 'user.'+'name']) {
    assert.equal(isValidInstagramUsername(u), true, u);
  }
});

test('isValidInstagramUsername rejects invalid usernames', () => {
  for (const u of ['', '   ', '.abc', 'abc.', 'a..b', 'a...b', 'a b', 'na-me', 'name!', 'üser', 'x'.repeat(31), '@', '@@abc', 'a/b']) {
    assert.equal(isValidInstagramUsername(u), false, JSON.stringify(u));
  }
  for (const u of [null, undefined, 123, {}, []]) {
    assert.equal(isValidInstagramUsername(u), false);
  }
});

// ---------- profiles ----------

test('parses profile URLs in many forms', () => {
  const cases = [
    'https://www.instagram.com/insta.zoom/',
    'https://instagram.com/insta.zoom',
    'http://m.instagram.com/insta.zoom/',
    'instagram.com/insta.zoom',
    'www.instagram.com/insta.zoom/?hl=en',
    '//www.instagram.com/insta.zoom',
    'https://instagr.am/insta.zoom',
    '  https://www.instagram.com/insta.zoom/  ',
    'https://www.instagram.com/insta.zoom/reels/',
    'https://www.instagram.com/insta.zoom/tagged/',
    'https://WWW.INSTAGRAM.COM/insta.zoom/',
  ];
  for (const c of cases) {
    const r = parseInstagramUrl(c);
    assert.equal(r.valid, true, c);
    assert.equal(r.type, 'profile', c);
    assert.equal(r.username, 'insta.zoom', c);
    assert.equal(r.canonicalUrl, 'https://www.instagram.com/insta.zoom/', c);
  }
});

test('lower-cases usernames', () => {
  assert.equal(parseInstagramUrl('https://www.instagram.com/Insta.Zoom/').username, 'insta.zoom');
});

test('reserved routes are not treated as profiles', () => {
  for (const p of ['explore', 'accounts/login', 'direct/inbox', 'about', 'legal/terms', 'reels/audio/123']) {
    const r = parseInstagramUrl('https://www.instagram.com/' + p + '/');
    assert.equal(r.valid, false, p);
    assert.equal(r.type, 'unknown', p);
    assert.equal(r.canonicalUrl, null, p);
  }
});

// ---------- posts ----------

test('parses post URLs', () => {
  const r = parseInstagramUrl('https://www.instagram.com/p/CxYz_12-AbC/');
  assert.equal(r.type, 'post');
  assert.equal(r.shortcode, 'CxYz_12-AbC');
  assert.equal(r.username, null);
  assert.equal(r.canonicalUrl, 'https://www.instagram.com/p/CxYz_12-AbC/');
});

test('parses user-prefixed post URLs and keeps the username', () => {
  const r = parseInstagramUrl('https://www.instagram.com/insta.zoom/p/CxYz_12-AbC/');
  assert.equal(r.type, 'post');
  assert.equal(r.username, 'insta.zoom');
  assert.equal(r.shortcode, 'CxYz_12-AbC');
  assert.equal(r.canonicalUrl, 'https://www.instagram.com/p/CxYz_12-AbC/');
});

test('shortcodes are case-sensitive', () => {
  assert.equal(normalizeInstagramUrl('https://www.instagram.com/p/AbCdEfGhIjK/'), 'https://www.instagram.com/p/AbCdEfGhIjK/');
});

test('legacy /tv/ URLs are treated as posts', () => {
  assert.equal(normalizeInstagramUrl('https://www.instagram.com/tv/CxYz_12-AbC/'), 'https://www.instagram.com/p/CxYz_12-AbC/');
});

test('rejects malformed shortcodes', () => {
  for (const u of ['https://www.instagram.com/p/', 'https://www.instagram.com/p/ab/', 'https://www.instagram.com/p/abc$def/', 'https://www.instagram.com/p/CxYz_12-AbC/extra/']) {
    assert.equal(parseInstagramUrl(u).valid, false, u);
  }
});

// ---------- reels ----------

test('parses reel URLs (/reel/ and /reels/)', () => {
  for (const u of ['https://www.instagram.com/reel/C1a2B3c4D5e/', 'https://www.instagram.com/reels/C1a2B3c4D5e/', 'https://www.instagram.com/insta.zoom/reel/C1a2B3c4D5e/']) {
    const r = parseInstagramUrl(u);
    assert.equal(r.type, 'reel', u);
    assert.equal(r.shortcode, 'C1a2B3c4D5e', u);
    assert.equal(r.canonicalUrl, 'https://www.instagram.com/reel/C1a2B3c4D5e/', u);
  }
});

// ---------- stories ----------

test('parses story URLs', () => {
  const r = parseInstagramUrl('https://www.instagram.com/stories/insta.zoom/3123456789012345678/');
  assert.equal(r.type, 'story');
  assert.equal(r.username, 'insta.zoom');
  assert.equal(r.id, '3123456789012345678');
  assert.equal(r.canonicalUrl, 'https://www.instagram.com/stories/insta.zoom/3123456789012345678/');

  const tray = parseInstagramUrl('https://www.instagram.com/stories/Insta.Zoom/');
  assert.equal(tray.type, 'story');
  assert.equal(tray.username, 'insta.zoom');
  assert.equal(tray.id, null);
  assert.equal(tray.canonicalUrl, 'https://www.instagram.com/stories/insta.zoom/');
});

test('rejects stories with invalid usernames or ids', () => {
  assert.equal(parseInstagramUrl('https://www.instagram.com/stories/').valid, false);
  assert.equal(parseInstagramUrl('https://www.instagram.com/stories/.bad./1/').valid, false);
  assert.equal(parseInstagramUrl('https://www.instagram.com/stories/insta.zoom/abc/').valid, false);
  assert.equal(parseInstagramUrl('https://www.instagram.com/stories/insta.zoom/1/2/').valid, false);
});

// ---------- highlights ----------

test('parses highlight URLs', () => {
  const r = parseInstagramUrl('https://www.instagram.com/stories/highlights/17895695668004550/?hl=en');
  assert.equal(r.type, 'highlight');
  assert.equal(r.id, '17895695668004550');
  assert.equal(r.username, null);
  assert.equal(r.canonicalUrl, 'https://www.instagram.com/stories/highlights/17895695668004550/');
});

test('rejects highlights without a numeric id', () => {
  assert.equal(parseInstagramUrl('https://www.instagram.com/stories/highlights/').valid, false);
  assert.equal(parseInstagramUrl('https://www.instagram.com/stories/highlights/abc/').valid, false);
});

// ---------- share links ----------

test('parses typed share links', () => {
  assert.equal(normalizeInstagramUrl('https://www.instagram.com/share/reel/C1a2B3c4D5e/'), 'https://www.instagram.com/reel/C1a2B3c4D5e/');
  assert.equal(normalizeInstagramUrl('https://www.instagram.com/share/p/CxYz_12-AbC/'), 'https://www.instagram.com/p/CxYz_12-AbC/');
});

test('opaque share links are unknown (cannot be resolved offline)', () => {
  const r = parseInstagramUrl('https://www.instagram.com/share/BACdEfGh123/');
  assert.equal(r.valid, false);
  assert.equal(r.type, 'unknown');
});

// ---------- tracking params ----------

test('strips tracking parameters and reports them', () => {
  const r = parseInstagramUrl('https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=MXBhYmNkZWY%3D&utm_source=ig_web_copy_link&utm_medium=share&fbclid=abc#fragment');
  assert.equal(r.canonicalUrl, 'https://www.instagram.com/reel/C1a2B3c4D5e/');
  assert.deepEqual(r.removedParams.sort(), ['fbclid', 'igsh', 'utm_medium', 'utm_source']);
});

test('drops img_index and igshid as well', () => {
  const r = parseInstagramUrl('https://www.instagram.com/p/CxYz_12-AbC/?img_index=3&igshid=abc');
  assert.equal(r.canonicalUrl, 'https://www.instagram.com/p/CxYz_12-AbC/');
  assert.deepEqual(r.removedParams.sort(), ['igshid', 'img_index']);
});

// ---------- non-Instagram / invalid input ----------

test('rejects non-Instagram and malformed input', () => {
  const bad = [
    'https://example.com/p/CxYz_12-AbC/',
    'https://instagram.com.evil.example/p/CxYz_12-AbC/',
    'https://notinstagram.com/insta.zoom/',
    'https://evil.example/?u=https://www.instagram.com/p/CxYz_12-AbC/',
    'https://user:pass@www.instagram.com/insta.zoom/',
    'ftp://www.instagram.com/insta.zoom/',
    'javascript:alert(1)',
    'https://www.instagram.com/',
    'https://www.instagram.com',
    'insta.zoom',
    'hello world',
    'https://www.instagram.com/insta zoom/',
    '',
    '   ',
  ];
  for (const b of bad) {
    const r = parseInstagramUrl(b);
    assert.equal(r.valid, false, b);
    assert.equal(r.type, 'unknown', b);
    assert.equal(normalizeInstagramUrl(b), null, b);
  }
  for (const b of [null, undefined, 42, {}, []]) {
    assert.equal(parseInstagramUrl(b).valid, false);
    assert.equal(normalizeInstagramUrl(b), null);
  }
});

test('result always has the documented shape', () => {
  const r = parseInstagramUrl('https://example.com/');
  assert.deepEqual(Object.keys(r).sort(), ['canonicalUrl', 'id', 'input', 'removedParams', 'shortcode', 'type', 'username', 'valid']);
});

test('normalizeInstagramUrl returns canonical URLs', () => {
  assert.equal(normalizeInstagramUrl('instagram.com/insta.zoom?igsh=x'), 'https://www.instagram.com/insta.zoom/');
  assert.equal(normalizeInstagramUrl('https://m.instagram.com/stories/highlights/123/'), 'https://www.instagram.com/stories/highlights/123/');
});

test("'@' prefixes are only accepted for usernames, not in URL paths", () => {
  assert.equal(parseInstagramUrl('instagram.com/@user').valid, false);
  assert.equal(parseInstagramUrl('https://www.instagram.com/stories/@user/1/').valid, false);
});

test("profile tabs such as /<user>/reels/ resolve to the profile", () => {
  assert.equal(normalizeInstagramUrl('https://www.instagram.com/insta.zoom/reels/'), 'https://www.instagram.com/insta.zoom/');
});
