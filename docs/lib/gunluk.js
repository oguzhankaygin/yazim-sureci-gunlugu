import { kontrolKarti } from './karne.js';
import { yonergeKaydiOku } from './yonerge.js';
import { tarihGecerli } from './metin.js';
import { OLCUTLER, puanGecerli } from './rubrik.js';

export const TUR = {
  taslak: { ad: 'Taslak', alanlar: [['metin', 'Taslağın tam metni']] },
  kaynak: { ad: 'Kaynak notu', alanlar: [['kaynak', 'Kaynak'], ['not', 'Kendi notum']] },
  fikir: { ad: 'Fikir / plan', alanlar: [['metin', 'Fikir veya plan']] },
  yz: { ad: 'YZ etkileşimi', alanlar: [
    ['arac', 'Araç adı'], ['istek', 'Ne istedim?'], ['yanit', 'Ne aldım?'],
    ['kullanim', 'Nasıl kullandım?'], ['alinti', 'YZ çıktısı (isteğe bağlı)', true]
  ] },
  geribildirim: { ad: 'Geri bildirim', alanlar: [['kisi', 'Kimden?'], ['metin', 'Geri bildirim']] }
};

const dolu = deger => typeof deger === 'string' && deger.trim() !== '';
const damga = deger => typeof deger === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(deger)
  && Number.isFinite(Date.parse(deger)) && new Date(deger).toISOString() === deger;

export function kayitYaz(tur, alanlar, eski, simdi = new Date().toISOString()) {
  const tanim = Object.hasOwn(TUR, tur) && TUR[tur];
  if (!tanim || !tanim.alanlar.every(([ad, , secmeli]) =>
    secmeli ? alanlar[ad] === undefined || typeof alanlar[ad] === 'string' : dolu(alanlar[ad]))) {
    throw new Error('Lütfen zorunlu kayıt alanlarını doldurun.');
  }
  const kayit = { tur, zaman: eski?.zaman ?? simdi, alanlar: Object.fromEntries(
    tanim.alanlar.map(([ad]) => [ad, alanlar[ad] ?? ''])
  ) };
  if (tur === 'yz' && eski?.tur === 'yz' && eski.karne) {
    const { sinav, ...kart } = eski.karne;
    kayit.karne = ['istek', 'yanit', 'alinti'].every(ad => kayit.alanlar[ad] === eski.alanlar[ad])
      ? eski.karne : kart;
  }
  if (eski) kayit.duzenlendi = simdi < eski.zaman ? eski.zaman : simdi;
  return kayit;
}

export function projeBilgisi(baslik, ders, teslim) {
  if (!dolu(baslik) || !dolu(ders) || !tarihGecerli(teslim)) {
    throw new Error('Başlık, ders ve geçerli bir teslim tarihi girin.');
  }
  return { baslik: baslik.trim(), ders: ders.trim(), teslim };
}

export function yedekOku(metin) {
  const veri = JSON.parse(metin);
  if (veri?.surum !== 1 || !Array.isArray(veri.projeler)) throw new Error('Günlük yedeği biçimi geçersiz.');
  return veri.projeler.map(proje => {
    const bilgiler = projeBilgisi(proje?.baslik, proje?.ders, proje?.teslim);
    if (!Array.isArray(proje.kayitlar)) throw new Error('Kayıt listesi geçersiz.');
    const kayitlar = proje.kayitlar.map(kayit => {
      if (!damga(kayit?.zaman) || !kayit.alanlar ||
        (kayit.duzenlendi !== undefined && (!damga(kayit.duzenlendi) || kayit.duzenlendi < kayit.zaman))) {
        throw new Error('Kayıt zaman damgası veya alanları geçersiz.');
      }
      const sonuc = kayitYaz(kayit.tur, kayit.alanlar, null, kayit.zaman);
      if (kayit.tur === 'yz' && kayit.karne !== undefined) sonuc.karne = kontrolKarti(kayit.karne);
      if (kayit.duzenlendi) sonuc.duzenlendi = kayit.duzenlendi;
      return sonuc;
    });
    const taslakZamanlari = new Set(kayitlar.filter(k => k.tur === 'taslak').map(k => k.zaman));
    const rubrik = Object.fromEntries(Object.entries(proje.rubrik ?? {}).filter(([zaman, puanlar]) =>
      taslakZamanlari.has(zaman) && puanlar && damga(puanlar.zaman)
      && OLCUTLER.every(ad => puanGecerli(puanlar[ad]))
      && Object.keys(puanlar).length === OLCUTLER.length + 1));
    return { ...bilgiler, kayitlar, rubrik,
      ...(proje.yonerge !== undefined && { yonerge: yonergeKaydiOku(proje.yonerge) }) };
  });
}

export const yedekYaz = projeler => JSON.stringify({ surum: 1, projeler }, null, 2);
