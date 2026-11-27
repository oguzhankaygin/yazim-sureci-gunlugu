import test from 'node:test';
import assert from 'node:assert/strict';
import { fark } from '../docs/lib/fark.js';
import { korunanOran, sozcukSayisi } from '../docs/lib/metin.js';

test('sözcük farkı ekleme ve silmeyi ayırır, metinleri yeniden kurabilir', () => {
  const eski = 'Bir kedi vardı.\n\nİkinci paragraf aynı.';
  const yeni = 'Bir köpek ve kuş vardı.\n\nİkinci paragraf aynı.';
  const sonuc = fark(eski, yeni);
  assert.equal(sonuc.duzey, 'sözcük');
  assert.equal(sonuc.eklenen, 3);
  assert.equal(sonuc.silinen, 1);
  assert.equal(sonuc.degisenParagrafOrani, 0.5);
  assert.equal(sonuc.parcalar.filter(p => p.tur !== 'ekle').map(p => p.metin).join(''), eski);
  assert.equal(sonuc.parcalar.filter(p => p.tur !== 'sil').map(p => p.metin).join(''), yeni);
});

test('noktalama ve boşluk değişikliği sözcük ekleme ve silme sayılmaz', () => {
  const sonuc = fark('Işık  altında!', 'Işık, altında.');
  assert.equal(sonuc.eklenen, 0);
  assert.equal(sonuc.silinen, 0);
  assert.equal(fark('', '').degisenParagrafOrani, 0);
  assert.equal(fark('bir', 'bir\n\niki').degisenParagrafOrani, 0.5);
  assert.equal(fark('bir\n\nik i', 'bir\n\nik i').degisenParagrafOrani, 0);
});

test('50 bin sözcükte paragraf düzeyi, ortak paragrafı korur', () => {
  const ortak = 'ortak '.repeat(25_000).trim();
  const eski = ortak + '\n\n' + 'eski '.repeat(25_000);
  const yeni = ortak + '\n\n' + 'yeni '.repeat(25_000);
  assert.equal(sozcukSayisi(eski), 50_000);
  const sonuc = fark(eski, yeni);
  assert.equal(sonuc.duzey, 'paragraf');
  assert.equal(sonuc.eklenen, 25_000);
  assert.equal(sonuc.silinen, 25_000);
  assert.equal(sonuc.degisenParagrafOrani, 0.5);
});

test('Türkçe sekizliler noktalama ve büyük harfleri normalize eder', () => {
  const kaynak = 'IŞIK İLE üç dört beş altı yedi sekiz dokuz';
  assert.equal(korunanOran(kaynak, ['ışık, ile üç dört beş altı yedi sekiz']), 0.5);
  assert.equal(korunanOran(kaynak, ['ışık ile üç dört beş altı yedi sekiz', 'ile üç dört beş altı yedi sekiz dokuz']), 1);
  assert.equal(korunanOran(kaynak, ['isik ile üç dört beş altı yedi sekiz']), 0);
  assert.equal(korunanOran(kaynak, ['ışık ile üç dört X beş altı yedi sekiz dokuz']), 0);
  assert.equal(korunanOran(kaynak, []), null);
  assert.equal(korunanOran('bir iki üç dört beş altı yedi', [kaynak]), null);
});

test('paragraf LCS sınırı aşılınca ortak paragraflar tekrar sayılarıyla yaklaşık hesaplanır', () => {
  const eski = ['tekrar', ...Array(1097).fill('ortak'), 'tekrar', 'son'];
  const yeni = ['ortak', ...Array(1097).fill('ortak'), 'tekrar', 'yeni'];
  const sonuc = fark(eski.join('\n\n'), yeni.join('\n\n'));
  assert.equal(sonuc.paragrafYaklasik, true);
  assert.equal(sonuc.degisenParagrafOrani, 2 / 1100);
});
