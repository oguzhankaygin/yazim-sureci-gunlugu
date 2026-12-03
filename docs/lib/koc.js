import { satirlar, sozcukler } from './metin.js';
import { OLCUTLER } from './rubrik.js';

const KISALTMALAR = new Set(['vb', 'vs', 'vd', 'dr', 'prof', 'doç', 'örn', 'bkz', 'sn', 'av', 'yy']);
const KAYNAK = /\[(?:\d{1,9})\]|\((?:[\p{L}\p{M}][\p{L}\p{M} .’'-]{0,79},[ \t]{0,8})?\d{4}\)|(?<![\p{L}\p{M}\p{N}_])göre(?![\p{L}\p{M}\p{N}_])/u;
const TEZ = /(?<![\p{L}\p{M}\p{N}_])(?:bu yazıda|savunuyorum|amacı|ele alınacak)(?![\p{L}\p{M}\p{N}_])/u;

function* cumleler(paragraf) {
  let bas = 0;
  for (const eslesme of paragraf.matchAll(/[.!?…]+["'”’»)]*/gu)) {
    const { index } = eslesme;
    const son = index + eslesme[0].length;
    if (son < paragraf.length && !/\s/u.test(paragraf[son])) continue;
    if (eslesme[0] === '.') {
      const once = paragraf.slice(Math.max(bas, index - 12), index);
      const kelime = once.match(/(?:^|[^\p{L}\p{M}])([\p{L}\p{M}]+)$/u)?.[1];
      if (kelime && (KISALTMALAR.has(kelime.toLocaleLowerCase('tr')) || /^\p{Lu}$/u.test(kelime))) continue;
    }
    yield paragraf.slice(bas, son).trim();
    bas = son;
  }
  if (bas < paragraf.length) yield paragraf.slice(bas).trim();
}

export function taslakOlc(metin) {
  const paragraflar = [];
  let satirlarBirlesik = [];
  for (const satir of satirlar(metin).split('\n')) {
    if (satir.trim()) satirlarBirlesik.push(satir);
    else if (satirlarBirlesik.length) {
      paragraflar.push(satirlarBirlesik.join('\n'));
      satirlarBirlesik = [];
    }
  }
  if (satirlarBirlesik.length) paragraflar.push(satirlarBirlesik.join('\n'));

  const kaynakGostergesiOlmayan = [];
  const uzunCumleler = [];
  const tekrarlar = [];
  let cumleSayisi = 0;
  let sozcuk = 0;
  let ilkSozcuk;
  let tekrar = 0;
  for (const [i, paragraf] of paragraflar.entries()) {
    if (!KAYNAK.test(paragraf.toLocaleLowerCase('tr'))) kaynakGostergesiOlmayan.push(i + 1);
    for (const cumle of cumleler(paragraf)) {
      const kelimeler = sozcukler(cumle);
      if (!kelimeler.length) continue;
      cumleSayisi++;
      sozcuk += kelimeler.length;
      if (kelimeler.length > 35) uzunCumleler.push(cumle.slice(0, 40));
      const baslangic = kelimeler[0].toLocaleLowerCase('tr');
      if (baslangic !== ilkSozcuk) {
        if (tekrar >= 3) tekrarlar.push({ sozcuk: ilkSozcuk, sayi: tekrar });
        ilkSozcuk = baslangic;
        tekrar = 0;
      }
      tekrar++;
    }
  }
  if (tekrar >= 3) tekrarlar.push({ sozcuk: ilkSozcuk, sayi: tekrar });
  return {
    paragrafSayisi: paragraflar.length, cumleSayisi,
    ortalamaCumleUzunlugu: cumleSayisi ? sozcuk / cumleSayisi : 0,
    uzunCumleler, kaynakGostergesiOlmayan, tekrarlar,
    tezAdayiVar: TEZ.test((paragraflar[0] ?? '').toLocaleLowerCase('tr').replace(/\s+/g, ' '))
  };
}

export const SORULAR = {
  tez: ['Okur metninden tek bir fikir hatırlasa bunun ne olmasını istersin?',
    'Ana fikrinin sınırlarını hangi sözcükler belirliyor?', 'Hangi paragraf tezini en doğrudan destekliyor?'],
  yapi: ['Her paragraf okura hangi yeni fikri veriyor?',
    'Hangi iki paragraf yer değiştirse okurun metni takip etmesi zorlaşır?', 'Bir paragraftan diğerine geçerken okurun hangi bağı kurmasını bekliyorsun?'],
  kanit: ['Hangi iddian için okur kaynak görmek ister?',
    'Seçtiğin kanıt iddianın hangi kısmını destekliyor?', 'Kaynağının söyleyebileceklerinin sınırı nerede?'],
  akil: ['Sana katılmayan biri hangi gerekçeyi öne sürer?',
    'Kanıtından vardığın sonuca ulaşmak için hangi varsayıma dayanıyorsun?', 'Hangi yeni bilgi fikrini değiştirirdi?'],
  dil: ['Okurun ikinci kez okumak zorunda kalabileceği yer neresi?',
    'Hangi sözcüğü daha kesin bir anlamda kullanabilirsin?', 'Cümlelerin ritmi okurun dikkatini nereye çekiyor?']
};

export function kocSorulari(olcum, puanlar) {
  const sirali = puanlar ? [...OLCUTLER].sort((a, b) => puanlar[a] - puanlar[b]) : OLCUTLER;
  const bulgular = [
    [olcum.uzunCumleler.length, 'dil', 'Bu cümlede okurun aklında tutması gereken kaç fikir var?'],
    [olcum.tekrarlar.length, 'dil', 'Aynı sözcükle başlayan cümleler arasında okur nasıl bir ilişki kuruyor?'],
    [olcum.kaynakGostergesiOlmayan.length, 'kanit', 'Kaynak göstergesi görünmeyen paragraflarda hangi iddialar dayanak gerektiriyor?'],
    [olcum.paragrafSayisi && !olcum.tezAdayiVar, 'tez', 'İlk paragrafta ana fikrini okura hangi cümle sezdiriyor?']
  ].filter(([varMi]) => varMi).map(([, olcut, soru]) => ({ olcut, soru }));
  const oncelikli = [0, 1, 2].flatMap(i => sirali.slice(0, 2).map(olcut => ({ olcut, soru: SORULAR[olcut][i] })));
  return [...oncelikli.slice(0, 2), ...bulgular, ...oncelikli.slice(2)].slice(0, 8);
}
