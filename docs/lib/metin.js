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

export const alintiKatla = metin => metin.replace(/\s+/gu, ' ').trim()
  .replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[‐‑‒–—−]/g, '-').toLocaleLowerCase('tr');

export function alintiEsleyici(taslak) {
  const kaynak = alintiKatla(taslak);
  const onbellek = new Map();
  return (alinti, kisaltma = true) => {
    const aranan = alintiKatla(alinti);
    if (aranan.length > kaynak.length && !kisaltma) return false;
    const parcalar = kisaltma ? aranan.split(/\.{3}|…/u).map(p => p.trim()).filter(Boolean) : [aranan];
    let toplam = 0;
    for (const parca of parcalar) toplam += parca.length;
    if (toplam < 3 || toplam > kaynak.length) return false;

    let bas = 0;
    for (const parca of parcalar) {
      let arama = onbellek.get(parca);
      if (!arama) {
        const harfiyen = parca.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&');
        arama = { desen: new RegExp(`(?<![\\p{L}\\p{M}\\p{N}_])${harfiyen}(?![\\p{L}\\p{M}\\p{N}_])`, 'gu'),
          bas: Infinity, bulunan: -1 };
        onbellek.set(parca, arama);
      }
      if (bas < arama.bas || (arama.bulunan >= 0 && bas > arama.bulunan)) {
        arama.bas = bas;
        arama.desen.lastIndex = bas;
        arama.bulunan = arama.desen.exec(kaynak)?.index ?? -1;
      }
      if (arama.bulunan < 0) return false;
      bas = arama.bulunan + parca.length;
    }
    return true;
  };
}
