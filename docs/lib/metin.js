export const satirlar = metin => metin.replace(/\r\n/g, '\n');
export const sozcukler = metin => metin.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
export const sozcukSayisi = metin => sozcukler(metin).length;

export function tarihGecerli(deger) {
  if (typeof deger !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(deger)) return false;
  const tarih = new Date(deger);
  return Number.isFinite(+tarih) && tarih.toISOString().slice(0, 10) === deger;
}

function* sekizliler(metin) {
  const kelimeler = sozcukler(metin.normalize('NFC').toLocaleLowerCase('tr'));
  for (let i = 0; i + 8 <= kelimeler.length; i++) {
    yield kelimeler.slice(i, i + 8).join(' ');
  }
}

export function korunanOran(kaynak, taslaklar) {
  if (!taslaklar.length) return null;
  const aranan = new Map();
  let toplam = 0;
  for (const dizi of sekizliler(kaynak)) {
    aranan.set(dizi, (aranan.get(dizi) ?? 0) + 1);
    toplam++;
  }
  if (!toplam) return null;
  let bulunan = 0;
  for (const taslak of taslaklar) {
    for (const dizi of sekizliler(taslak)) {
      if (!aranan.has(dizi)) continue;
      bulunan += aranan.get(dizi);
      aranan.delete(dizi);
      if (!aranan.size) return 1;
    }
  }
  return bulunan / toplam;
}
