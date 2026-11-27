import { TUR, kayitYaz, projeBilgisi, yedekOku, yedekYaz } from './lib/gunluk.js';
import { aralikYaz, farkOzeti, IZ_ACIKLAMASI, karsilastir, markdownRapor, oranYaz, raporOlustur, tarihYaz } from './lib/rapor.js';
import { istemOlustur, yanitOku } from './lib/claude.js';
import { ornekProje } from './lib/ornek.js';

const $ = id => document.getElementById(id);
function ekle(ebeveyn, etiket, metin) {
  const oge = document.createElement(etiket);
  if (metin !== undefined) oge.textContent = metin;
  ebeveyn.append(oge);
  return oge;
}
function secenek(ebeveyn, deger, metin) {
  ekle(ebeveyn, 'option', metin).value = deger;
}
function zaman(ebeveyn, damga) {
  const oge = ekle(ebeveyn, 'time', tarihYaz(damga));
  oge.dateTime = damga;
}
function liste(ebeveyn, kayitlar, yaz) {
  if (!kayitlar.length) {
    ekle(ebeveyn, 'p', 'Henüz kayıt yok.');
    return;
  }
  const ul = ekle(ebeveyn, 'ul');
  for (const kayit of kayitlar) yaz(ekle(ul, 'li'), kayit);
}
function indir(ad, tur, veri) {
  const url = URL.createObjectURL(new Blob([veri], { type: tur }));
  const baglanti = document.createElement('a');
  baglanti.href = url;
  baglanti.download = ad;
  document.body.append(baglanti);
  baglanti.click();
  baglanti.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const ANAHTAR = 'yazim-sureci-gunlugu-v1';
const projeForm = $('proje-form');
const kayitForm = $('kayit-form');
const turSecim = $('kayit-tur');
const farkMetni = $('fark-metin');
let projeler = [];
let etkin = -1;
let projeDuzelt = false;
let kayitDuzelt = null;
let rapor;
const alintilar = new Set();
const proje = () => projeler[etkin];
const durum = metin => { $('durum').textContent = metin; };

try {
  const saklanan = localStorage.getItem(ANAHTAR);
  if (saklanan !== null) {
    projeler = yedekOku(saklanan);
    $('izin').checked = true;
    etkin = projeler.length ? 0 : -1;
  }
} catch {
  durum('Yerel günlük kopyası okunamadı. JSON yedeğiyle devam edebilirsin.');
}

function sakla(mesaj) {
  try {
    if ($('izin').checked) localStorage.setItem(ANAHTAR, yedekYaz(projeler));
    durum(mesaj);
  } catch {
    durum(mesaj + ' Tarayıcıdaki kopya güncellenemedi. Güncel veriler için JSON yedeği indir.');
  }
}

function projeFormunuSifirla() {
  projeDuzelt = false;
  projeForm.reset();
  $('proje-kaydet').textContent = 'Proje ekle';
  $('proje-vazgec').hidden = true;
}

function kayitAlanlari(alanlar = {}) {
  const kapsayici = $('kayit-alanlar');
  kapsayici.replaceChildren();
  const tur = turSecim.value;
  for (const [ad, etiket, secmeli] of TUR[tur].alanlar) {
    const label = ekle(kapsayici, 'label', etiket);
    const kisa = ['arac', 'kaynak', 'kisi'].includes(ad);
    const alan = ekle(label, kisa ? 'input' : 'textarea');
    alan.name = ad;
    alan.required = !secmeli;
    if (!kisa) alan.rows = tur === 'taslak' ? 9 : 3;
    if (ad === 'kullanim') alan.placeholder = 'Örn. fikir, dil düzeltme, açıklama, metin aldım ve düzenledim';
    alan.value = alanlar[ad] ?? '';
  }
}

function kayitFormunuSifirla() {
  kayitDuzelt = null;
  turSecim.disabled = false;
  $('kayit-baslik').textContent = 'Kayıt ekle';
  $('kayit-vazgec').hidden = true;
  kayitAlanlari();
}

function projeSec(i) {
  etkin = i;
  alintilar.clear();
  projeFormunuSifirla();
  turSecim.value = 'taslak';
  kayitFormunuSifirla();
  $('yanit-form').reset();
  claudeSonuclariniTemizle();
  goster();
}

function claudeSonuclariniTemizle() {
  $('anlati').replaceChildren();
  $('yanit-durum').textContent = '';
  $('claude-durum').textContent = '';
  $('istem-kutu').hidden = true;
  $('istem').value = '';
}

function gunlukGoster() {
  const panel = $('kayitlar');
  panel.replaceChildren();
  if (!rapor.kronoloji.length) ekle(panel, 'p', 'İlk kaydını eklediğinde burada görünecek.');
  for (const k of rapor.kronoloji) {
    const kayit = ekle(panel, 'details');
    kayit.className = 'entry';
    const baslik = ekle(kayit, 'summary', TUR[k.tur].ad + ' · ');
    zaman(baslik, k.zaman);
    ekle(kayit, 'p', k.ozet);
    if (k.duzenlendi) zaman(ekle(kayit, 'p', 'Düzenlendi · '), k.duzenlendi);
    const alanlar = ekle(kayit, 'dl');
    for (const [ad, etiket] of TUR[k.tur].alanlar) {
      if (!k.alanlar[ad]) continue;
      ekle(alanlar, 'dt', etiket);
      ekle(alanlar, 'dd', k.alanlar[ad]);
    }
    const duzenle = ekle(kayit, 'button', 'Kaydı düzenle');
    duzenle.type = 'button';
    duzenle.addEventListener('click', () => {
      kayitDuzelt = k.sira;
      turSecim.value = k.tur;
      turSecim.disabled = true;
      $('kayit-baslik').textContent = 'Kaydı düzenle';
      $('kayit-vazgec').hidden = false;
      kayitAlanlari(k.alanlar);
      $('kayit-alanlar').querySelector('input, textarea').focus();
    });
  }
}

function farkGoster() {
  const sonuc = karsilastir(rapor.taslaklar, Number($('fark-cift').value));
  $('fark-ozet').textContent = farkOzeti(sonuc);
  farkMetni.replaceChildren();
  farkMetni.tabIndex = 0;
  farkMetni.setAttribute('aria-label', 'Taslakların görsel farkı');
  sonuc.parcalar.forEach(({ tur, metin }, i) => {
    if (i && sonuc.duzey === 'paragraf') ekle(farkMetni, 'span', '\n\n');
    ekle(farkMetni, { ayni: 'span', sil: 'del', ekle: 'ins' }[tur], metin);
  });
}

function grafik(ebeveyn, taslaklar) {
  if (!taslaklar.length) return;
  const figure = ekle(ebeveyn, 'figure');
  const svg = (ebeveyn, etiket, nitelikler) => {
    const oge = document.createElementNS('http://www.w3.org/2000/svg', etiket);
    for (const [ad, deger] of Object.entries(nitelikler)) oge.setAttribute(ad, deger);
    ebeveyn.append(oge);
    return oge;
  };
  const cizim = svg(figure, 'svg', { viewBox: '0 0 540 155', 'aria-hidden': 'true' });
  const tavan = taslaklar.reduce((max, t) => Math.max(max, t.sozcuk), 1);
  const noktalar = taslaklar.map((t, i) => [
    42 + i * 480 / Math.max(1, taslaklar.length - 1), 130 - t.sozcuk / tavan * 108
  ]);
  svg(cizim, 'path', { d: 'M42 21 V130 H524', fill: 'none', stroke: 'currentColor' });
  svg(cizim, 'polyline', { points: noktalar.map(n => n.join(',')).join(' '), fill: 'none',
    stroke: 'currentColor', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  for (const [cx, cy] of noktalar) svg(cizim, 'circle', { cx, cy, r: 3.5, fill: 'currentColor' });
  svg(cizim, 'text', { x: 37, y: 27, 'text-anchor': 'end', fill: 'currentColor' }).textContent = tavan;
  svg(cizim, 'text', { x: 37, y: 135, 'text-anchor': 'end', fill: 'currentColor' }).textContent = '0';
}

function raporGoster() {
  const kapsayici = $('rapor');
  kapsayici.replaceChildren();
  ekle(kapsayici, 'h3', proje().baslik);
  ekle(kapsayici, 'p', `${proje().ders} · Teslim ${proje().teslim}`);
  ekle(kapsayici, 'p', `${rapor.taslaklar.length} taslak · Yazım aralığı ${aralikYaz(rapor)}`);
  ekle(kapsayici, 'h3', 'Kronoloji');
  liste(kapsayici, rapor.kronoloji, (li, k) => {
    zaman(li, k.zaman);
    ekle(li, 'span', ` · ${TUR[k.tur].ad} · ${k.ozet}`);
    if (k.duzenlendi) zaman(ekle(li, 'span', ' · Düzenlendi '), k.duzenlendi);
  });
  ekle(kapsayici, 'h3', 'Sözcük sayısı gelişimi');
  grafik(kapsayici, rapor.taslaklar);
  liste(kapsayici, rapor.taslaklar, (li, t) => {
    ekle(li, 'span', `Taslak ${t.no} · ${t.sozcuk} sözcük · `);
    zaman(li, t.zaman);
  });
  ekle(kapsayici, 'h3', 'YZ katkı izi');
  ekle(kapsayici, 'p', IZ_ACIKLAMASI);
  if (rapor.yz.length) {
    const sarici = ekle(kapsayici, 'div');
    sarici.className = 'table-wrap';
    sarici.tabIndex = 0;
    sarici.setAttribute('role', 'region');
    sarici.setAttribute('aria-label', 'YZ etkileşimleri tablosu');
    const tablo = ekle(sarici, 'table');
    tablo.setAttribute('aria-label', 'YZ etkileşimleri');
    const baslik = ekle(ekle(tablo, 'thead'), 'tr');
    for (const ad of ['Tarih', 'Araç', 'Amaç', 'Alınan', 'Kullanım biçimi', 'YZ metninin taslakta korunan oranı']) {
      ekle(baslik, 'th', ad).scope = 'col';
    }
    const govde = ekle(tablo, 'tbody');
    for (const { zaman: damga, alanlar, oran } of rapor.yz) {
      const satir = ekle(govde, 'tr');
      zaman(ekle(satir, 'td'), damga);
      for (const veri of [alanlar.arac, alanlar.istek, alanlar.yanit, alanlar.kullanim, oranYaz(oran)]) {
        ekle(satir, 'td', veri);
      }
    }
  } else ekle(kapsayici, 'p', 'Henüz YZ etkileşimi yok.');
  ekle(kapsayici, 'h3', 'Kaynak notları');
  liste(kapsayici, rapor.kaynaklar, (li, k) => ekle(li, 'span', `${k.alanlar.kaynak} — ${k.alanlar.not}`));
}

function goster() {
  const secim = $('proje-liste');
  secim.replaceChildren();
  projeler.forEach((p, i) => secenek(secim, i, p.baslik + ' · ' + p.ders));
  secim.value = etkin;
  $('proje-secim').hidden = $('calisma').hidden = !proje();
  if (!proje()) return;
  rapor = raporOlustur(proje());
  gunlukGoster();
  const cift = $('fark-cift');
  cift.replaceChildren();
  const yeterli = rapor.taslaklar.length > 1;
  $('fark-secim').hidden = !yeterli;
  $('fark-yok').hidden = yeterli;
  rapor.taslaklar.slice(1).forEach((t, i) => secenek(cift, i + 1, `Taslak ${t.no - 1} ve ${t.no}`));
  if (yeterli) {
    cift.value = rapor.taslaklar.length - 1;
    farkGoster();
  }
  raporGoster();

  const secenekler = $('alinti-secim');
  secenekler.replaceChildren();
  if (!rapor.taslaklar.length) ekle(secenekler, 'p', 'Henüz taslak yok.');
  for (const t of rapor.taslaklar) {
    const label = ekle(secenekler, 'label');
    label.className = 'check';
    const kutu = ekle(label, 'input');
    kutu.type = 'checkbox';
    kutu.checked = alintilar.has(t.sira);
    ekle(label, 'span', `Taslak ${t.no} · ${tarihYaz(t.zaman)}`);
    kutu.addEventListener('change', () => {
      if (kutu.checked) alintilar.add(t.sira);
      else alintilar.delete(t.sira);
      $('istem-kutu').hidden = true;
      $('istem').value = '';
      $('claude-durum').textContent = '';
    });
  }
}

for (const [tur, { ad }] of Object.entries(TUR)) secenek(turSecim, tur, ad);
turSecim.addEventListener('change', () => kayitAlanlari());
$('kayit-vazgec').addEventListener('click', () => {
  kayitFormunuSifirla();
  turSecim.focus();
});
$('proje-vazgec').addEventListener('click', () => {
  projeFormunuSifirla();
  $('proje-duzenle').focus();
});
$('proje-liste').addEventListener('change', olay => projeSec(Number(olay.target.value)));
$('proje-duzenle').addEventListener('click', () => {
  for (const ad of ['baslik', 'ders', 'teslim']) projeForm.elements[ad].value = proje()[ad];
  projeDuzelt = true;
  $('proje-kaydet').textContent = 'Değişiklikleri kaydet';
  $('proje-vazgec').hidden = false;
  projeForm.elements.baslik.focus();
});
projeForm.addEventListener('submit', olay => {
  olay.preventDefault();
  const form = new FormData(projeForm);
  try {
    const bilgiler = projeBilgisi(form.get('baslik'), form.get('ders'), form.get('teslim'));
    if (projeDuzelt) {
      Object.assign(proje(), bilgiler);
      projeFormunuSifirla();
      claudeSonuclariniTemizle();
      goster();
      sakla('Proje bilgileri güncellendi.');
    } else {
      projeler.push({ ...bilgiler, kayitlar: [] });
      projeSec(projeler.length - 1);
      sakla('Proje eklendi.');
    }
    $('proje-liste').focus();
  } catch (hata) {
    durum(hata.message);
  }
});
kayitForm.addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const kayitlar = proje().kayitlar;
    const kayit = kayitYaz(turSecim.value, Object.fromEntries(new FormData(kayitForm)), kayitlar[kayitDuzelt]);
    const mesaj = kayitDuzelt === null ? 'Kayıt eklendi.' : 'Kayıt güncellendi. İlk zaman damgası korundu.';
    if (kayitDuzelt === null) kayitlar.push(kayit);
    else kayitlar[kayitDuzelt] = kayit;
    kayitFormunuSifirla();
    claudeSonuclariniTemizle();
    goster();
    sakla(mesaj);
  } catch (hata) {
    durum(hata.message);
  }
});
$('ornek').addEventListener('click', () => {
  projeler.push(ornekProje());
  projeSec(projeler.length - 1);
  sakla('Kurgusal örnek günlük ayrı bir proje olarak eklendi.');
});
$('izin').addEventListener('change', () => {
  if ($('izin').checked) {
    sakla('Tarayıcıda saklama izni verildi.');
    return;
  }
  try {
    localStorage.removeItem(ANAHTAR);
    durum('Kalıcı kopya silindi. Bu oturumdaki projeler açık kaldı.');
  } catch {
    durum('Kalıcı kopyanın silindiği doğrulanamadı.');
  }
});
window.addEventListener('storage', olay => {
  if (olay.key === null || (olay.key === ANAHTAR && olay.newValue === null)) {
    $('izin').checked = false;
  }
});
$('sil').addEventListener('click', () => {
  if (!window.confirm('Tüm projeler ve kayıtları silinsin mi?')) return;
  let mesaj = 'Tüm günlük verileri silindi.';
  try {
    localStorage.removeItem(ANAHTAR);
  } catch {
    mesaj = 'Açık günlükler silindi. Kalıcı kopyanın silindiği doğrulanamadı.';
  }
  $('izin').checked = false;
  projeler = [];
  rapor = undefined;
  for (const id of ['kayitlar', 'fark-metin', 'rapor', 'alinti-secim']) $(id).replaceChildren();
  projeSec(-1);
  durum(mesaj);
});
$('json-yaz').addEventListener('click', () =>
  indir('yazim-sureci-gunlugu.json', 'application/json;charset=utf-8', yedekYaz(projeler)));
$('json-ac').addEventListener('click', () => $('json-oku').click());
$('json-oku').addEventListener('change', async olay => {
  const dosya = olay.target.files[0];
  olay.target.value = '';
  if (!dosya) return;
  try {
    const yeni = yedekOku(await dosya.text());
    if (yeni.length) {
      const ilk = projeler.length;
      projeler = projeler.concat(yeni);
      projeSec(ilk);
    }
    sakla(`${yeni.length} proje içe aktarıldı.`);
  } catch (hata) {
    durum('Yedek içe aktarılamadı. ' + hata.message);
  }
});

$('fark-cift').addEventListener('change', farkGoster);
$('md-yaz').addEventListener('click', () =>
  indir('surec-raporu.md', 'text/markdown;charset=utf-8', markdownRapor(proje(), rapor)));
$('yazdir').addEventListener('click', () => window.print());

$('claude-ac').addEventListener('click', async () => {
  const { istem, kirpildi } = istemOlustur(proje(), rapor, alintilar);
  const uyari = kirpildi ? ' İstem alan veya toplam uzunluk sınırı nedeniyle kırpıldı. Üst sınır 60.000 karakterdir.' : '';
  $('istem').value = istem;
  $('istem-kutu').hidden = false;
  try {
    await navigator.clipboard.writeText(istem);
    if ($('istem').value !== istem) return;
    $('claude-durum').textContent = 'İstem panoya kopyalandı. Claude sekmesi engellenirse bağlantıyı kullan.' + uyari;
  } catch {
    if ($('istem').value !== istem) return;
    $('claude-durum').textContent = 'İstem panoya kopyalanamadı. Hazır istemi seçip elle kopyalayabilirsin.' + uyari;
    $('istem').focus();
    $('istem').select();
  }
  window.open('https://claude.ai/new', '_blank', 'noopener');
});
$('istem-sec').addEventListener('click', () => {
  $('istem').focus();
  $('istem').select();
});
$('yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const panel = $('anlati');
  panel.replaceChildren();
  try {
    const yanit = yanitOku($('yanit').value, proje());
    ekle(panel, 'h3', 'Süreç anlatısı');
    ekle(panel, 'p', yanit.anlati);
    ekle(panel, 'h3', 'Aşamalar');
    liste(panel, yanit.asamalar, (li, a) => {
      ekle(li, 'p', a.tarih + ' · ' + a.ozet);
      ekle(li, 'blockquote', a.kanit);
    });
    ekle(panel, 'h3', 'Öz değerlendirme soruları');
    liste(panel, yanit.oz_degerlendirme_sorulari, (li, soru) => { li.textContent = soru; });
    $('yanit-durum').textContent = `Yanıt okundu. Doğrulamayı geçemeyen ${yanit.atilan} aşama atıldı.`;
  } catch (hata) {
    $('yanit-durum').textContent = hata.message;
  }
});

kayitFormunuSifirla();
goster();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    if (!$('durum').textContent) durum('Çevrimdışı önbellek hazırlanamadı.');
  });
}
