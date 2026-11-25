// Field form auth bersama (T-203): dipakai Login + Daftar (dan pola yang
// sama dengan SetupAdmin T-201). Label + TextInput + cincin fokus trace +
// galat inline + tombol tampil/sembunyi sandi + meter kekuatan 3 segmen
// (DESIGN §18.2).
import { useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import {
  AUTH_SANDI_KEKUATAN,
  AUTH_SANDI_KUAT,
  AUTH_SANDI_LEMAH,
  AUTH_SANDI_SEDANG,
  AUTH_SEMBUNYI_SANDI,
  AUTH_TAMPIL_SANDI,
} from '../../content/strings';
import { useTema } from '../useTema';

/** Skor kekuatan sandi (murni, tanpa klaim keamanan): panjang + variasi. */
export function kekuatanSandi(sandi: string): { segmen: 0 | 1 | 2 | 3; label: string } {
  if (sandi.length === 0) return { segmen: 0, label: '' };
  let skor = 0;
  if (sandi.length >= 8) skor += 1;
  if (sandi.length >= 12) skor += 1;
  if (/[a-z]/.test(sandi) && /[A-Z]/.test(sandi)) skor += 1;
  if (/\d/.test(sandi)) skor += 1;
  if (/[^a-zA-Z0-9]/.test(sandi)) skor += 1;
  if (skor <= 1) return { segmen: 1, label: AUTH_SANDI_LEMAH };
  if (skor <= 3) return { segmen: 2, label: AUTH_SANDI_SEDANG };
  return { segmen: 3, label: AUTH_SANDI_KUAT };
}

/** Meter 3 segmen + label ("kekuatan: [##-] Kuat"); sembunyi bila kosong. */
export function MeterKekuatan({ sandi }: { sandi: string }) {
  const warna = useTema();
  const { segmen, label } = kekuatanSandi(sandi);
  if (segmen === 0) return null;
  return (
    <View testID="meter-kekuatan" className="mt-2 flex-row items-center gap-2">
      <Text className="font-sans text-[13px] text-ink-muted">{AUTH_SANDI_KEKUATAN}</Text>
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          testID={`meter-segmen-${i}`}
          style={{
            width: 28,
            height: 6,
            borderRadius: 3,
            backgroundColor: i <= segmen ? warna.trace : warna.line,
          }}
        />
      ))}
      <Text className="font-sans text-[13px] text-ink-muted">{label}</Text>
    </View>
  );
}

interface FieldTeksProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  galat?: string;
  accessibilityLabel: string;
  onFocus?: () => void;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  returnKeyType?: TextInputProps['returnKeyType'];
  secureTextEntry?: boolean;
  /** Elemen di ujung kanan input (mis. tombol mata) — input jadi relatif. */
  akhir?: React.ReactNode;
}

export function FieldTeks({
  label,
  value,
  onChangeText,
  galat,
  accessibilityLabel,
  onFocus,
  keyboardType,
  autoCapitalize,
  returnKeyType,
  secureTextEntry,
  akhir,
}: FieldTeksProps) {
  const warna = useTema();
  const [fokus, setFokus] = useState(false);
  return (
    <View>
      <Text className="mb-2 font-sans text-[15px] text-ink">{label}</Text>
      <View className="relative">
        <TextInput
          accessibilityLabel={accessibilityLabel}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => {
            setFokus(true);
            onFocus?.();
          }}
          onBlur={() => setFokus(false)}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          returnKeyType={returnKeyType}
          secureTextEntry={secureTextEntry}
          className={`min-h-[48px] rounded-[8px] border-[1.5px] bg-surface px-4 font-sans text-[15px] text-ink${akhir ? ' pr-12' : ''}`}
          style={{
            borderColor: galat ? warna.danger : fokus ? warna.trace : warna.line,
          }}
        />
        {akhir}
      </View>
      {galat ? <Text className="mt-1 font-sans text-[13px] text-danger">{galat}</Text> : null}
    </View>
  );
}

interface FieldSandiProps extends Omit<FieldTeksProps, 'secureTextEntry' | 'akhir'> {
  tampilkanMeter?: boolean;
}

/** Field sandi: tombol mata tampil/sembunyi + meter kekuatan (bila diminta). */
export function FieldSandi({
  tampilkanMeter = true,
  ...props
}: FieldSandiProps) {
  const warna = useTema();
  const [terlihat, setTerlihat] = useState(false);
  return (
    <View>
      <FieldTeks
        {...props}
        secureTextEntry={!terlihat}
        akhir={
          <Pressable
            accessibilityLabel={terlihat ? AUTH_SEMBUNYI_SANDI : AUTH_TAMPIL_SANDI}
            accessibilityRole="button"
            onPress={() => setTerlihat((t) => !t)}
            className="absolute right-1 top-0 h-12 w-12 items-center justify-center"
          >
            {terlihat ? (
              <EyeOff size={20} color={warna.inkMuted} strokeWidth={1.75} />
            ) : (
              <Eye size={20} color={warna.inkMuted} strokeWidth={1.75} />
            )}
          </Pressable>
        }
      />
      {tampilkanMeter ? <MeterKekuatan sandi={props.value} /> : null}
    </View>
  );
}
