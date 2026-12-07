import { alintiEsleyici, sozcukler } from './metin.js';

export const ACIKLAMA_SINIRI = 8_000;
export const KAYNAK_SINIRI = 500;
export const CEVAP_SINIRI = 4_000;
export const SORU_TURLERI = { ornek: 'Kendi örneğin', kaynak: 'İddianın kaynağı', kavram: 'Kavram kontrolü' };
export const OZ_DEGERLER = { evet: 'Evet', kismen: 'Kısmen', hayir: 'Hayır' };
export const BENZERLIK_UYARISI = 'Açıklaman YZ yanıtına çok benziyor; kendi sözlerinle yeniden dene.';

const kelimeler = metin => sozcukler(metin.normalize('NFC').toLocaleLowerCase('tr'));
const kirp = (metin, sinir) => metin.length > sinir
  ? metin.slice(0, sinir - 1).replace(/[\uD800-\uDBFF]$/, '').trimEnd() + '…'
  : metin;
const ALINTI_SINIRI = 240;
const alintiKirp = metin => {
  if (metin.length <= ALINTI_SINIRI) return metin;
  const bas = metin.slice(0, ALINTI_SINIRI - 1).replace(/[\uD800-\uDBFF]$/, '');
  const bolundu = /^[\p{L}\p{M}\p{N}_]/u.test(metin.slice(bas.length, bas.length + 2));
  const parca = (bolundu ? bas.replace(/[\p{L}\p{M}\p{N}_]+$/u, '') : bas).trimEnd();
  return parca ? parca + '…' : '';
};
const temiz = deger => typeof deger === 'string' ? deger.trim() : '';
export const aciklamaGecerli = aciklama => aciklama.length <= ACIKLAMA_SINIRI &&
  (kelimeler(aciklama).filter(soz => /\p{L}/u.test(soz)).length >= 2 || /^\s*\p{L}+[.!?…]\s*$/u.test(aciklama));

function dortluler(kelimeler, n = 4) {
  const adetler = new Map();
  for (let i = n - 1; i < kelimeler.length; i++) {
    const dizi = kelimeler.slice(i - n + 1, i + 1).join(' ');
    adetler.set(dizi, (adetler.get(dizi) ?? 0) + 1);
  }
  return adetler;
}

function enUzunOrtakDizi(kaynak, aciklama) {
  // Son ek otomatı, kaynağın tüm alt dizilerini doğrusal boyutta temsil eder.
  const durumlar = [{ uzunluk: 0, bag: -1, gecis: new Map() }];
  let son = 0;
  for (const soz of kaynak) {
    const yeni = durumlar.length;
    durumlar.push({ uzunluk: durumlar[son].uzunluk + 1, bag: 0, gecis: new Map() });
    let onceki = son;
    while (onceki >= 0 && !durumlar[onceki].gecis.has(soz)) {
      durumlar[onceki].gecis.set(soz, yeni);
      onceki = durumlar[onceki].bag;
    }
    if (onceki >= 0) {
      const hedef = durumlar[onceki].gecis.get(soz);
      const uzunluk = durumlar[onceki].uzunluk + 1;
      if (uzunluk === durumlar[hedef].uzunluk) durumlar[yeni].bag = hedef;
      else {
        const kopya = durumlar.length;
        durumlar.push({ ...durumlar[hedef], uzunluk, gecis: new Map(durumlar[hedef].gecis) });
        while (onceki >= 0 && durumlar[onceki].gecis.get(soz) === hedef) {
          durumlar[onceki].gecis.set(soz, kopya);
          onceki = durumlar[onceki].bag;
        }
        durumlar[hedef].bag = durumlar[yeni].bag = kopya;
      }
    }
    son = yeni;
  }

  let durum = 0;
  let uzunluk = 0;
  let enUzun = 0;
  for (const soz of aciklama) {
    while (durum && !durumlar[durum].gecis.has(soz)) {
      durum = durumlar[durum].bag;
      uzunluk = durumlar[durum].uzunluk;
    }
    const hedef = durumlar[durum].gecis.get(soz);
    if (hedef === undefined) {
      uzunluk = 0;
    } else {
      durum = hedef;
      enUzun = Math.max(enUzun, ++uzunluk);
    }
  }
  return enUzun;
}

export function benzerlikOlc(aciklama, yanit, alinti = '') {
  const ogrenci = kelimeler(aciklama);
  const kaynak = kelimeler(yanit + ' ' + alinti);
  if (!ogrenci.length || !kaynak.length) return { oran: 0, ikiliOran: 0, enUzun: 0, uyari: false };
  const dortluSayisi = Math.max(0, ogrenci.length - 3);
  let eslesen = 0;
  if (dortluSayisi && kaynak.length >= 4) {
    const aranan = dortluler(ogrenci);
    for (const [dizi, adet] of dortluler(kaynak)) eslesen += Math.min(adet, aranan.get(dizi) ?? 0);
  }
  const oran = dortluSayisi ? eslesen / dortluSayisi : 0;
  const enUzun = enUzunOrtakDizi(kaynak, ogrenci);
  // Birkaç sözcüğü değiştirilmiş kopya dörtlüleri bozar; ikili sözcük örtüşmesi bunu yakalar.
  let ikiliEslesen = 0;
  if (ogrenci.length >= 2) {
    const aranan = dortluler(ogrenci, 2);
    for (const [dizi, adet] of dortluler(kaynak, 2)) ikiliEslesen += Math.min(adet, aranan.get(dizi) ?? 0);
  }
  const ikiliOran = ogrenci.length >= 2 ? ikiliEslesen / (ogrenci.length - 1) : 0;
  return { oran, ikiliOran, enUzun, uyari: enUzun >= 8 || (oran >= 0.5 && (eslesen >= 2 || oran === 1))
    || (ogrenci.length >= 10 && ikiliOran >= 0.4) };
}

const SINIFLAR = [
  ['Kaynak bulma', /(?:^| )(?:kaynak(?:lar)?|makale(?:ler)?|referans|literatür) (?:bul\p{L}*|öner\p{L}*|listele\p{L}*|ara\p{L}*)(?: |$)/u],
  ['Kod', /(?:^| )(?:python|javascript|sql|kod(?:u|unu|lar|ları)?|fonksiyon(?:u)?|betik|program)(?: |$)/u],
  ['Dil düzeltme', /(?:^| )(?:yazım|imla|noktalama|dil bilgisi|dilbilgisi|dilini düzelt\p{L}*|daha akıcı|daha açık ifade)(?: |$)/u],
  ['Fikir', /(?:^| )(?:fikir|beyin fırtınası|konu öner\p{L}*|başlık öner\p{L}*)(?: |$)/u],
  ['Metin yazdırma', /(?:^| )(?:yaz|(?:yazar|yazabilir) mısın(?:ız)?|yazdır\p{L}*|(?:metin|paragraf|giriş|taslak|özet) (?:oluştur\p{L}*|hazırla\p{L}*))(?: |$)/u],
  ['Açıklama isteme', /(?:^| )(?:açıkla\p{L}*|anlat\p{L}*|nedir|ne demek|nasıl çalış\p{L}*)(?: |$)/u]
];

export function istekSinifi(istek) {
  const metin = kelimeler(istek).join(' ');
  const eslesen = SINIFLAR.filter(([, kural]) => kural.test(metin));
  // “Kod yaz” ve “yazım hataları” gibi ifadelerde özgül amaç önceliklidir.
  const ozgul = eslesen.filter(([ad]) => ad !== 'Metin yazdırma' && ad !== 'Açıklama isteme');
  if (ozgul.length === 1) return ozgul[0][0];
  return eslesen.length === 1 ? eslesen[0][0] : 'Diğer';
}

export function karneOzeti(kayitlar) {
  const sonuc = { toplam: 0, aciklanan: 0, dogrulanan: 0, benzer: 0,
    ozDegerler: { evet: 0, kismen: 0, hayir: 0, yanitsiz: 0 },
    kullanimlar: Object.fromEntries([...SINIFLAR.map(([ad]) => ad), 'Diğer'].map(ad => [ad, 0])) };
  for (const kayit of kayitlar) {
    if (kayit.tur !== 'yz') continue;
    sonuc.toplam++;
    sonuc.kullanimlar[istekSinifi(kayit.alanlar.istek)]++;
    const kart = kayit.karne;
    sonuc.ozDegerler[kart?.ozDeger ?? 'yanitsiz']++;
    if (!kart) continue;
    if (kart.dogrulama !== 'yok') sonuc.dogrulanan++;
    const benzer = benzerlikOlc(kart.aciklama, kayit.alanlar.yanit, kayit.alanlar.alinti).uyari;
    if (benzer) sonuc.benzer++;
    else if (aciklamaGecerli(kart.aciklama)) sonuc.aciklanan++;
  }
  const oran = adet => sonuc.toplam ? adet / sonuc.toplam : null;
  return { ...sonuc, aciklamaOrani: oran(sonuc.aciklanan), dogrulamaOrani: oran(sonuc.dogrulanan),
    oneri: oran(sonuc.kullanimlar['Metin yazdırma']) >= 0.5 && oran(sonuc.aciklanan) < 0.5
      ? 'Bir sonraki etkileşimde önce kendi taslağını yaz, sonra YZ’den bir noktayı açıklamasını iste ve öğrendiğini kendi cümlelerinle özetle.'
      : '' };
}

export function sinavOgesi(oge, tur) {
  if (tur === 'soru') {
    const soru = temiz(oge?.soru);
    const neden = temiz(oge?.neden);
    if (!soru || !neden || typeof oge.tur !== 'string' || !Object.hasOwn(SORU_TURLERI, oge.tur)) return null;
    return { soru: kirp(soru, 500), tur: oge.tur, neden: kirp(neden, 500) };
  }
  const alinti = alintiKirp(temiz(oge?.alinti));
  const aciklama = temiz(oge?.aciklama);
  return alinti && aciklama ? { alinti, aciklama: kirp(aciklama, 700) } : null;
}

export function kontrolKarti(veri) {
  const aciklama = temiz(veri?.aciklama);
  const { dogrulama, ozDeger } = veri ?? {};
  const kaynak = dogrulama === 'kaynak' ? temiz(veri.kaynak) : '';
  if (!aciklamaGecerli(aciklama)) throw new Error('Kendi cümlelerinle en az bir cümle yaz.');
  if (!['kaynak', 'ders', 'yok'].includes(dogrulama) || (dogrulama === 'kaynak' && (!kaynak || kaynak.length > KAYNAK_SINIRI))) {
    throw new Error('Doğrulama seçimini yap ve kontrol ettiysen kaynağı yaz.');
  }
  if (typeof ozDeger !== 'string' || !Object.hasOwn(OZ_DEGERLER, ozDeger)) throw new Error('Öz değerlendirme seçimini yap.');

  const kart = { aciklama, dogrulama, kaynak, ozDeger };
  if (veri.sinav !== undefined) {
    const { sorular, eksikler } = veri.sinav ?? {};
    if (!Array.isArray(sorular) || sorular.length > 3 || !Array.isArray(eksikler) || eksikler.length > 8) {
      throw new Error('Mini sınav biçimi geçersiz.');
    }
    const turler = new Set();
    const eslesir = alintiEsleyici(aciklama);
    kart.sinav = { sorular: sorular.map(oge => {
      const soru = sinavOgesi(oge, 'soru');
      if (!soru || turler.has(soru.tur) || typeof oge.cevap !== 'string' || oge.cevap.length > CEVAP_SINIRI) {
        throw new Error('Mini sınav sorusu veya cevabı geçersiz.');
      }
      turler.add(soru.tur);
      return { ...soru, cevap: oge.cevap.trim() };
    }), eksikler: eksikler.map(oge => {
      const eksik = sinavOgesi(oge, 'eksik');
      if (!eksik || !eslesir(eksik.alinti)) throw new Error('Mini sınav geri bildirimi geçersiz.');
      return eksik;
    }) };
  }
  return kart;
}
