import { sozcukSayisi, tarihGecerli } from './metin.js';

export const YONERGE_SINIRI = 100_000;
export const YONERGE_TURLERI = {
  sozcuk: 'Sözcük sınırı', sayfa: 'Sayfa sınırı', 'kaynak-sayisi': 'Kaynak sayısı',
  'atif-stili': 'Atıf stili', bicim: 'Biçim', dosya: 'Dosya', bolumler: 'Bölümler',
  'teslim-yeri': 'Teslim yeri', 'tarih-saat': 'Teslim tarihi / saati',
  grup: 'Çalışma biçimi', 'yz-kurali': 'YZ kuralı', diger: 'Diğer'
};

const kucult = metin => metin.normalize('NFC').toLocaleLowerCase('tr');
const duzelt = metin => metin.trim().replace(/\s+/gu, ' ');
const kisalt = (metin, sinir) => metin.length > sinir ? metin.slice(0, sinir - 1).replace(/[\uD800-\uDBFF]$/, '') + '…' : metin;
const sinir = kaynak => new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])(?:' + kaynak.replace(/i|ı/g, harf => harf === 'i' ? '[iİ]' : '[ıI]') + ')(?![\\p{L}\\p{M}\\p{N}_])', 'giu');
const sayi = '(\\d{1,3}(?:[., ]\\d{3}){1,3}|\\d{1,9})';
const ust = 'en fazla|en çok|azami|maximum(?: of)?|at most|no more than|up to';
const alt = 'en az|asgari|minimum(?: of)?|at least|no fewer than';
const sinirDeseni = birim => sinir(
  '(?:(' + ust + '|' + alt + '|between)\\s{1,8})?' + sayi +
  '(?:\\s{0,8}(?:[-–—]|ile|to|and)\\s{0,8}' + sayi + ')?\\s{0,8}(?:' + birim + ')' +
  '(?:\\s{1,8}(geçmemeli(?:dir)?|aşmamalı(?:dır)?|geçemez|aşamaz|max(?:imum)?|min(?:imum)?|or fewer|or less|or more))?'
);
const olculer = {
  sozcuk: sinirDeseni('kelime(?:yi|lik|den)?|sözcük(?:lük|ten)?|sözcüğü|words?'),
  sayfa: sinirDeseni('sayfa(?:yı|lık|dan)?|pages?'),
  'kaynak-sayisi': sinirDeseni('(?:(?:akademik|bilimsel|güvenilir|academic|scholarly|peer-reviewed|credible)\\s{1,8}){0,3}(?:kaynak(?:tan|lık)?|sources?|references?)')
};
const toleransDeseni = /(?:±|\+\s{0,4}\/\s{0,4}-)\s{0,8}(%\s{0,4}\d{1,3}(?!\d)|\d{1,3}\s{0,4}%)/gu;
const sayiya = metin => Number(metin.replace(/[., ]/g, ''));
const desenler = {
  'atif-stili': sinir('APA(?:\\s{1,4}7(?:th)?)?|MLA|Chicago(?:\\s{1,4}(?:style|Manual of Style))?|IEEE|Harvard(?:\\s{1,4}(?:style|referencing))?'),
  bicim: sinir([
    '(?:times new roman|arial|calibri|cambria|georgia|verdana)(?:\\s{0,4},?\\s{0,4}\\d{1,2}\\s{0,4}(?:punto|pt))?',
    '\\d{1,2}\\s{0,4}(?:punto|pt)(?:\\s{1,4}(?:times new roman|arial|calibri|cambria|georgia|verdana))?',
    '(?:\\d{1,2}(?:[.,]\\d{1,2})?|single|double|tek|çift)\\s{0,4}(?:satır aralığı|line spacing|spaced)',
    '(?:satır aralığı|line spacing)\\s{0,4}:?\\s{0,4}[\\d.,]{1,5}',
    '\\d{1,2}(?:[.,]\\d{1,2})?\\s{0,4}(?:cm|mm|inç|inch(?:es)?)\\s{0,4}(?:kenar boşluğu|margins?)',
    '(?:kenar boşluğu|margins?)\\s{0,4}:?\\s{0,4}\\d{1,2}(?:[.,]\\d{1,2})?\\s{0,4}(?:cm|mm|inç|inch(?:es)?)'
  ].join('|')),
  dosya: sinir([
    '(?:\\.?docx|\\.?pdf)(?:\\s{1,4}(?:veya|ya da|or|ve|and)\\s{1,4}(?:\\.?docx|\\.?pdf))?',
    '(?:dosya adı(?: kalıbı)?|file ?name(?: pattern)?)\\s{0,4}[:=]\\s{0,4}[^;,\\n]{1,120}'
  ].join('|')),
  'teslim-yeri': sinir('moodle|uzem|turnitin|e[- ]?posta(?:yla|ya| ile)?|e-?mail|[\\w.+-]{1,64}@[\\w.-]{1,64}\\.[a-z]{2,12}'),
  grup: sinir('bireysel(?:\\s{1,4}(?:ödev|çalışma|olarak))?|grup(?:\\s{1,4}(?:ödevi|çalışması|olarak|halinde|hâlinde|ödevidir))|gruplar h[aâ]linde|\\d{1,2} kişilik grup(?:lar(?:da)?)?|individual(?:ly)?|groups? of \\d{1,2}|in groups|group (?:work|assignment|project)'),
  'yz-kurali': sinir('yapay zek[âa](?:nın|yı|ya)?|yz(?:[’\'][\\p{L}]{1,8})?|chatgpt|artificial intelligence|generative ai|ai')
};
const zorunlu = /(?<!\p{L})(?:zorunlu(?:dur)?|mutlaka|required|mandatory|must|shall)(?!\p{L})|(?<!\p{L})(?!(?:karşılaştırmalı|açıklamalı|uygulamalı|aşamalı|tartışmalı|araştırmalı|sözleşmeli)(?!\p{L}))[\p{L}]{2,40}(?:meli|malı)(?:dir|dır|sınız|siniz)?(?!\p{L})/iu;
const bolumDeseni = /(?:^|\b)(?:(?:zorunlu )?bölümler|(?:required )?sections)\s{0,8}:\s{0,8}([^.;]{1,240})|(?:^|\b)(?:include|contain|consist of)(?: the following sections)?\s{0,8}:?\s{1,8}([^.;]{1,240})|([^.;]{1,240}?)\s{1,8}bölüml(?:er[iİ]n[iİ]|er[iİ]|er[iİ]ne|er[iİ]nden)\s{1,8}(?:[iİ]çermel[iİ](?:d[iİ]r)?|yer ver[iİ]lmel[iİ]|bulunmal[ıI]|oluşmal[ıI](?:d[ıI]r)?)/iu;
const teslimIsareti = /teslim|son tarih|\bdue\b|deadline|submit by|submission date/iu;
// Zayıf işaretler yalnızca cümlede açık bir tarih varsa teslim tarihi sayılır ("5 sayfaya kadar" sayılmaz).
const zayifTeslimIsareti = /(?<!\p{L})(?:yükley|yüklen|gönder|upload)\p{L}*|'?[ae] kadar(?!\p{L})/iu;
const aylar = 'ocak şubat mart nisan mayıs haziran temmuz ağustos eylül ekim kasım aralık'.split(' ');
const ingilizceAylar = 'january february march april may june july august september october november december'.split(' ');
const ayDeseni = [...aylar, ...ingilizceAylar].join('|');
const iso = (y, a, g) => [y, String(a).padStart(2, '0'), String(g).padStart(2, '0')].join('-');

function teslimDegeri(cumle) {
  const duz = kucult(cumle);
  const standart = duz.match(/\b\d{4}-\d{2}-\d{2}\b/u);
  const sayisal = duz.match(/\b(\d{1,2})([./])(\d{1,2})\2(\d{4})\b/u);
  const adli = duz.match(new RegExp('\\b(\\d{1,2}) (' + ayDeseni + ') (\\d{4})\\b', 'u'));
  // İngilizce ay adları için ASCII I ile başlayan büyük harfli biçimler de geçerlidir.
  const ayOnce = cumle.toLowerCase().match(new RegExp('\\b(' + ingilizceAylar.join('|') + ') (\\d{1,2}),? (\\d{4})\\b', 'u'));
  const tarih = standart?.[0] ?? (sayisal && iso(sayisal[4], sayisal[3], sayisal[1])) ??
    (adli && iso(adli[3], Math.max(aylar.indexOf(adli[2]), ingilizceAylar.indexOf(adli[2])) + 1, adli[1])) ??
    (ayOnce && iso(ayOnce[3], ingilizceAylar.indexOf(ayOnce[1]) + 1, ayOnce[2]));
  const saat = duz.match(/(?<![\d./-])([01]?\d|2[0-3])[:.]([0-5]\d)(?![\d./-])(?:\s{0,4}([ap])\.?m\.?)?/u);
  if (!tarihGecerli(tarih) && !saat) return;
  let saatDegeri;
  if (saat) {
    const [, s, d, donem] = saat;
    saatDegeri = String(donem ? Number(s) % 12 + (donem === 'p' ? 12 : 0) : Number(s)).padStart(2, '0') + ':' + d;
  }
  const bulunanTarih = tarihGecerli(tarih) && (standart ?? sayisal ?? adli ?? ayOnce);
  const parcalar = [bulunanTarih, saat].filter(Boolean);
  const bas = Math.min(...parcalar.map(m => m.index));
  const son = Math.max(...parcalar.map(m => m.index + m[0].length));
  return {
    deger: { ...(bulunanTarih && { tarih }), ...(saatDegeri && { saat: saatDegeri }) },
    kaynak: cumle.slice(bas, son)
  };
}

function* cumleler(metin) {
  for (const satir of metin.split(/\r\n?|\n/u)) {
    if (!/\p{L}|±|\+/u.test(satir)) continue;
    // Küçük harfle devam eden noktalı sayı ve kısaltmalar korunur.
    for (const parca of duzelt(satir).split(/[!?;](?: |$)|(?<!\b(?:vd|Dr|Mr|Ms|Ö|S))\.(?= \p{Lu}|$)/u)) {
      if (parca.trim()) yield parca.trim();
    }
  }
}

const anahtar = ({ tur, metin, deger }) => tur + ':' + (
  deger === undefined ? kucult(duzelt(metin)).replace(/[.!;]+$/u, '') :
    JSON.stringify(Array.isArray(deger) ? deger.map(kucult).sort() :
      typeof deger === 'string' ? (tur === 'atif-stili' || tur === 'dosya' ? deger.toLowerCase() : kucult(deger)) : deger)
);

export function yonergeBirlestir(ilk, yeni) {
  const varOlan = new Set(ilk.map(anahtar));
  const sonuc = [...ilk];
  for (const oge of yeni) {
    const anahtarDegeri = anahtar(oge);
    if (varOlan.has(anahtarDegeri)) continue;
    varOlan.add(anahtarDegeri);
    sonuc.push(oge);
  }
  const kimlikler = new Set(ilk.map(oge => oge.id));
  let sira = 1;
  return sonuc.map((oge, i) => {
    if (i < ilk.length) return oge;
    while (kimlikler.has('y' + sira)) sira++;
    return { ...oge, id: 'y' + sira++ };
  });
}

export function yonergeUyarilari(gereksinimler, teslimIso) {
  const uyarilar = new Set();
  for (const { tur, deger } of gereksinimler) {
    if (tur === 'sozcuk' && deger?.tolerans !== undefined) {
      uyarilar.add('Yüzde toleransını doğrulamak için temel sözcük sayısını yönergede kontrol et.');
    }
    if (tur === 'tarih-saat' && deger?.tarih && tarihGecerli(teslimIso) && deger.tarih !== teslimIso) {
      uyarilar.add(`Yönergedeki ${deger.tarih} tarihi ile projenin ${teslimIso} teslim tarihi farklı.`);
    }
  }
  return [...uyarilar];
}

export function yonergeCozumle(metin, teslimIso) {
  const bulunan = [];
  const ayniIfadeler = new Set();
  const ekle = (tur, ifade, deger, kaynak = ifade) => {
    const kaynakCumle = kisalt(duzelt(kaynak), 160);
    const metin = kisalt(duzelt(ifade), 500);
    const hamAnahtar = JSON.stringify([tur, metin, deger]);
    if (ayniIfadeler.has(hamAnahtar)) return;
    ayniIfadeler.add(hamAnahtar);
    bulunan.push({ tur, metin, kaynakCumle,
      ...(deger !== undefined && { deger }) });
  };
  for (const cumle of cumleler(metin.slice(0, YONERGE_SINIRI))) {
    if (cumle.length < 2 || /^(?:örneğin|for example)(?!\p{L})/iu.test(cumle)) continue;
    let siniflandi = false;
    const ekleMadde = (...alanlar) => {
      siniflandi = true;
      ekle(...alanlar);
    };
    const teslimYeri = /teslim|yükle|gönder|submit|upload|send|deliver|via|üzerinden|platform|^(?:Moodle|UZEM|Turnitin|e-posta)$/iu.test(cumle);
    const atifBaglami = /atıf|kaynakça|biçim|stil|format|citation|referenc|style|kullan|\buse\b/iu.test(cumle);
    for (const [tur, desen] of Object.entries(olculer)) {
      const tolerans = tur === 'sozcuk' ? cumle.matchAll(toleransDeseni).next().value : undefined;
      const yuzde = tolerans && sayiya(tolerans[1].replace('%', ''));
      const kaynakcaHaric = tur === 'sozcuk' &&
        /(?:kaynakça hariç|kaynakça dahil edilmez|excluding (?:the )?(?:references|bibliography))/iu.test(cumle);
      let eslesti = false;
      for (const eslesme of cumle.matchAll(desen)) {
        const [ifade, on, ilk, son, sonEk] = eslesme;
        eslesti = true;
        const n = sayiya(ilk);
        let deger = { min: n, max: n };
        if (son) deger = { min: Math.min(n, sayiya(son)), max: Math.max(n, sayiya(son)) };
        else if (/^(?:en fazla|en çok|azami|max|at most|no more than|up to|geç|aş|or fewer|or less)/iu.test(on ?? sonEk ?? '')) deger = { max: n };
        else if (on || sonEk) deger = { min: n };
        else if (yuzde !== undefined && yuzde <= 100) {
          deger = { min: Math.ceil(n * (100 - yuzde) / 100), max: Math.floor(n * (100 + yuzde) / 100) };
        }
        if (kaynakcaHaric) deger.kaynakcaHaric = true;
        const toleransli = tolerans && !son && !on && !sonEk && yuzde <= 100;
        const metin = toleransli ? ifade + ' (' + tolerans[0] + ')' : ifade;
        let kanit = ifade;
        if (toleransli) {
          const bas = Math.min(tolerans.index, eslesme.index);
          const son = Math.max(tolerans.index + tolerans[0].length, eslesme.index + ifade.length);
          if (son - bas <= 160) kanit = cumle.slice(bas, son);
        }
        ekleMadde(tur, metin, deger, kanit);
      }
      if (tolerans && yuzde <= 100 && !eslesti && !/\b(?:not|değil)(?!\p{L})/iu.test(cumle)) {
        ekleMadde(tur, tolerans[0], { tolerans: yuzde });
      }
    }

    for (const [tur, desen] of Object.entries(desenler)) {
      if (tur === 'teslim-yeri' && !teslimYeri) continue;
      for (const { 0: ifade, index } of cumle.matchAll(desen)) {
        if (tur === 'yz-kurali') {
          const bas = Math.max(0, index - 45);
          const kanit = cumle.length <= 160 ? cumle : cumle.slice(bas, bas + 160);
          ekleMadde(tur, cumle.length <= 500 ? cumle : kanit, undefined, kanit);
          break;
        }
        if (tur === 'atif-stili' && /^(?:Chicago|Harvard)$/iu.test(ifade) &&
          !atifBaglami && kucult(cumle) !== kucult(ifade)) continue;
        ekleMadde(tur, ifade, duzelt(ifade));
      }
    }
    const bolum = /bölüm|sections?|include|contain|consist/iu.test(cumle) && cumle.match(bolumDeseni);
    if (bolum) {
      const bolumler = (bolum[1] ?? bolum[2] ?? bolum[3])
        .replace(/^(?:the|şu) /iu, '')
        // "Ödev Giriş, ..." gibi cümle öznesi ilk bölüm adına karışmasın.
        .replace(/^(?:ödev(?:iniz|in)?|rapor(?:unuz|un)?|metin(?:iniz)?|çalışma(?:nız|nın)?|proje(?:niz|nin)?|makale(?:niz|nin)?|(?:the |your )?(?:paper|report|essay|assignment)(?: (?:must|should))?)\s+/iu, '')
        .split(/\s{0,4},\s{0,4}| (?:ve|and) /iu)
        .map(ad => ad.trim().replace(/^(?:ve|and) /iu, '')).filter(Boolean);
      if (bolumler.length && (bolum[1] || bolum[3] || bolumler.length > 1 || /sections?/iu.test(bolum[0]))) {
        ekleMadde('bolumler', bolumler.join(', '), bolumler, bolum[0]);
      }
    }
    const guclu = teslimIsareti.test(cumle);
    if (guclu || zayifTeslimIsareti.test(cumle)) {
      const tarih = teslimDegeri(cumle);
      if (tarih && (guclu || tarih.deger.tarih)) ekleMadde('tarih-saat', Object.values(tarih.deger).join(' '), tarih.deger, tarih.kaynak);
    }
    if (!siniflandi && zorunlu.test(cumle)) ekleMadde('diger', cumle);
  }
  const gereksinimler = yonergeBirlestir([], bulunan);
  const uyarilar = yonergeUyarilari(gereksinimler, teslimIso);
  if (metin.length > YONERGE_SINIRI) uyarilar.push('Yönergenin ilk 100.000 karakteri çözümlendi.');
  return { gereksinimler, uyarilar };
}

const GUN = 86_400_000;

export function araHedefler(teslimIso, bugunIso, gereksinimler = []) {
  const uyarilar = [];
  const hedefler = [];
  if (!tarihGecerli(teslimIso) || !tarihGecerli(bugunIso)) {
    return { hedefler, uyarilar: ['Plan için geçerli bir teslim tarihi ve başlangıç günü gerekli.'] };
  }
  // UTC burada yalnızca takvim günlerini sıralamak için kullanılır.
  const teslim = Date.parse(teslimIso);
  const kalan = (teslim - Date.parse(bugunIso)) / GUN;
  if (kalan < 0) return { hedefler, uyarilar: ['Projenin teslim tarihi geçmiş.'] };
  if (kalan < 10) uyarilar.push(kalan <= 5
    ? 'Teslime az gün kaldı. Bazı adımlar aynı güne sıkıştırıldı.'
    : 'Teslime az gün kaldı. Adımların arasındaki süre kısaltıldı.');
  if (!kalan) uyarilar.push('Teslim bugün. Bir gün erken teslim için süre kalmadı.');

  const kaynak = gereksinimler.reduce((enAz, g) =>
    g.tur === 'kaynak-sayisi' ? Math.max(enAz, g.deger?.min ?? 0) : enAz, 0);
  const adimlar = ['Konuyu ve araştırma sorusunu netleştir',
    kaynak ? `En az ${kaynak} kaynak topla` : 'Kaynakları topla', 'İlk taslağı yaz',
    'Geri bildirim al ve yeniden yaz', 'Biçimi ve kaynakçayı kontrol et', 'Teslim et'];
  const sure = Math.min(kalan, kaynak >= 8 ? 21 : 14);
  const son = Math.min(kalan, 1);
  [1, .8, .57, .36, .14, 0].forEach((oran, i) => {
    const gun = son + Math.round((sure - son) * oran);
    hedefler.push({ tarih: new Date(teslim - gun * GUN).toISOString().slice(0, 10), metin: adimlar[i] });
  });
  return { hedefler, uyarilar };
}

const icsMetni = metin => metin.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[;,]/g, '\\$&');

export function araHedefIcs(hedefler, projeBasligi = '', simdi = new Date()) {
  const satirlar = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Yazim Sureci Gunlugu//Ara Hedefler//TR', 'CALSCALE:GREGORIAN'];
  const damga = simdi.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const kodlayici = new TextEncoder();
  for (const { tarih, metin } of hedefler) {
    satirlar.push('BEGIN:VEVENT', `UID:${globalThis.crypto?.randomUUID?.() ?? (damga + '-' + satirlar.length + '-' + Math.random().toString(36).slice(2))}@yazim-sureci-gunlugu`,
      `DTSTAMP:${damga}`, 'DTSTART;VALUE=DATE:' + tarih.replace(/-/g, ''),
      'SUMMARY:' + icsMetni(projeBasligi ? projeBasligi + ' · ' + metin : metin), 'END:VEVENT');
  }
  satirlar.push('END:VCALENDAR');
  return satirlar.map(satir => {
    let sonuc = '';
    let oktet = 0;
    for (const harf of satir) {
      const boy = kodlayici.encode(harf).length;
      if (oktet + boy > 75) {
        sonuc += '\r\n ';
        oktet = 1;
      }
      sonuc += harf;
      oktet += boy;
    }
    return sonuc;
  }).join('\r\n') + '\r\n';
}

const baslikAnahtari = satir => kucult(satir.trim()
  .replace(/^#{1,6}\s{1,8}|^(?:\d{1,3}\.){1,5}\s{1,8}/u, '')
  .replace(/^\*{1,2}|\*{1,2}$/gu, '').replace(/:\s{0,8}$/u, '').trim());

export function teslimOncesiKontrol(gereksinimler, taslakMetni, { kaynakcaHaric = false } = {}) {
  const satirlar = taslakMetni.split(/\r\n?|\n/u);
  const basliklar = new Set();
  let kaynakca = -1;
  satirlar.forEach((satir, i) => {
    if (satir.length > 250 || !/\p{L}/u.test(satir)) return;
    const baslik = baslikAnahtari(satir);
    if (kaynakca < 0 && /^(?:kaynakça|kaynaklar|references|bibliography|works cited)$/u.test(baslik)) kaynakca = i;
    basliklar.add(baslik);
  });
  const govde = kaynakca < 0 ? taslakMetni : satirlar.slice(0, kaynakca).join('\n');
  const govdeSozcuk = sozcukSayisi(govde);
  const tamSozcuk = kaynakca < 0 ? govdeSozcuk : sozcukSayisi(taslakMetni);
  const atif = [...govde.matchAll(/(?:\p{Lu}[\p{L}'’-]{1,40}(?: (?:ve|and|&) \p{Lu}[\p{L}'’-]{1,40}| (?:vd\.|et al\.))? \((?:19|20)\d{2}[a-z]?\)|\([^()\n]{1,150},\s{0,4}(?:19|20)\d{2}[a-z]?\))/gu)].length;
  const girdi = kaynakca < 0 ? 0 : satirlar.slice(kaynakca + 1).filter(satir =>
    /\p{L}/u.test(satir) && /\b(?:1[5-9]|20)\d{2}[a-z]?\b|\bhttps?:\/\/|^\s{0,8}(?:\[\d{1,4}\]|\d{1,4}\.)\s/u.test(satir)).length;
  return gereksinimler.map(({ id, tur, deger }) => {
    let sonuc = 'elle';
    let aciklama = 'Teslimden önce elle kontrol et.';
    const aralik = n => n >= (deger.min ?? 0) && n <= (deger.max ?? Infinity) ? 'gecti' : 'kaldi';
    if (tur === 'sozcuk' && (deger?.min !== undefined || deger?.max !== undefined)) {
      const haric = kaynakcaHaric || deger.kaynakcaHaric;
      const sayi = haric ? govdeSozcuk : tamSozcuk;
      sonuc = aralik(sayi);
      aciklama = `${sayi} sözcük${haric ? ' (kaynakça hariç)' : ''}.`;
    } else if (tur === 'bolumler' && Array.isArray(deger)) {
      const eksikler = deger.filter(ad => !basliklar.has(baslikAnahtari(ad)));
      sonuc = eksikler.length ? 'kaldi' : 'gecti';
      aciklama = eksikler.length ? 'Eksik başlıklar · ' + eksikler.join(', ') : 'Tüm başlıklar bulundu.';
    } else if (tur === 'kaynak-sayisi' && (deger?.min !== undefined || deger?.max !== undefined)) {
      if (kaynakca >= 0 && girdi > 0) sonuc = aralik(girdi);
      aciklama = `Yaklaşık ${atif} metin içi atıf ve ${girdi} kaynakça girdisi. Kaynakları elle kontrol et.`;
    }
    return { id, sonuc, aciklama };
  });
}

export function yonergeKaydiOku(veri) {
  if (typeof veri?.metin !== 'string' || veri.metin.length > YONERGE_SINIRI || !Array.isArray(veri.gereksinimler)) {
    throw new Error('Yönerge kaydı geçersiz.');
  }
  const kimlikler = new Set();
  const gereksinimler = veri.gereksinimler.map(oge => {
    if (!oge || typeof oge.id !== 'string' || !/^y\d{1,12}$/.test(oge.id) || kimlikler.has(oge.id) ||
      !Object.hasOwn(YONERGE_TURLERI, oge.tur) || typeof oge.metin !== 'string' ||
      !oge.metin.trim() || oge.metin.length > 500 || typeof oge.kaynakCumle !== 'string' || oge.kaynakCumle.length > 160) {
      throw new Error('Yönerge maddesi geçersiz.');
    }
    kimlikler.add(oge.id);
    const { id, tur, metin, kaynakCumle, deger } = oge;
    const sonuc = { id, tur, metin, kaynakCumle, isaretli: oge.isaretli === true };
    if (oge.koken === 'claude' || oge.koken === 'elle') sonuc.koken = oge.koken;
    if (deger === undefined) return sonuc;

    if (Object.hasOwn(olculer, tur) && deger && typeof deger === 'object' && !Array.isArray(deger)) {
      const sinirlar = {};
      for (const ad of ['min', 'max', 'tolerans']) {
        if (Number.isSafeInteger(deger[ad]) && deger[ad] >= 0) sinirlar[ad] = deger[ad];
      }
      if (tur === 'sozcuk' && deger.kaynakcaHaric === true) sinirlar.kaynakcaHaric = true;
      sonuc.deger = sinirlar;
    } else if (tur === 'bolumler' && Array.isArray(deger) && deger.every(ad => typeof ad === 'string' && ad.length <= 240)) {
      sonuc.deger = [...deger];
    } else if (tur === 'tarih-saat' && deger && typeof deger === 'object') {
      sonuc.deger = {};
      if (tarihGecerli(deger.tarih)) sonuc.deger.tarih = deger.tarih;
      if (typeof deger.saat === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(deger.saat)) sonuc.deger.saat = deger.saat;
    } else if (typeof deger === 'string' && deger.length <= 500) {
      sonuc.deger = deger;
    }
    return sonuc;
  });
  return { metin: veri.metin, gereksinimler, kaynakcaHaric: veri.kaynakcaHaric === true,
    ...(veri.guncelDegil === true && { guncelDegil: true }) };
}

export function yonergeListeyiYenile(eski, cikarilan) {
  const yeniAnahtarlar = new Set(cikarilan.map(anahtar));
  const korunan = eski.filter(oge => oge.koken || yeniAnahtarlar.has(anahtar(oge)));
  const yeniler = new Map(cikarilan.map(oge => [anahtar(oge), oge]));
  return yonergeBirlestir(korunan.map(oge => {
    const yeni = !oge.koken && yeniler.get(anahtar(oge));
    return yeni ? { ...yeni, id: oge.id, isaretli: oge.isaretli } : oge;
  }), cikarilan);
}
