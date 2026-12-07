import { kayitYaz } from './gunluk.js';

export function ornekProje() {
  const alinti = 'Gölgeli duraklar sıcak günlerde bekleyen yolcuların güneşe doğrudan maruz kalmasını azaltabilir.';
  const kayitlar = [
    ['fikir', { metin: 'Mahallemdeki otobüs duraklarını inceleyeceğim. Gölgeyi ve oturma alanını gözlemleyeceğim.' }],
    ['taslak', { metin: 'Mahallede durakların koşulları farklıdır. Bir durakta ağaç var, diğer durakta gölge yok. Araştırmada bu farkı inceleyeceğim.' }],
    ['kaynak', { kaynak: 'Kurgusal saha defteri, 12 Mayıs 2026', not: 'İki durakta da öğlen gözlem yaptım. Gölge durumu günün saatine bağlı olabilir.' }],
    ['yz', { arac: 'Claude', istek: 'Gölgeyle ilgili gözlemimi daha açık ifade etmek için öneri istedim.',
      yanit: 'Gölgenin güneşe maruz kalmayla ilişkisini anlatan bir cümle önerdi.',
      kullanim: 'Metin aldım ve düzenledim. Öneriyi ikinci taslakta kullandım, sonra gözlemimin sınırlarını açıklamak için yeniden yazdım.', alinti }],
    ['taslak', { metin: 'Bu çalışma mahalledeki iki otobüs durağının gölge durumunu karşılaştırıyor.\n\n' + alinti + ' Öğlen bir durak gölgedeydi.' }],
    ['kaynak', { kaynak: 'Kurgusal mahalle krokisi, 13 Mayıs 2026', not: 'Ağaç durağın batısında. Öğleden sonra da gözlem yapmak gerekebilir.' }],
    ['geribildirim', { kisi: 'Sınıf arkadaşım', metin: 'İki durakla sınırlı bir gözlem yaptığını sonuç bölümüne ekle.' }],
    ['taslak', { metin: 'Bu çalışma mahalledeki iki otobüs durağının gölge durumunu karşılaştırıyor.\n\nÖğlen bir durağın bekleme alanı ağaç gölgesindeydi. İkinci durağın bekleme alanı güneş alıyordu. Bu iki gözlemden mahallenin tamamına ilişkin sonuç çıkarılamaz.' }],
    ['yz', { arac: 'Claude', istek: 'Bir gözlemden neden genelleme yapamayacağımı açıkla.',
      yanit: 'Az sayıda duraktan elde edilen bulgular mahallenin tamamını temsil etmeyebilir.',
      kullanim: 'Sonuç bölümündeki sınırı kontrol ettim.' }]
  ];
  const baslangic = Date.UTC(2026, 4, 12, 9);
  const kayitli = kayitlar.map(([tur, alanlar], i) =>
    kayitYaz(tur, alanlar, null, new Date(baslangic + i * 3_600_000 * 6).toISOString()));
  kayitli[3].karne = { aciklama: alinti, dogrulama: 'yok', kaynak: '', ozDeger: 'kismen' };
  kayitli[8].karne = {
    aciklama: 'Sadece iki durağa baktığım için başka duraklarda gölgenin nasıl değiştiğini bilmiyorum.',
    dogrulama: 'kaynak', kaynak: 'Kurgusal saha defteri, 12 Mayıs 2026', ozDeger: 'evet'
  };
  return {
    baslik: 'Duraklarda gölge (kurgusal örnek)', ders: 'Kent ve Çevre', teslim: '2026-05-28',
    kayitlar: kayitli,
    rubrik: {
      [kayitli[1].zaman]: { tez: 2, yapi: 2, kanit: 1, akil: 1, dil: 3, zaman: kayitli[1].zaman },
      [kayitli[7].zaman]: { tez: 3, yapi: 3, kanit: 2, akil: 3, dil: 3, zaman: kayitli[7].zaman }
    }
  };
}
