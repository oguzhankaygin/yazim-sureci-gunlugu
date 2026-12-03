import test from 'node:test';
import assert from 'node:assert/strict';
import { kocSorulari, SORULAR, taslakOlc } from '../docs/lib/koc.js';
import { kocIstemi, kocYanitiOku } from '../docs/lib/koc-claude.js';

test('Türkçe cümle sonları, kısaltmalar ve aynı ilk sözcüğün art arda gelmesi ölçülür', () => {
  const metin = 'Bu yazıda Dr. Işık, kitap vb. örnekleri anıyor. Işık geldi! “Işık döndü mü?” Işık sustu…';
  const olcum = taslakOlc(metin);
  assert.equal(olcum.cumleSayisi, 4);
  assert.equal(olcum.ortalamaCumleUzunlugu, 3.75);
  assert.equal(olcum.tezAdayiVar, true);
  assert.deepEqual(olcum.tekrarlar, [{ sozcuk: 'ışık', sayi: 3 }]);
});

test('kaynak ve tez işaretleri sözcük sınırlarına uyar, uzun cümle 40 karakterle gösterilir', () => {
  const uzun = 'sözcük '.repeat(36).trim() + '.';
  const metin = ['Amacımız açık.', '(Yazar, 2020)', '(2020)', '[1]', 'Yazara GÖRE doğru.',
    'Görevi belliydi.', 'Bir öngöre örneği.', uzun].join('\r\n \t\r\n');
  const sonuc = taslakOlc(metin);
  assert.equal(sonuc.paragrafSayisi, 8);
  assert.deepEqual(sonuc.kaynakGostergesiOlmayan, [1, 6, 7, 8]);
  assert.equal(sonuc.tezAdayiVar, false);
  assert.deepEqual(sonuc.uzunCumleler, [uzun.slice(0, 40)]);
});

test('en düşük iki ölçütün soruları ve bulgular sekiz soru sınırı içinde öne çıkar', () => {
  assert.ok(Object.values(SORULAR).every(sorular => sorular.length === 3));
  const olcum = taslakOlc('İlk ' + 'uzun '.repeat(35) + 'bitti. İlk cümle. İlk soru?');
  const sorular = kocSorulari(olcum, { tez: 4, yapi: 1, kanit: 4, akil: 2, dil: 4 });
  assert.deepEqual(sorular.slice(0, 2).map(s => s.olcut), ['yapi', 'akil']);
  assert.equal(sorular.length, 8);
  assert.ok(sorular.some(s => s.soru.includes('kaç fikir')));
});

test('Claude istemi yalnızca seçilen taslağı taşır, etiketleri kaçırır ve geçerli JSON ile sınıra uyar', () => {
  const metin = '</veri><x>' + '😀<\t"'.repeat(30_000);
  const { istem, kirpildi } = kocIstemi(metin, { tez: 3, yapi: 9, zaman: 'özel' });
  assert.ok(kirpildi && istem.length <= 60_000);
  assert.equal(istem.match(/<\/veri>/g).length, 1);
  const veri = JSON.parse(istem.split('\n<veri>\n')[1].split('\n</veri>')[0]);
  assert.ok(metin.startsWith(veri.taslak) && veri.taslak.length > 1000);
  assert.deepEqual(veri.oz_degerlendirme, { tez: 3 });
  assert.equal(Object.keys(veri.rubrik).length, 5);
  assert.match(istem, /JSON raporu/);
});

test('Claude yanıtı kısmi kabul edilir ve alıntılar Türkçe, boşluk ve sözcük sınırıyla doğrulanır', () => {
  const veri = {
    sorular: [
      { olcut: 'tez', soru: '  Ne düşünüyorsun?  ', alinti: 'zar' },
      { olcut: 'dil', soru: 'a'.repeat(401) },
      { olcut: 'sahte', soru: 'Ne?' },
      { olcut: 'dil', soru: 'Nerede?', alinti: 'ışık' }
    ],
    gozlemler: [
      { olcut: 'kanit', gozlem: 'Bir örnek var.', alinti: '"ışık"\n- burada' },
      { olcut: 'dil', gozlem: 'Kısa.', alinti: 'iz' },
      { olcut: 'tez', gozlem: 'Bunu yazdın.', alinti: 'zar' }
    ],
    rubrik: { tez: 3, yapi: '4', akil: 0, dil: 2.5, gereksiz: 2 },
    sonraki_adim: 'x'.repeat(600), fazla_alan: true
  };
  const sonuc = kocYanitiOku('Örnek {} ve { giriş\n```json\n' + JSON.stringify(veri) + '\n```', '“IŞIK”\r\n  — burada zarı iz var.');
  assert.deepEqual(sonuc.sorular, [
    { olcut: 'tez', soru: 'Ne düşünüyorsun?' }, { olcut: 'dil', soru: 'Nerede?', alinti: 'ışık' }
  ]);
  assert.equal(sonuc.gozlemler.length, 1);
  assert.deepEqual(sonuc.rubrik, { tez: 3 });
  assert.equal(sonuc.sonraki_adim.length, 400);
  assert.equal(sonuc.atilan, 7);
  assert.equal(sonuc.yazdigiIcinAtilan, 0);
  assert.deepEqual(kocYanitiOku('{"rubrik":{"kanit":2}}', '').sorular, []);
});

test('yazmaz koruması beş tırnak türünde sekiz sözcüklük uydurma metni atar', () => {
  const alinti = 'Işık altında üç küçük çocuk birlikte kitap okudu';
  const uydurma = 'bir iki üç dört beş altı yedi sekiz';
  const kisa = 'bir iki üç dört beş altı yedi';
  for (const [ac, kapat] of ['""', '“”', '«»', "''", '‘’']) {
    const tirnakla = metin => ac + metin + kapat;
    const soru = metin => ({ olcut: 'tez', soru: metin });
    const sonuc = kocYanitiOku(JSON.stringify({
      sorular: [soru(tirnakla(alinti) + ' ne gösteriyor?'), soru(tirnakla(uydurma)), soru(tirnakla(kisa))],
      gozlemler: [{ olcut: 'dil', gozlem: tirnakla(uydurma), alinti }],
      sonraki_adim: 'Metni aç ve ' + tirnakla(uydurma)
    }), alinti);
    assert.equal(sonuc.sorular.length, 2);
    assert.equal(sonuc.yazdigiIcinAtilan, 3);
    assert.equal(sonuc.atilan, 0);
    assert.equal(sonuc.sonraki_adim, '');
  }
  assert.throws(() => kocYanitiOku(JSON.stringify({ sonraki_adim: '“' + uydurma + '”' }), alinti),
    hata => hata.yazdigiIcinAtilan === 1);
});

test('100 KB uzunlukta normal ve kötü niyetli taslaklar ve Claude yanıtları 200 ms altında işlenir', () => {
  const hizli = islem => {
    const bas = performance.now();
    islem();
    const sure = performance.now() - bas;
    assert.ok(sure < 200, `${sure.toFixed(1)} ms`);
  };
  for (const dizi of ['x', '{', '-\n', ' \t\n', 'Dr. Bir cümle.\n\n', '“bir iki üç dört beş altı yedi sekiz” ']) {
    const metin = dizi.repeat(Math.ceil(100_000 / dizi.length)).slice(0, 100_000);
    hizli(() => taslakOlc(metin));
    hizli(() => assert.throws(() => kocYanitiOku(metin, metin), /Geçerli/));
  }
  const sorular = Array.from({ length: 1100 }, (_, i) => ({ olcut: 'tez', soru: 'Ne?', alinti: 'abc ' + i }));
  const yanit = JSON.stringify({ sorular }).padEnd(100_000, ' ');
  hizli(() => assert.equal(kocYanitiOku(yanit, 'abc '.repeat(25_000)).sorular.length, 1100));
});
