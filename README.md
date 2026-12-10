# Yazım Süreci Günlüğü

Öğrencilerin düşünce ve taslak gelişimini, kaynak notlarını, geri bildirimlerini ve ders kurallarının izin verdiği yapay zekâ kullanımını belgeleyen statik bir araç. Öğrenci süreç raporunu hocasıyla paylaşabilir. Araç tespitten kaçmak için tasarlanmamıştır. [Dersin YZ kuralları ve beyan rehberi](https://oguzhankaygin.github.io/ders-yz-rehberi/)

[Tarayıcıda kullan](https://oguzhankaygin.github.io/yazim-sureci-gunlugu/)

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsin; bir kez açıldıktan sonra internetsiz de çalışır.

## Kullanım yolları

1. **Çevrimdışı günlük ve rapor.** Proje aç, taslak ve diğer günlük kayıtlarını ekle. Ardışık taslakları karşılaştır, sözcük sayısı gelişimini incele ve raporu Markdown olarak indir veya yazdır. Sayfa bir kez açılıp önbelleğe alındıktan sonra internet olmadan çalışır.
2. **Claude’da aç.** Paylaşmak istediğin taslak alıntılarını seç ve hazırlanan istemi kendi ücretsiz Claude hesabına yapıştır. İstem kronolojiyi, fark istatistiklerini ve seçtiğin kısa alıntıları içerir. Panoya kopyalama başarısız olursa istemi elle kopyala. İstem 60.000 karakterle sınırlıdır.
3. **Claude’un yanıtını yapıştır.** Gelen JSON’u doğrulat ve süreç anlatısını incele. Geçersiz ISO tarihi veya günlükte birebir bulunmayan kanıt alıntısı içeren aşamalar atılır. Yanıt 100.000 karakterle sınırlıdır.
4. **Sokratik yazma koçu.** Bir taslak seç, çevrimdışı sorularla metnini gözden geçir ve öz değerlendirmeni kaydet. İstersen aynı taslakla Claude’da koçluk sohbeti aç ve doğrulanan geri bildirimi günlüğüne ekle.

## Ödev yönergesi

1. Etkin projede **Ödev yönergesi** paneline Türkçe veya İngilizce yönergeyi yapıştır, UTF-8 kodlu bir `.txt` dosyası aç ya da kurgusal örneği yükle. **Gereksinimleri çıkar** ile en çok 100.000 karakteri incele. Her maddenin altındaki **Yönergedeki ifade** ayrıntısını açarak kaynağını gör. Maddeleri işaretleyebilir, silebilir veya elle ekleyebilirsin. Metni değiştirirsen gereksinimleri yeniden çıkar.
2. **Ara hedefler**, projenin teslim tarihine göre hazırlanır. Yönergede farklı bir tarih bulunursa panelde uyarı görünür. Plan, süre elverdiğinde teslimi bir gün öncesine koyar. **Takvimi indir (.ics)** ile hedefleri takvim uygulamana tüm gün etkinlikleri olarak aktar.
3. Günlüğe taslağını kaydet ve **Son taslağı kontrol et** düğmesini kullan. İstersen ayrı bir başlıkla başlayan kaynakça bölümünü sözcük sayımından çıkar. Kaynak sayısı, metin içi atıflardan ve kaynakça satırlarından yaklaşık olarak hesaplanır. Sonuçları asıl yönergeyle karşılaştır.
4. İstersen **Claude’da aç** ile ek gereksinim arayan istemi kopyala. İstemde yalnızca yönergenin en çok 60.000 karakterlik isteme sığan başlangıcı paylaşılır. Claude’dan gelen JSON’u geri yapıştırdığında yönergeyle eşleşen alıntıları olan maddeler **Claude önerisi** etiketiyle listeye eklenir.

Yönerge metni, liste ve işaretler projeye bağlıdır. Tarayıcıda kalıcı saklama izne bağlıdır. JSON yedeği yönergeyi içerir ve eski yedekler açılmaya devam eder. Süreç raporu, liste varsa toplam ve işaretli madde sayısını gösterir.

Çözümleyici yaygın ifade kalıplarını tanır. Belirsiz gereksinimleri ve yılı yazılmamış teslim tarihlerini elle doğrula. Düz metinden sayfa düzeni, dosya biçimi, atıf stiline uygunluk veya kaynakların akademik niteliği doğrulanamaz. Bölüm denetimi, ayrı satırdaki başlıkları arar.

## YZ öğrenme karnesi

1. Bir **YZ etkileşimi** kaydet ve **YZ öğrenme karnesi** bölümünden seç. Çevrimdışı kontrol kartında ne anladığını en az bir cümleyle açıkla, yanıtı nasıl doğruladığını ve aynı işi YZ olmadan yapıp yapamayacağını belirt. Kaynağı kontrol ettiysen adını veya bağlantısını yaz. **Kontrol kartını kaydet** ile yanıtlarını YZ etkileşiminin yanında sakla. Örnek günlükte iki YZ etkileşimi ve bir benzerlik uyarısı hazır gelir.
2. Proje özeti, tüm YZ etkileşimleri içinde kendi sözlerinle açıklanan ve doğrulandığını belirttiğin kayıtların oranını, öz değerlendirme dağılımını ve isteklerin yaklaşık kullanım türünü gösterir. Özet Markdown ve yazdırılan süreç raporuna girer. Kontrol kartlarının metni ve mini sınav cevapların JSON yedeğinde saklanır.
3. İstersen **Claude ile mini sınav** bölümünden seçili isteği, YZ yanıtını ve kendi açıklamanı içeren istemi hazırla. Pano kullanılamazsa metin alanından kopyala. Claude’un JSON yanıtını (en çok 100.000 karakter) geri yapıştır. Açıklamanda geçmeyen geri bildirim alıntıları ve geçersiz öğeler ayrı ayrı elenir. Kendi örneğini verme, bir iddianın kaynağını sorgulama ve kavram yanılgısını yoklama sorularına cevap yazıp kontrol kartıyla birlikte kaydet.

Benzerlik kontrolü, açıklamandaki ardışık dört sözcüklük dizileri ve en uzun ortak diziyi kayıtlı YZ metniyle karşılaştırır. Yüksek benzerlik görülen kartlar kendi sözleriyle açıklanan kayıtların oranına katılmaz. Bu ölçüm bir not ya da yazarlık kanıtı değildir. Doğrulama oranı kendi beyanına dayanır. Kullanım türleri sözlük kurallarıyla tahmin edilir; belirsiz istekler **Diğer** sayılır. Claude’dan dönen geri bildirimde alıntının geçtiği kontrol edilir. Geri bildirimin doğruluğunu ayrıca değerlendir.

## Sokratik yazma koçu

Koç, yazma kararlarını senin vermen ve kendi cümlelerini geliştirmen için soru sorar. Çevrimdışı çalışırken paragraf ve cümle uzunluğu gibi göstergeleri gözlemler. Rubrikte ana fikir, yapı, kanıt, akıl yürütme ve dil için dört düzey vardır. Seçili taslağı her ölçütte 1–4 arasında puanla. Kaydettiğin öz değerlendirmede en düşük iki ölçüt ve taslaktaki gözlemler, öne çıkan soruları belirler.

Öğrenme deneyi için önce ilk taslağını puanla. Koçun sorularına kendi yanıtlarını ver, metnini düzenle ve **yeni bir taslak** olarak kaydet. Yeni taslağı aynı rubrikle puanla. Deney, taslak sırasına göre puanladığın ilk ve son taslağın ölçütlerini, 5–20 arasındaki toplam puanını ve sözcük sayısını karşılaştırır. Örnek günlükte iki hazır öz değerlendirme vardır. Rubrik puanları Markdown süreç raporunda da görünür.

**Koç talimatını kopyala** düğmesi, Claude Projects’te saklayabileceğin Türkçe talimatı verir. **Bu taslakla Claude’da aç** düğmesi, seçtiğin taslak metnini, rubriği ve varsa öz değerlendirmeni içeren bir istem hazırlar. İstem 60.000 karaktere sığacak şekilde gerekirse taslağın başıyla sınırlandırılır. Sohbet bitince Claude’dan “JSON raporu” iste ve raporu koç bölümüne yapıştır. Claude’un puanlarıyla kendi puanlarını karşılaştırabilirsin. İki veya daha fazla puanlık farklar vurgulanır.

İçe aktarma, gözlemleri taslaktaki alıntılarıyla doğrular. Eşleşmeyen gözlem atılır. Bir sorunun alıntısı eşleşmezse soru korunur ve alıntı kaldırılır. Taslakta bulunmayan, tırnak içinde en az sekiz sözcüklük parçalar içeren sorular, gözlemler veya sonraki adımlar ayrı sayılıp atılır. 400 karakteri aşan soru ve gözlemler de atılır. **Günlüğe geri bildirim olarak ekle** ile doğrulanan soruları ve gözlemleri süreç raporuna alabilirsin.

## Tartışma masası

1. Bir taslak seç, tartışmanın konusunu ve tek cümlelik tezini yaz. Öğretim üyesi, öğrenci, etik uzmanı ve teknoloji savunucusu hazır gelir. **Rolleri düzenle** menüsünden rollerin adını ve bakış açısını değiştir, rol ekle veya kaldır. Bir tartışmada en çok altı rol bulunabilir.
2. Rol kartlarını aç ve soruların altına kendi yanıtlarını veya çürütmelerini yaz. Çevrimdışı sorular, paydaşların tipik itirazlarıyla birlikte karşı görüş, kanıt, kesin genelleme ve tanımı belirsiz kavramlara ilişkin taslak işaretlerinden yararlanır. Bu işaretler, bir karşı görüşün gerçekten ele alındığını veya bir iddianın kanıtlandığını doğrulamaz.
3. Daha fazla itiraz için **Claude’da aç** ile istemi hazırla ve Claude’a yapıştır. Panoya erişilemezse istemi metin alanından elle kopyala. İstem 60.000 karaktere sığacak biçimde gerekirse taslağın başlangıcını alır. Claude’un JSON yanıtını (en çok 100.000 karakter) geri yapıştır. Tanımlı rollerden en çok üçer itiraz gösterilir. Boşluk ve tırnak farkları ile üç noktalı kısaltmalar alıntı eşleşmesini engellemez. Eşleşmeyen alıntı kaldırılır ve itiraz işaretlenir. Taslakta geçmeyen, tırnak içinde sekiz veya daha fazla sözcüklük yeniden yazım önerileri atılır.
4. **Günlüğe ekle** ile itirazları ve yazdığın yanıtları süreç raporuna giren bir geri bildirim kaydı olarak sakla. **Tartışma özetini indir (.md)** ile kayıt oluşturmadan bir Markdown kopyası alabilirsin.

Tartışma çalışma alanı açık sekmede taslak başına tutulur. Sayfayı yenilemeden veya taslağı düzenlemeden önce çalışmanı günlüğe ekleyebilir ya da indirebilirsin. Konu, tez veya roller değiştiğinde önceki Claude itirazları çalışma alanından kaldırılır.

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
