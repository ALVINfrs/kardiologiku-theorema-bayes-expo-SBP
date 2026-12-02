// B7 YouTube (DEC-79): ekstrak id video + URL thumbnail dari tautan
// YouTube. Murni (tanpa RN), vitest.
import { describe, expect, it } from 'vitest';
import { idVideoYoutube, miniaturYoutube } from '../youtube';

describe('idVideoYoutube', () => {
  it('URL watch ⇒ id 11 karakter', () => {
    expect(idVideoYoutube('https://www.youtube.com/watch?v=RYZ4daFwMa8')).toBe(
      'RYZ4daFwMa8',
    );
    expect(
      idVideoYoutube('https://www.youtube.com/watch?v=j8Y8ONy9Fpw&t=10s'),
    ).toBe('j8Y8ONy9Fpw');
  });

  it('youtu.be + embed ⇒ id', () => {
    expect(idVideoYoutube('https://youtu.be/i58_MiLjAIg')).toBe('i58_MiLjAIg');
    expect(idVideoYoutube('https://www.youtube.com/embed/cR7AyXPmJII')).toBe(
      'cR7AyXPmJII',
    );
  });

  it('bukan URL video YouTube ⇒ null', () => {
    expect(idVideoYoutube('https://www.youtube.com/watch?v=contoh')).toBeNull();
    expect(idVideoYoutube('https://example.com/x')).toBeNull();
    expect(idVideoYoutube('')).toBeNull();
  });
});

describe('miniaturYoutube', () => {
  it('id dikenal ⇒ URL hqdefault', () => {
    expect(
      miniaturYoutube('https://www.youtube.com/watch?v=RYZ4daFwMa8'),
    ).toBe('https://i.ytimg.com/vi/RYZ4daFwMa8/hqdefault.jpg');
  });

  it('id tak dikenal ⇒ null', () => {
    expect(miniaturYoutube('https://example.com/x')).toBeNull();
  });
});
