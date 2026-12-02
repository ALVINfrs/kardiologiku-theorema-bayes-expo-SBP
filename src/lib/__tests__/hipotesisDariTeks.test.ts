// B10: teks opsi/kunci soal → id hipotesis (bank soal memakai bentuk
// singkat — 'Fibrilasi atrium', 'SVT', 'WPW' — bukan nama KB persis).
import { describe, expect, it } from 'vitest';
import { hipotesisDariTeks } from '../hipotesisDariTeks';

describe('hipotesisDariTeks (B10)', () => {
  it('nama KB persis ⇒ id', () => {
    expect(hipotesisDariTeks('Fibrilasi Atrium')).toBe('fibrilasi_atrium');
    expect(hipotesisDariTeks('Irama Sinus Normal')).toBe('normal');
    expect(hipotesisDariTeks('Blok Atrioventrikular (Blok AV)')).toBe('blok_av');
    expect(hipotesisDariTeks('Takikardia Supraventrikular (SVT)')).toBe('svt');
  });

  it('bentuk singkat bank soal ⇒ id', () => {
    expect(hipotesisDariTeks('Fibrilasi atrium')).toBe('fibrilasi_atrium');
    expect(hipotesisDariTeks('Atrial flutter')).toBe('atrial_flutter');
    expect(hipotesisDariTeks('SVT')).toBe('svt');
    expect(hipotesisDariTeks('PVC')).toBe('pvc');
    expect(hipotesisDariTeks('Takikardia ventrikel')).toBe('vt');
    expect(hipotesisDariTeks('WPW')).toBe('wpw');
    expect(hipotesisDariTeks('Long QT')).toBe('long_qt');
    expect(hipotesisDariTeks('Brugada')).toBe('brugada');
    expect(hipotesisDariTeks('Blok AV')).toBe('blok_av');
    expect(hipotesisDariTeks('Sinus takikardia')).toBe('sinus_takikardia');
    expect(hipotesisDariTeks('Sinus bradikardia')).toBe('sinus_bradikardia');
  });

  it('bukan irama ⇒ null', () => {
    expect(hipotesisDariTeks('Depolarisasi atrium')).toBeNull();
    expect(hipotesisDariTeks('Benar')).toBeNull();
    expect(hipotesisDariTeks('42')).toBeNull();
    expect(hipotesisDariTeks('')).toBeNull();
  });
});
