import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const site = new URL('../docs/', import.meta.url);
const kod = readFileSync(new URL('sw.js', site), 'utf8');

function kur(okuma) {
  const olaylar = new Map();
  const eklenenler = [];
  const silinenler = [];
  const yazilanlar = [];
  const aranilanlar = [];
  const onbellek = {
    addAll: yollar => eklenenler.push(...yollar),
    put: istek => yazilanlar.push(istek.url),
    match: (istek, secenek) => {
      aranilanlar.push(secenek.ignoreSearch);
      return new Response('önbellek');
    }
  };
  const acilanlar = [];
  const caches = {
    open: ad => { acilanlar.push(ad); return Promise.resolve(onbellek); },
    keys: async () => ['yazim-sureci-gunlugu-v8', 'yazim-sureci-gunlugu-v7', 'yazim-sureci-gunlugu-v6', 'yazim-sureci-gunlugu-v5', 'yazim-sureci-gunlugu-v4', 'yazim-sureci-gunlugu-v2', 'yazim-sureci-gunlugu-v0', 'diger'],
    delete: ad => silinenler.push(ad)
  };
  const self = { addEventListener: (ad, fn) => olaylar.set(ad, fn),
    clients: { claim() {} }, location: { origin: 'https://example.test' } };
  runInNewContext(kod, { self, caches, fetch: okuma, URL, Response });
  function tetikle(ad, istek) {
    let sonuc;
    const ata = deger => { sonuc = deger; };
    olaylar.get(ad)({ request: istek, waitUntil: ata, respondWith: ata });
    return sonuc;
  }
  return { tetikle, eklenenler, silinenler, yazilanlar, aranilanlar, acilanlar };
}

test('install listesinde tüm site dosyaları bulunur, activate yalnız eski site önbelleğini siler', async () => {
  const sw = kur();
  await sw.tetikle('install');
  assert.deepEqual(sw.acilanlar, ['yazim-sureci-gunlugu-v8']);
  const beklenen = ['./', './index.html', './style.css', './app.js', './sw.js', './.nojekyll',
    './lib/metin.js', './lib/fark.js', './lib/gunluk.js', './lib/rapor.js', './lib/claude.js', './lib/ornek.js',
    './lib/rubrik.js', './lib/koc.js', './lib/koc-claude.js', './lib/tartisma.js', './lib/karne.js', './lib/karne-claude.js', './lib/yonerge.js', './lib/yonerge-claude.js',
    './manifest.webmanifest', './ikon.svg', './ikon-192.png', './ikon-512.png'];
  assert.deepEqual(sw.eklenenler.sort(), beklenen.sort());
  for (const dosya of sw.eklenenler) assert.ok(existsSync(new URL(dosya, site)), dosya);
  await sw.tetikle('activate');
  assert.deepEqual(sw.silinenler, ['yazim-sureci-gunlugu-v7', 'yazim-sureci-gunlugu-v6', 'yazim-sureci-gunlugu-v5', 'yazim-sureci-gunlugu-v4', 'yazim-sureci-gunlugu-v2', 'yazim-sureci-gunlugu-v0']);
});

test('ağ önceliklidir, çevrimdışı sorgu yok sayılır, dış origin ve POST atlanır', async () => {
  let cevrimdisi = false;
  const sw = kur(async () => {
    if (cevrimdisi) throw new Error('offline');
    return new Response('ağ');
  });
  const istek = { url: 'https://example.test/docs/?x=1', method: 'GET' };
  assert.equal(await (await sw.tetikle('fetch', istek)).text(), 'ağ');
  assert.deepEqual(sw.yazilanlar, [istek.url]);
  cevrimdisi = true;
  assert.equal(await (await sw.tetikle('fetch', istek)).text(), 'önbellek');
  assert.deepEqual(sw.aranilanlar, [true]);
  assert.equal(sw.tetikle('fetch', { ...istek, method: 'POST' }), undefined);
  assert.equal(sw.tetikle('fetch', { ...istek, url: 'https://other.test/' }), undefined);
});
