import { sozcukSayisi, satirlar } from './metin.js';

const HUCRE_SINIRI = 1_000_000;
const paragraflar = metin => satirlar(metin).trim().split(/\n(?:[\t ]*\n)+/).filter(Boolean);

function lcs(eski, yeni, agirlik = () => 1) {
  let bas = 0;
  while (bas < eski.length && bas < yeni.length && eski[bas] === yeni[bas]) bas++;
  let sol = eski.length;
  let sag = yeni.length;
  while (sol > bas && sag > bas && eski[sol - 1] === yeni[sag - 1]) {
    sol--;
    sag--;
  }
  const genislik = sag - bas + 1;
  const yukseklik = sol - bas + 1;
  if (genislik * yukseklik > HUCRE_SINIRI && genislik > 1 && yukseklik > 1) return null;

  const islemler = [];
  const ekle = (tur, metin) => {
    if (metin === '') return;
    const son = islemler.at(-1);
    if (son?.tur === tur) son.parcalar.push(metin);
    else islemler.push({ tur, parcalar: [metin] });
  };
  for (let i = 0; i < bas; i++) ekle('ayni', eski[i]);

  if (genislik > 1 && yukseklik > 1) {
    const tablo = new Uint32Array(genislik * yukseklik);
    for (let i = yukseklik - 2; i >= 0; i--) {
      for (let j = genislik - 2; j >= 0; j--) {
        const k = i * genislik + j;
        tablo[k] = eski[bas + i] === yeni[bas + j]
          ? agirlik(eski[bas + i]) + tablo[k + genislik + 1]
          : Math.max(tablo[k + genislik], tablo[k + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (bas + i < sol && bas + j < sag) {
      const k = i * genislik + j;
      if (eski[bas + i] === yeni[bas + j]) {
        ekle('ayni', eski[bas + i]);
        i++;
        j++;
      } else if (tablo[k + genislik] >= tablo[k + 1]) ekle('sil', eski[bas + i++]);
      else ekle('ekle', yeni[bas + j++]);
    }
    for (; bas + i < sol; i++) ekle('sil', eski[bas + i]);
    for (; bas + j < sag; j++) ekle('ekle', yeni[bas + j]);
  } else {
    for (let i = bas; i < sol; i++) ekle('sil', eski[i]);
    for (let j = bas; j < sag; j++) ekle('ekle', yeni[j]);
  }
  for (let i = sol; i < eski.length; i++) ekle('ayni', eski[i]);
  return islemler;
}

function ortakParagrafSayisi(once, sonra) {
  const adetler = new Map();
  for (const paragraf of once) {
    adetler.set(paragraf, (adetler.get(paragraf) ?? 0) + 1);
  }
  let ortak = 0;
  for (const paragraf of sonra) {
    const adet = adetler.get(paragraf);
    if (adet > 0) {
      ortak++;
      adetler.set(paragraf, adet - 1);
    }
  }
  return ortak;
}

export function fark(eski, yeni) {
  const once = paragraflar(eski);
  const sonra = paragraflar(yeni);
  const paragrafFarki = lcs(once, sonra);
  const toplam = Math.max(once.length, sonra.length);
  const ortak = paragrafFarki?.reduce((sayi, parca) =>
    sayi + (parca.tur === 'ayni' ? parca.parcalar.length : 0), 0) ?? ortakParagrafSayisi(once, sonra);

  const ayir = metin => metin.match(/[\p{L}\p{M}\p{N}]+|\s+|[^\p{L}\p{M}\p{N}\s]/gu) ?? [];
  // Tek bir sözcük eşleşmesi, tüm noktalama ve boşluk eşleşmelerinden ağır basar.
  const agirlik = parca => /^[\p{L}\p{M}\p{N}]/u.test(parca) ? HUCRE_SINIRI : 1;
  const kelimeFarki = eski.length + yeni.length <= 200_000 ? lcs(ayir(eski), ayir(yeni), agirlik) : null;
  const duzey = kelimeFarki ? 'sözcük' : 'paragraf';
  const islemler = kelimeFarki ?? paragrafFarki ?? [
    { tur: 'sil', parcalar: once }, { tur: 'ekle', parcalar: sonra }
  ];
  const say = tur => islemler.reduce((sayi, parca) => sayi + (parca.tur === tur
    ? sozcukSayisi(parca.parcalar.join(' ')) : 0), 0);
  return {
    duzey, eklenen: say('ekle'), silinen: say('sil'),
    degisenParagrafOrani: toplam ? (toplam - ortak) / toplam : 0,
    paragrafYaklasik: paragrafFarki === null,
    parcalar: islemler.map(({ tur, parcalar }) => ({
      tur, metin: parcalar.join(kelimeFarki ? '' : '\n\n')
    }))
  };
}
