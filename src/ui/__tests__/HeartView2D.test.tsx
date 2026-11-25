import { render, screen } from '@testing-library/react-native';
import { buatJadwal } from '../../sim/beatSchedule';
import { iramaDariId } from '../../sim/rhythms';
import type { BeatSchedule } from '../../sim/beatSchedule';
import { NODE_AV } from '../../sim/heartGeometry';
import { HeartView2D } from '../sim/HeartView2D';
import { usePengaturanGerak } from '../../store/pengaturan';

function jadwal(id: string): BeatSchedule {
  return buatJadwal(iramaDariId(id), 10000, 1);
}

describe('HeartView2D (T-404)', () => {
  it('jadwal normal → 4 elips bagian + jalur konduksi + penanda impuls', async () => {
    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    for (const id of ['ventricle_l', 'ventricle_r', 'atrium_r', 'atrium_l']) {
      expect(await screen.findByTestId(`jantung-2d-${id}`)).toBeTruthy();
    }
    for (const id of ['internodal', 'bachmann', 'bundle_his', 'bb_r', 'bb_l']) {
      expect(await screen.findByTestId(`jalur-${id}`)).toBeTruthy();
    }
    expect((await screen.findAllByTestId('jalur-purkinje_r')).length).toBe(5);
    expect((await screen.findAllByTestId('jalur-purkinje_l')).length).toBe(5);
    expect(await screen.findByTestId('impuls-2d')).toBeTruthy();
  });

  it('tampilkanLabel=false → tanpa label; true → label SA/AV/His ada', async () => {
    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={() => 0.4}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(screen.queryByTestId('label-sa')).toBeNull();
    expect(screen.queryByTestId('label-av')).toBeNull();
    expect(screen.queryByTestId('label-his')).toBeNull();

    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={() => 0.4}
        mode="normal"
        tampilkanLabel
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('label-sa')).toBeTruthy();
    expect(await screen.findByTestId('label-av')).toBeTruthy();
    expect(await screen.findByTestId('label-his')).toBeTruthy();
  });

  it('mode wpw → jalur Kent terlihat; mode normal → Kent tidak ada', async () => {
    await render(
      <HeartView2D
        schedule={jadwal('wpw')}
        getTime={() => 0.4}
        mode="wpw"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('jalur-accessory_kent')).toBeTruthy();

    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={() => 0.4}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(screen.queryByTestId('jalur-accessory_kent')).toBeNull();
  });

  it('mode blok: pada tMs detak terblokir penanda impuls di node_av', async () => {
    const s = jadwal('blok_av');
    const blokir = s.events.find((e) => e.kind === 'BLOCKED');
    expect(blokir).toBeDefined();
    await render(
      <HeartView2D
        schedule={s}
        getTime={() => (blokir?.tMs ?? 0) / 1000}
        mode="blok"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    const impuls = await screen.findByTestId('impuls-2d');
    // Proyeksi (x, −y) skala 100: NODE_AV (−0,22; 0,18) → (−22; −18).
    expect(impuls.props.cx).toBeCloseTo(NODE_AV[0] * 100);
    expect(impuls.props.cy).toBeCloseTo(-NODE_AV[1] * 100);
  });

  it('ventrikel menyala saat VENT_START..VENT_END', async () => {
    const s = jadwal('normal');
    const vent = s.events.find((e) => e.kind === 'VENT_START');
    expect(vent).toBeDefined();
    await render(
      <HeartView2D
        schedule={s}
        getTime={() => ((vent?.tMs ?? 0) + 10) / 1000}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    const bilik = await screen.findByTestId('jantung-2d-ventricle_l');
    // react-native-svg mengolah fill menjadi objek warna { type, payload }
    // dengan payload ARGB: #FFD7B0 (heartActive) = 0xFFFFD7B0.
    expect(bilik.props.fill.payload).toBe(0xffffd7b0);
  });
});

describe('Mode khusus 2D (T-407)', () => {
  it('wpw: jalur Kent terlihat; normal: Kent tidak ada', async () => {
    await render(
      <HeartView2D
        schedule={jadwal('wpw')}
        getTime={() => 0.1}
        mode="wpw"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('jalur-accessory_kent')).toBeTruthy();

    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(screen.queryByTestId('jalur-accessory_kent')).toBeNull();
  });

  it('blok: penanda berhenti di AV ada di jendela terblokir, tidak ada di luar', async () => {
    const s = jadwal('blok_av');
    const blok = s.events.find((e) => e.kind === 'BLOCKED');
    const atriaBerikut = s.events.find(
      (e) => e.kind === 'ATRIA_START' && e.tMs > (blok?.tMs ?? 0),
    );
    expect(blok).toBeDefined();
    expect(atriaBerikut).toBeDefined();
    await render(
      <HeartView2D
        schedule={s}
        getTime={() => ((blok?.tMs ?? 0) + 10) / 1000}
        mode="blok"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(await screen.findByTestId('impuls-terblokir')).toBeTruthy();

    await render(
      <HeartView2D
        schedule={s}
        getTime={() => ((atriaBerikut?.tMs ?? 0) + 10) / 1000}
        mode="blok"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    expect(screen.queryByTestId('impuls-terblokir')).toBeNull();
  });
});

describe('reduceMotion statis (T-408)', () => {
  beforeEach(() => {
    usePengaturanGerak.setState({ manual: true });
  });

  afterEach(() => {
    usePengaturanGerak.setState({ manual: null });
  });

  it('impuls tidak bergerak walau jam berjalan (tick mati)', async () => {
    const getTime = jest
      .fn()
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0.5)
      .mockReturnValue(0.9);
    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={getTime}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    const impuls = await screen.findByTestId('impuls-2d');
    // t=0,1 dtk: di jendela AV (AV_ENTER 60 → AV_EXIT 140) ⇒ impuls di nodus AV.
    expect(impuls.props.cx).toBe(-22);
    expect(impuls.props.cy).toBe(-18);
    const cxAwal = impuls.props.cx;
    const cyAwal = impuls.props.cy;
    // Timer asli (bukan fake — lihat catatan di Simulasi.test.tsx): tick
    // 50 ms akan memanggil getTime ~10× dalam 500 ms bila ia jalan.
    await new Promise((r) => setTimeout(r, 500));
    expect(screen.getByTestId('impuls-2d').props.cx).toBe(cxAwal);
    expect(screen.getByTestId('impuls-2d').props.cy).toBe(cyAwal);
    expect(getTime).toHaveBeenCalledTimes(1);
  });
});

describe('Sorotan bagian terpilih (T-411)', () => {
  it('bagianDipilih → elips terpilih bergaris emas; yang lain tanpa garis', async () => {
    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
        bagianDipilih="ventricle_l"
      />,
    );
    const terpilih = await screen.findByTestId('jantung-2d-ventricle_l');
    // react-native-svg mengolah stroke menjadi objek warna { type, payload }
    // dengan payload ARGB: #FFE08A (impulse) = 0xFFFFE08A.
    expect(terpilih.props.stroke.payload).toBe(0xffffe08a);
    expect(terpilih.props.strokeWidth).toBe(3);
    const lain = await screen.findByTestId('jantung-2d-ventricle_r');
    expect(lain.props.stroke).toBeUndefined();
  });

  it('tanpa bagianDipilih → tidak ada elips bergaris', async () => {
    await render(
      <HeartView2D
        schedule={jadwal('normal')}
        getTime={() => 0.1}
        mode="normal"
        tampilkanLabel={false}
        tembusPandang
      />,
    );
    for (const id of ['ventricle_l', 'ventricle_r', 'atrium_r', 'atrium_l']) {
      expect((await screen.findByTestId(`jantung-2d-${id}`)).props.stroke).toBeUndefined();
    }
  });
});
