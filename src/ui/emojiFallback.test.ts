import { describe, expect, it } from 'vitest';
import { getEmojiFallbackAsset } from './emojiFallback';

describe('emoji fallbacks', () => {
  it('uses a local asset for recent emojis that Windows may not render', () => {
    expect(getEmojiFallbackAsset('\u{1fae9}')).toBe('./emoji-fallbacks/emoji_u1fae9.svg');
    expect(getEmojiFallbackAsset('\u{1f9d1}\u200d\u{1fa70}')).toBe(
      './emoji-fallbacks/emoji_u1f9d1_200d_1fa70.svg',
    );
  });

  it('keeps native rendering for widely supported emojis', () => {
    expect(getEmojiFallbackAsset('\u{1f602}')).toBeNull();
  });
});
