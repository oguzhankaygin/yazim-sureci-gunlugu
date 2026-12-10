import { karneOzeti } from './karne.js';
import { TUR } from './gunluk.js';
import { fark } from './fark.js';
import { farkYaz, rubrikGelisim } from './rubrik.js';
import { korunanOran, sozcukSayisi } from './metin.js';

export const oranYaz = oran => oran === null ? 'Hesaplanamadı' :
  new Intl.NumberFormat('tr', { style: 'percent', maximumFractionDigits: 1 }).format(oran);

export function tarihYaz(zaman) {
  return new Intl.DateTimeFormat('tr', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(zaman));
}

const ozetle = (metin, sinir = 180) => {
  const duz = metin.trim().replace(/\s+/g, ' ');
  return duz.length > sinir ? duz.slice(0, sinir - 1) + '…' : duz;
};

export function raporOlustur(proje) {
  const kronoloji = proje.kayitlar.map((kayit, sira) => ({ ...kayit, sira }))
    .sort((a, b) => a.zaman.localeCompare(b.zaman) || a.sira - b.sira)
    .map(kayit => {
      const { tur, alanlar } = kayit;
      const ozet = tur === 'taslak' ? sozcukSayisi(alanlar.metin) + ' sözcük' :
        TUR[tur].alanlar.filter(([, , secmeli]) => !secmeli)
          .map(([ad]) => ozetle(alanlar[ad], 100)).join(' · ');
      return { ...kayit, ozet };
    });

  const taslaklar = kronoloji.filter(kayit => kayit.tur === 'taslak')
    .map((kayit, i) => ({ ...kayit, no: i + 1, sozcuk: sozcukSayisi(kayit.alanlar.metin) }));
  const yz = kronoloji.filter(kayit => kayit.tur === 'yz').map(kayit => ({
    ...kayit,
    oran: korunanOran(kayit.alanlar.alinti, taslaklar.filter(taslak =>
      taslak.zaman > kayit.zaman || (taslak.zaman === kayit.zaman && taslak.sira > kayit.sira)
    ).map(taslak => taslak.alanlar.metin))
  }));
  return {
    kronoloji, taslaklar, yz, karne: karneOzeti(yz), kocGeribildirimleri: kronoloji.filter(k =>
      k.tur === 'geribildirim' && k.alanlar.kisi === KOC_KISI),
    tartismaGeribildirimleri: kronoloji.filter(k => k.tur === 'geribildirim' && k.alanlar.kisi === TARTISMA_KISI),
    kaynaklar: kronoloji.filter(kayit => kayit.tur === 'kaynak'),
    ilk: kronoloji[0]?.zaman, son: kronoloji.at(-1)?.zaman
  };
}

export const karsilastir = (taslaklar, i) =>
  fark(taslaklar[i - 1].alanlar.metin, taslaklar[i].alanlar.metin);

export const farkOzeti = sonuc =>
  `${sonuc.duzey === 'paragraf' ? 'Paragraf düzeyi (sözcük sayıları yaklaşık)' : 'Sözcük düzeyi'} · +${sonuc.eklenen} / −${sonuc.silinen} sözcük · Değişen paragraf ${oranYaz(sonuc.degisenParagrafOrani)}${sonuc.paragrafYaklasik ? ' (yaklaşık)' : ''}`;

export const aralikYaz = ({ ilk, son }) => {
  if (!ilk) return 'Henüz kayıt yok';
  let kalan = Math.floor((Date.parse(son) - Date.parse(ilk)) / 1000);
  const sure = [];
  for (const [birim, ad] of [[86400, 'gün'], [3600, 'saat'], [60, 'dakika'], [1, 'saniye']]) {
    const sayi = Math.floor(kalan / birim);
    if (sayi) sure.push(`${sayi} ${ad}`);
    kalan %= birim;
  }
  return `${tarihYaz(ilk)} – ${tarihYaz(son)} (${sure.join(' ') || '0 saniye'})`;
};

export const TARTISMA_KISI = 'Tartışma masası';
export const KOC_KISI = 'Claude (Sokratik koç)';

export const IZ_ACIKLAMASI = 'Korunan oran, paylaştığınız YZ çıktısındaki ardışık sekiz sözcüklük dizilerin sonraki taslaklarda birebir geçen payıdır. Bu ölçüm kendi beyanınızı destekler. Bir tespit sonucu veya taslağın YZ tarafından yazılan yüzdesi değildir.';

export function karneSatirlari(karne) {
  const { evet, kismen, hayir, yanitsiz } = karne.ozDegerler;
  const dagilim = Object.entries(karne.kullanimlar).filter(([, sayi]) => sayi)
    .map(([ad, sayi]) => `${ad} ${sayi} (${oranYaz(sayi / karne.toplam)})`).join(' · ');
  return [
    `YZ etkileşimi · ${karne.toplam}`,
    `Kendi sözleriyle açıklanan · ${karne.aciklanan}/${karne.toplam} (${oranYaz(karne.aciklamaOrani)})`,
    `Doğrulandığı belirtilen · ${karne.dogrulanan}/${karne.toplam} (${oranYaz(karne.dogrulamaOrani)})`,
    `YZ olmadan yapabilirim · Evet ${evet} · Kısmen ${kismen} · Hayır ${hayir} · Yanıtsız ${yanitsiz}`,
    `Yüksek metin benzerliği görülen · ${karne.benzer}`,
    `Kullanım türleri · ${dagilim || 'Henüz etkileşim yok'}`
  ];
}

export function yonergeOzeti(proje) {
  const maddeler = proje.yonerge?.gereksinimler ?? [];
  if (maddeler.length) return `${maddeler.length} gereksinim, ${maddeler.filter(m => m.isaretli).length} işaretli.`;
}

export function markdownRapor(proje, rapor) {
  const guvenli = metin => metin.trim().replace(/\s+/g, ' ')
    .replace(/[\\`*_{}\[\]()#+.!~&<>\-]/g, '\\$&');
  const hucre = metin => guvenli(metin).replace(/\|/g, '\\|');
  const liste = (liste, yaz) => liste.length ? liste.map(yaz).join('\n') : 'Henüz kayıt yok.';
  const yonerge = yonergeOzeti(proje);
  const gelisim = rubrikGelisim(rapor.taslaklar, proje.rubrik);
  const rubrik = gelisim ? [
    '## Rubrik gelişimi',
    [`| Ölçüt | Taslak ${gelisim.ilk.no} | ${gelisim.son ? 'Taslak ' + gelisim.son.no : 'Son'} | Fark |`,
      '| --- | ---: | ---: | ---: |',
      ...gelisim.satirlar.map(([ad, ilk, son, fark]) => `| ${ad} | ${ilk} | ${son ?? '—'} | ${farkYaz(fark)} |`)].join('\n')
  ] : [];
  return [
    '# ' + guvenli(proje.baslik),
    `Ders: ${guvenli(proje.ders)}  \nTeslim: ${proje.teslim}  \nTaslak sayısı: ${rapor.taslaklar.length}  \nYazım aralığı: ${aralikYaz(rapor)}`,
    '## Kronoloji',
    liste(rapor.kronoloji, k => `- ${tarihYaz(k.zaman)} · ${TUR[k.tur].ad} · ${guvenli(k.ozet)}${k.duzenlendi ? ` (düzenlendi: ${tarihYaz(k.duzenlendi)})` : ''}`),
    '## Sözcük sayısı gelişimi',
    liste(rapor.taslaklar, t => `- Taslak ${t.no} (${tarihYaz(t.zaman)}): ${t.sozcuk} sözcük`),
    ...rubrik,
    ...(yonerge ? ['## Yönerge kontrolü', yonerge] : []),
    ...[
      ['Sokratik koç geri bildirimleri', rapor.kocGeribildirimleri],
      ['Tartışma masası geri bildirimleri', rapor.tartismaGeribildirimleri]
    ].flatMap(([baslik, kayitlar]) => kayitlar?.length ? [
      '## ' + baslik,
      ...kayitlar.map(k => [
        '### ' + tarihYaz(k.zaman),
        ...k.alanlar.metin.split('\n').filter(satir => satir.trim()).map(satir => '- ' + guvenli(satir))
      ].join('\n'))
    ] : []),
    '## YZ etkileşimleri',
    IZ_ACIKLAMASI,
    rapor.yz.length ? ['| Tarih | Araç | Amaç | Alınan | Kullanım | Korunan oran |',
      '| --- | --- | --- | --- | --- | --- |', ...rapor.yz.map(k =>
        `| ${tarihYaz(k.zaman)} | ${hucre(k.alanlar.arac)} | ${hucre(k.alanlar.istek)} | ${hucre(k.alanlar.yanit)} | ${hucre(k.alanlar.kullanim)} | ${oranYaz(k.oran)} |`)].join('\n')
      : 'Henüz kayıt yok.',
    '## YZ öğrenme karnesi',
    karneSatirlari(rapor.karne).map(satir => '- ' + satir).join('\n'),
    ...(rapor.karne.oneri ? [rapor.karne.oneri] : []),
    '## Kaynak notları',
    liste(rapor.kaynaklar, k => `- ${guvenli(k.alanlar.kaynak)} — ${guvenli(k.alanlar.not)}`)
  ].join('\n\n') + '\n';
}
