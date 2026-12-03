import test from 'node:test';
import assert from 'node:assert/strict';
import { yedekOku, yedekYaz } from '../docs/lib/gunluk.js';
import { ornekProje } from '../docs/lib/ornek.js';
import { rubrikGelisim, RUBRIK } from '../docs/lib/rubrik.js';
import { markdownRapor, raporOlustur } from '../docs/lib/rapor.js';

test('eski yedekler boş rubrikle açılır ve geçersiz değerlendirmeler tek tek atılır', () => {
  const proje = ornekProje();
  const { rubrik, ...eski } = proje;
  assert.deepEqual(yedekOku(yedekYaz([eski]))[0], { ...eski, rubrik: {} });
  const [ilk, orta, son] = raporOlustur(proje).taslaklar.map(t => t.zaman);
  const diger = proje.kayitlar[0].zaman;
  const gecerli = rubrik[ilk];
  proje.rubrik = {
    [ilk]: gecerli,
    [orta]: { ...gecerli, tez: 5 },
    [son]: { ...gecerli, bilinmeyen: 1 },
    [diger]: gecerli,
    '2026-05-03T00:00:00.000Z': gecerli
  };
  assert.deepEqual(yedekOku(yedekYaz([proje]))[0].rubrik, { [ilk]: gecerli });
});

test('deney taslak zamanına göre ilk ve son puanı, toplamı ve sözcük farkını gösterir', () => {
  const proje = ornekProje();
  proje.kayitlar.reverse();
  const rapor = raporOlustur(proje);
  const gelisim = rubrikGelisim(rapor.taslaklar, proje.rubrik);
  assert.ok(Object.values(RUBRIK).every(olcut => olcut.duzeyler.length === 4));
  assert.equal(gelisim.ilk.no, 1);
  assert.equal(gelisim.son.no, 3);
  assert.deepEqual(gelisim.satirlar[0], ['Ana fikir/tez', 2, 3, 1]);
  assert.deepEqual(gelisim.satirlar.at(-2), ['Toplam (5–20)', 9, 14, 5]);
  assert.equal(gelisim.satirlar.at(-1)[3], gelisim.son.sozcuk - gelisim.ilk.sozcuk);
  assert.match(markdownRapor(proje, rapor), /## Rubrik gelişimi\n\n\| Ölçüt \| Taslak 1 \| Taslak 3 \| Fark \|/);
  delete proje.rubrik[gelisim.son.zaman];
  assert.match(markdownRapor(proje, rapor), /\| Toplam \(5–20\) \| 9 \| — \| — \|/);
  proje.rubrik = {};
  assert.doesNotMatch(markdownRapor(proje, rapor), /Rubrik gelişimi/);
});

test('koç geri bildiriminin tamamı Markdown süreç raporuna güvenli biçimde girer', () => {
  const proje = ornekProje();
  const metin = 'Soru · ' + 'sözcük '.repeat(25) + '<son>';
  proje.kayitlar.push({
    tur: 'geribildirim',
    zaman: '2026-05-20T00:00:00.000Z',
    alanlar: { kisi: 'Claude (Sokratik koç)', metin }
  });
  const rapor = markdownRapor(proje, raporOlustur(proje));
  assert.match(rapor, /## Sokratik koç geri bildirimleri/);
  assert.ok(rapor.includes(metin.replace('<son>', '\\<son\\>')));
});
