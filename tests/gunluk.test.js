import test from 'node:test';
import assert from 'node:assert/strict';
import { kayitYaz, projeBilgisi, yedekOku, yedekYaz } from '../docs/lib/gunluk.js';
import { markdownRapor, raporOlustur } from '../docs/lib/rapor.js';
import { ornekProje } from '../docs/lib/ornek.js';

test('düzenleme özgün damgayı korur, yeni düzenleme damgası yedeğe girer', () => {
  const ilk = kayitYaz('taslak', { metin: 'İlk' }, null, '2026-05-01T00:00:00.000Z');
  const son = kayitYaz('taslak', { metin: 'Son' }, ilk, '2026-05-02T00:00:00.000Z');
  assert.equal(son.zaman, ilk.zaman);
  assert.equal(son.duzenlendi, '2026-05-02T00:00:00.000Z');
  const projeler = [{ ...projeBilgisi('Ödev', 'Ders', '2026-05-03'), kayitlar: [son], rubrik: {} }, ornekProje()];
  assert.deepEqual(yedekOku(yedekYaz(projeler)), projeler);
});

test('eksik alan, kayıt türü, geçersiz gün ve sahte zaman damgası reddedilir', () => {
  assert.throws(() => kayitYaz('taslak', { metin: ' ' }));
  assert.throws(() => kayitYaz('toString', {}));
  assert.throws(() => kayitYaz('kaynak', { kaynak: 'Kitap' }));
  assert.throws(() => projeBilgisi('Ödev', 'Ders', '2026-02-29'));
  assert.throws(() => yedekOku('{"surum":2,"projeler":[]}'));
  const proje = ornekProje();
  proje.kayitlar[0].zaman = '2026-02-30T00:00:00.000Z';
  assert.throws(() => yedekOku(yedekYaz([proje])), /zaman damgası/);
});

test('örnek proje kronolojisi, YZ izi, kaynaklar ve Markdown tutarlı', () => {
  const proje = ornekProje();
  proje.baslik = '<script> [başlık]';
  proje.kayitlar.reverse();
  const rapor = raporOlustur(proje);
  assert.equal(rapor.taslaklar.length, 3);
  assert.equal(rapor.yz.length, 1);
  assert.equal(rapor.yz[0].oran, 1);
  assert.equal(rapor.kaynaklar.length, 2);
  assert.ok(rapor.ilk < rapor.son);
  const md = markdownRapor(proje, rapor);
  assert.ok(md.includes('\\<script\\>'));
  assert.doesNotMatch(md, /<script>/);
  assert.match(md, /Taslak 3/);
});

test('YZ metninin önceki bir taslakta geçmesi katkı izine eklenmez', () => {
  const proje = ornekProje();
  const yz = proje.kayitlar.find(k => k.tur === 'yz');
  const taslaklar = proje.kayitlar.filter(k => k.tur === 'taslak');
  taslaklar[0].alanlar.metin = yz.alanlar.alinti;
  taslaklar[1].alanlar.metin = 'Farklı metin.';
  assert.equal(raporOlustur(proje).yz[0].oran, 0);
});


test('YZ etkileşimi eklenen çıktı olmadan da kaydedilebilir', () => {
  const alanlar = { arac: 'Claude', istek: 'Tanımı açıkla', yanit: 'Bir örnek verdi', kullanim: 'Açıklama' };
  assert.equal(kayitYaz('yz', alanlar).alanlar.alinti, '');
  assert.throws(() => kayitYaz('yz', { ...alanlar, alinti: 123 }));
});

test('Markdown raporu apostrofu korur, özel karakterleri ve yalnız tablo içindeki dikey çizgiyi kaçırır', () => {
  const proje = ornekProje();
  proje.baslik = "Ali'nin *notu* | taslak";
  const yz = proje.kayitlar.find(k => k.tur === 'yz');
  yz.alanlar.istek = "Ali'nin [notu] | örnek";
  const md = markdownRapor(proje, raporOlustur(proje));
  assert.equal(md.split('\n')[0], "# Ali'nin \\*notu\\* | taslak");
  assert.ok(md.includes("| Ali'nin \\[notu\\] \\| örnek |"));
});
