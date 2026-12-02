// B7 YouTube (DEC-79): ekstrak id video + URL thumbnail dari tautan
// YouTube. Murni (tanpa RN), dipakai BlokVideo + tes.
export function idVideoYoutube(url: string): string | null {
  const pola: RegExp[] = [
    /[?&]v=([A-Za-z0-9_-]{11})(?:[&#]|$)/,
    /youtu\.be\/([A-Za-z0-9_-]{11})(?:[?&#]|$)/,
    /\/embed\/([A-Za-z0-9_-]{11})(?:[?&#]|$)/,
  ];
  for (const p of pola) {
    const cocok = url.match(p);
    if (cocok) return cocok[1];
  }
  return null;
}

export function miniaturYoutube(url: string): string | null {
  const id = idVideoYoutube(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}
