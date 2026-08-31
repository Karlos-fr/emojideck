const fallbackEmojiKeys = new Set([
  '1fae9',
  '1faea',
  '1faef',
  '1fac8',
  '1f9d1_200d_1fa70',
  '1f9d1_1f3fb_200d_1fa70',
  '1f9d1_1f3fc_200d_1fa70',
  '1f9d1_1f3fd_200d_1fa70',
  '1f9d1_1f3fe_200d_1fa70',
  '1f9d1_1f3ff_200d_1fa70',
  '1fac6',
  '1facd',
  '1fabe',
  '1fadc',
  '1f6d8',
  '1fa70',
  '1fa8a',
  '1fa89',
  '1fa8e',
  '1fa8f',
  '1fadf',
]);

export function getEmojiFallbackAsset(emoji: string): string | null {
  const key = Array.from(emoji)
    .map((character) => character.codePointAt(0))
    .filter((codePoint) => codePoint !== undefined && codePoint !== 0xfe0f)
    .map((codePoint) => codePoint!.toString(16))
    .join('_');

  return fallbackEmojiKeys.has(key) ? `./emoji-fallbacks/emoji_u${key}.svg` : null;
}
