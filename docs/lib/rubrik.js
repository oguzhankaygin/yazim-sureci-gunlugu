export const RUBRIK = {
  tez: { ad: 'Ana fikir/tez', duzeyler: [
    'Ana fikir belirsiz.', 'Konu belli, tez geniş.', 'Tez açık ve odaklı.', 'Tez belirgin, özgül ve metne yön veriyor.'
  ] },
  yapi: { ad: 'Yapı ve paragraf düzeni', duzeyler: [
    'Fikirlerin sırası belirsiz.', 'Bazı paragraflar tek bir fikre odaklanıyor.',
    'Paragraflar odaklı ve mantıklı sırada.', 'Paragraflar ve geçişler tezi adım adım geliştiriyor.'
  ] },
  kanit: { ad: 'Kanıt ve kaynak kullanımı', duzeyler: [
    'İddialar desteksiz.', 'Bazı iddialar örnek veya kaynakla destekleniyor.',
    'İlgili kanıtlar kullanılıyor ve kaynakları belli.', 'Kanıtların iddiayı nasıl desteklediği ve sınırları açıklanıyor.'
  ] },
  akil: { ad: 'Akıl yürütme ve karşı görüş', duzeyler: [
    'Sonuca nasıl ulaşıldığı belirsiz.', 'Bazı gerekçeler var, karşı görüş eksik.',
    'Gerekçeler açık ve bir karşı görüş ele alınıyor.', 'Gerekçeler, karşı görüşler ve varsayımlar tartılıyor.'
  ] },
  dil: { ad: 'Dil ve anlatım', duzeyler: [
    'Anlatım yer yer anlamayı engelliyor.', 'Anlam izlenebiliyor, bazı ifadeler belirsiz.',
    'Anlatım açık ve tutarlı.', 'Sözcükler ve cümleler amaca uygun, açık ve akıcı.'
  ] }
};

export const OLCUTLER = Object.keys(RUBRIK);
export const puanGecerli = puan => Number.isInteger(puan) && puan >= 1 && puan <= 4;
export const farkYaz = fark => fark === null ? '—' : fark > 0 ? '+' + fark : String(fark);

export function rubrikGelisim(taslaklar, rubrik = {}) {
  const puanlanan = taslaklar.filter(t => Object.hasOwn(rubrik, t.zaman));
  if (!puanlanan.length) return null;
  const ilk = puanlanan[0];
  const son = puanlanan.length > 1 ? puanlanan.at(-1) : null;
  const puanlar = t => OLCUTLER.map(ad => rubrik[t.zaman][ad]);
  const toplam = t => puanlar(t).reduce((a, b) => a + b, 0);
  const satirlar = OLCUTLER.map(ad => [RUBRIK[ad].ad, rubrik[ilk.zaman][ad], son && rubrik[son.zaman][ad]]);
  satirlar.push(['Toplam (5–20)', toplam(ilk), son && toplam(son)], ['Sözcük sayısı', ilk.sozcuk, son && son.sozcuk]);
  return {
    ilk, son,
    satirlar: satirlar.map(([ad, a, b]) => [ad, a, b, son ? b - a : null])
  };
}
