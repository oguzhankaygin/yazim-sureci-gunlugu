# Yazım Süreci Günlüğü

Öğrencilerin düşünce ve taslak gelişimini, kaynak notlarını, geri bildirimlerini ve ders kurallarının izin verdiği yapay zekâ kullanımını belgeleyen statik bir araç. Öğrenci süreç raporunu hocasıyla paylaşabilir. Araç tespitten kaçmak için tasarlanmamıştır. [Dersin YZ kuralları ve beyan rehberi](https://oguzhankaygin.github.io/ders-yz-rehberi/)

[Tarayıcıda kullan](https://oguzhankaygin.github.io/yazim-sureci-gunlugu/)

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsin; bir kez açıldıktan sonra internetsiz de çalışır.

## Kullanım yolları

1. **Çevrimdışı günlük ve rapor.** Proje aç, taslak ve diğer günlük kayıtlarını ekle. Ardışık taslakları karşılaştır, sözcük sayısı gelişimini incele ve raporu Markdown olarak indir veya yazdır. Sayfa bir kez açılıp önbelleğe alındıktan sonra internet olmadan çalışır.
2. **Claude’da aç.** Paylaşmak istediğin taslak alıntılarını seç ve hazırlanan istemi kendi ücretsiz Claude hesabına yapıştır. İstem kronolojiyi, fark istatistiklerini ve seçtiğin kısa alıntıları içerir. Panoya kopyalama başarısız olursa istemi elle kopyala. İstem 60.000 karakterle sınırlıdır.
3. **Claude’un yanıtını yapıştır.** Gelen JSON’u doğrulat ve süreç anlatısını incele. Geçersiz ISO tarihi veya günlükte birebir bulunmayan kanıt alıntısı içeren aşamalar atılır. Yanıt 100.000 karakterle sınırlıdır.

## Gizlilik

Projeler ve kayıtlar, saklama izni verilene kadar açık sekmenin belleğindedir. İzin verildiğinde tarayıcı verileri localStorage’da saklar. İzni kaldırmak kalıcı kopyayı, **Verilerimi sil** düğmesi de açık günlükleri siler. JSON yedekleri izin durumundan bağımsız olarak indirilebilir. Yedek içe aktarma mevcut projelere ekleme yapar. Claude, öğrenci hazır istemi kendi hesabına yapıştırdığında istemdeki verileri alır.

## Yerel çalıştırma ve test

```sh
python3 -m http.server -d docs
```

Tarayıcıda `http://localhost:8000/` adresini aç. GitHub Pages için yayın kaynağı olarak ana dalın `/docs` klasörünü seç.

```sh
npm test
for file in docs/*.js docs/lib/*.js; do node --check "$file" || exit; done
```

## Sınırlamalar

- Büyük değişikliklerde karşılaştırma paragraf düzeyine geçer ve değişen paragraflardaki sözcük sayıları yaklaşık değerlerdir.
- YZ katkı izi yalnızca öğrencinin eklediği YZ çıktısındaki sekiz sözcüklük dizileri ve bunların sonraki taslaklardaki birebir eşleşmelerini ölçer. Aynı kaynak dizisi birkaç yerde geçiyorsa, taslakta bir kez bulunması o kaynak dizisinin tüm tekrarlarını eşleşmiş sayar. Bu oran bir YZ tespiti veya yazarlık kanıtı değildir.
- Zaman damgaları cihaz saatine dayanır. Düzenleme zamanı gösterilir ve ilk zaman damgası korunur. Girdi geçmişi ve dışa aktarılan dosyalar bağımsız olarak doğrulanamaz.
- Claude yanıtındaki kanıt kontrolü alıntının günlükte geçtiğini doğrular. Öğrenci, alıntının anlatıyı ve tarihle ilişkilendirmeyi desteklediğini ayrıca incelemelidir.
- Tarayıcı verileri silinebilir ve saklama kapasitesi tarayıcıya bağlıdır. Yedeklerin saklanması öğrenciye aittir.

## Gerekli bilgiler

Yok.
