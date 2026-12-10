import { TUR, kayitYaz, projeBilgisi, yedekOku, yedekYaz } from './lib/gunluk.js';
import { aralikYaz, farkOzeti, IZ_ACIKLAMASI, karneSatirlari, KOC_KISI, karsilastir, markdownRapor, oranYaz, raporOlustur, tarihYaz, yonergeOzeti } from './lib/rapor.js';
import { istemOlustur, yanitOku, YANIT_SINIRI } from './lib/claude.js';
import { ornekProje } from './lib/ornek.js';
import { farkYaz, OLCUTLER, puanGecerli, RUBRIK, rubrikGelisim } from './lib/rubrik.js';
import { kocSorulari, taslakOlc } from './lib/koc.js';
import { KOC_TALIMATI, kocIstemi, kocYanitiOku } from './lib/koc-claude.js';
import { cevrimdisiTartisma, rolKaydet, rolSil, ROL_SINIRI, tartismaIstemi, tartismaKaydi,
  tartismaMarkdown, tartismaYanitiOku, varsayilanRoller, yanitsizItirazSayisi } from './lib/tartisma.js';

import { ACIKLAMA_SINIRI, BENZERLIK_UYARISI, CEVAP_SINIRI, KAYNAK_SINIRI, SORU_TURLERI,
  benzerlikOlc, kontrolKarti } from './lib/karne.js';
import { karneIstemi, karneYanitiOku } from './lib/karne-claude.js';

import { araHedefIcs, araHedefler, teslimOncesiKontrol, yonergeBirlestir, yonergeCozumle,
  yonergeListeyiYenile, yonergeUyarilari, YONERGE_SINIRI, YONERGE_TURLERI } from './lib/yonerge.js';
import { yonergeIstemi, yonergeYanitiOku } from './lib/yonerge-claude.js';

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
  kocTaslagiGoster(undefined);
  tartismaTaslagiSec(undefined);
  karneKaydiSec(undefined);
  claudeSonuclariniTemizle();
  yonergeTemizle();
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
  const yonerge = yonergeOzeti(proje());
  if (yonerge) {
    ekle(kapsayici, 'h3', 'Yönerge kontrolü');
    ekle(kapsayici, 'p', yonerge);
  }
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
  const gelisim = rubrikGelisim(rapor.taslaklar, proje().rubrik);
  if (gelisim) {
    ekle(kapsayici, 'h3', 'Rubrik gelişimi');
    rubrikTablosu(kapsayici, gelisim);
  }
  for (const [baslik, kayitlar] of [
    ['Sokratik koç geri bildirimleri', rapor.kocGeribildirimleri],
    ['Tartışma masası geri bildirimleri', rapor.tartismaGeribildirimleri]
  ]) {
    if (!kayitlar.length) continue;
    ekle(kapsayici, 'h3', baslik);
    for (const k of kayitlar) {
      zaman(ekle(kapsayici, 'p'), k.zaman);
      ekle(kapsayici, 'p', k.alanlar.metin).className = 'koc-geribildirim-metni';
    }
  }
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
  ekle(kapsayici, 'h3', 'YZ öğrenme karnesi');
  karneOzetiGoster(kapsayici);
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
  kocGoster();
  tartismaGoster();
  karneGoster();
  yonergeGoster();
  yonergeKontrolTemizle();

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
      projeler.push({ ...bilgiler, kayitlar: [], rubrik: {} });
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
    let simdi = new Date().toISOString();
    if (kayitDuzelt === null && turSecim.value === 'taslak') {
      const damgalar = new Set(kayitlar.filter(k => k.tur === 'taslak').map(k => k.zaman));
      while (damgalar.has(simdi)) simdi = new Date(Date.parse(simdi) + 1).toISOString();
    }
    const kayit = kayitYaz(turSecim.value, Object.fromEntries(new FormData(kayitForm)), kayitlar[kayitDuzelt], simdi);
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

let kocTaslak;
let kocRaporu;
let kocOlcum;
let kocKopyalama = 0;
const kocPuanlari = () => proje().rubrik[kocTaslak.zaman];

function kocTemizle() {
  kocKopyalama++;
  kocRaporu = undefined;
  $('koc-yanit-form').reset();
  $('koc-yanit-sonuc').replaceChildren();
  for (const id of ['koc-istem-durum', 'koc-yanit-durum', 'rubrik-durum', 'koc-geribildirim-durum']) {
    $(id).textContent = '';
  }
  $('koc-istem-kutu').hidden = $('koc-geribildirim').hidden = true;
  $('koc-istem').value = '';
}

function kocTablosu(panel, basliklar, satirlar, etiket, vurgula = () => false) {
  const tablo = ekle(panel, 'table');
  tablo.className = 'koc-tablosu';
  tablo.setAttribute('aria-label', etiket);
  const baslik = ekle(ekle(tablo, 'thead'), 'tr');
  for (const ad of basliklar) ekle(baslik, 'th', ad).scope = 'col';
  const govde = ekle(tablo, 'tbody');
  for (const [ad, ...degerler] of satirlar) {
    const satir = ekle(govde, 'tr');
    ekle(satir, 'th', ad).scope = 'row';
    if (vurgula(degerler)) satir.className = 'koc-fark';
    for (const deger of degerler) ekle(satir, 'td', deger ?? '—');
  }
}

function kocDeneyiGoster() {
  const panel = $('koc-deney');
  panel.replaceChildren();
  const gelisim = rubrikGelisim(rapor.taslaklar, proje().rubrik);
  if (!gelisim?.son) {
    ekle(panel, 'p', 'İlk taslağını puanla. Koçun sorularıyla metnini gözden geçir, yeni bir taslak olarak kaydet ve aynı ölçütlerle yeniden puanla.');
    return;
  }
  rubrikTablosu(panel, gelisim);
}

function rubrikTablosu(panel, gelisim) {
  kocTablosu(panel, ['Ölçüt', 'Taslak ' + gelisim.ilk.no, gelisim.son ? 'Taslak ' + gelisim.son.no : 'Son', 'Fark'],
    gelisim.satirlar.map(([ad, ilk, son, fark]) => [ad, ilk, son, farkYaz(fark)]), 'Öz değerlendirme gelişimi');
}

function kocSorulariniGoster() {
  const panel = $('koc-sorular');
  panel.replaceChildren();
  for (const { olcut, soru } of kocSorulari(kocOlcum, kocPuanlari())) {
    const li = ekle(panel, 'li');
    ekle(li, 'span', RUBRIK[olcut].ad).className = 'koc-rozet';
    li.append(' ', soru);
  }
}

function kocTaslagiGoster(taslak) {
  kocTemizle();
  kocTaslak = taslak;
  const panel = $('rubrik-olcutler');
  const olcumler = $('koc-olcum');
  panel.replaceChildren();
  olcumler.replaceChildren();
  $('koc-sorular').replaceChildren();
  $('koc-deney').replaceChildren();
  if (!taslak) return;
  const puanlar = kocPuanlari();
  for (const [ad, { ad: etiket, duzeyler }] of Object.entries(RUBRIK)) {
    const grup = ekle(panel, 'fieldset');
    ekle(grup, 'legend', etiket);
    duzeyler.forEach((tanim, i) => {
      const label = ekle(grup, 'label');
      label.className = 'check';
      const radio = ekle(label, 'input');
      radio.type = 'radio';
      radio.name = ad;
      radio.value = i + 1;
      radio.checked = puanlar?.[ad] === i + 1;
      radio.required = true;
      ekle(label, 'span', (i + 1) + ' · ' + tanim);
    });
  }
  kocOlcum = taslakOlc(taslak.alanlar.metin);
  const { paragrafSayisi, ortalamaCumleUzunlugu, kaynakGostergesiOlmayan, uzunCumleler, tekrarlar, tezAdayiVar } = kocOlcum;
  const ortalama = ortalamaCumleUzunlugu.toLocaleString('tr', { maximumFractionDigits: 1 });
  const ul = ekle(olcumler, 'ul');
  ekle(ul, 'li', `${paragrafSayisi} paragraf · Cümle başına ortalama ${ortalama} sözcük`);
  ekle(ul, 'li', `Kaynak göstergesi görünmeyen paragraflar · ${kaynakGostergesiOlmayan.join(', ') || 'Yok'}`);
  if (!tezAdayiVar) ekle(ul, 'li', 'İlk paragrafta ana fikri işaret eden alışılmış ifadeler bulunamadı.');
  for (const { sozcuk, sayi } of tekrarlar) ekle(ul, 'li', `${sayi} cümle art arda “${sozcuk}” ile başlıyor.`);
  if (uzunCumleler.length) {
    const ayrinti = ekle(olcumler, 'details');
    ekle(ayrinti, 'summary', `35 sözcüğü aşan ${uzunCumleler.length} cümle`);
    liste(ayrinti, uzunCumleler, (li, bas) => { li.textContent = bas + '…'; });
  }
  kocSorulariniGoster();
}

function kocGoster() {
  const secim = $('koc-taslak');
  const { taslaklar } = rapor;
  const taslak = taslaklar.find(t => t.sira === kocTaslak?.sira) ?? taslaklar.at(-1);
  secim.replaceChildren();
  for (const t of taslaklar) secenek(secim, t.sira, `Taslak ${t.no} · ${tarihYaz(t.zaman)}`);
  secim.value = taslak?.sira ?? '';
  $('koc-yok').hidden = Boolean(taslak);
  $('koc-taslak-alani').hidden = $('koc-yanit-alani').hidden = !taslak;
  if (taslak?.sira !== kocTaslak?.sira || taslak?.alanlar.metin !== kocTaslak?.alanlar.metin) kocTaslagiGoster(taslak);
  else kocTaslak = taslak;
  kocDeneyiGoster();
}

$('koc-taslak').addEventListener('change', olay => {
  kocTaslagiGoster(rapor.taslaklar.find(t => t.sira === Number(olay.target.value)));
  kocDeneyiGoster();
});

$('rubrik-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const puanlar = Object.fromEntries([...new FormData(olay.currentTarget)].map(([ad, puan]) => [ad, Number(puan)]));
  if (!OLCUTLER.every(ad => puanGecerli(puanlar[ad]))) return;
  proje().rubrik[kocTaslak.zaman] = { ...puanlar, zaman: new Date().toISOString() };
  kocKopyalama++;
  $('koc-istem-kutu').hidden = true;
  $('koc-istem').value = $('koc-istem-durum').textContent = '';
  kocSorulariniGoster();
  kocDeneyiGoster();
  kocKalibrasyonGoster();
  raporGoster();
  sakla('Öz değerlendirme kaydedildi.');
  $('rubrik-durum').textContent = $('durum').textContent;
});

async function kocMetniKopyala(metin, claude = false, kirpildi = false) {
  const istek = ++kocKopyalama;
  const alan = $('koc-istem');
  const mesaj = $('koc-istem-durum');
  const uyari = kirpildi ? ' Taslağın yalnızca istem sınırına sığan başlangıcı eklendi.' : '';
  alan.value = metin;
  $('koc-claude-baglanti').hidden = !claude;
  $('koc-istem-kutu').hidden = false;
  mesaj.textContent = '';
  try {
    const kopyalama = navigator.clipboard?.writeText(metin);
    if (claude) window.open('https://claude.ai/new', '_blank', 'noopener');
    if (!kopyalama) throw new Error('Pano kullanılamıyor.');
    await kopyalama;
    if (istek !== kocKopyalama) return;
    mesaj.textContent = (claude ? 'İstem kopyalandı. Claude’da yapıştır.' : 'Talimat kopyalandı. Claude Projects talimatlarına yapıştırabilirsin.') + uyari;
  } catch {
    if (istek !== kocKopyalama) return;
    mesaj.textContent = 'Panoya erişilemedi. Metni seçip elle kopyalayabilirsin.' + uyari;
    alan.focus();
    alan.select();
  }
}

$('koc-talimat').addEventListener('click', () => kocMetniKopyala(KOC_TALIMATI));
$('koc-ac').addEventListener('click', () => {
  const { istem, kirpildi } = kocIstemi(kocTaslak.alanlar.metin, kocPuanlari());
  kocMetniKopyala(istem, true, kirpildi);
});
$('koc-istem-sec').addEventListener('click', () => {
  $('koc-istem').focus();
  $('koc-istem').select();
});

function kocKalibrasyonGoster() {
  const panel = $('koc-kalibrasyon');
  if (!panel) return;
  panel.replaceChildren();
  const puanlar = kocPuanlari();
  const satirlar = OLCUTLER.filter(ad => Object.hasOwn(kocRaporu.rubrik, ad)).map(ad => {
    const benim = puanlar?.[ad];
    const claude = kocRaporu.rubrik[ad];
    const fark = benim === undefined ? null : Math.abs(benim - claude);
    return [RUBRIK[ad].ad, benim, claude, fark];
  });
  if (!satirlar.length) return;
  ekle(panel, 'h3', 'Puan kalibrasyonu');
  kocTablosu(panel, ['Ölçüt', 'Benim puanım', 'Claude', 'Fark'], satirlar, 'Puan karşılaştırması', ([, , fark]) => fark >= 2);
}

function kocAtimMesaji({ atilan, yazdigiIcinAtilan }) {
  return [atilan && `${atilan} geçersiz öğe atıldı.`,
    yazdigiIcinAtilan && `${yazdigiIcinAtilan} öğe öğrenci yerine cümle yazdığı için gösterilmedi.`]
    .filter(Boolean).join(' ');
}

$('koc-yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const panel = $('koc-yanit-sonuc');
  panel.replaceChildren();
  $('koc-geribildirim').hidden = true;
  $('koc-geribildirim-durum').textContent = '';
  try {
    kocRaporu = kocYanitiOku($('koc-yanit').value, kocTaslak.alanlar.metin);
    for (const [baslik, alan, ogeler] of [['Sorular', 'soru', kocRaporu.sorular], ['Gözlemler', 'gozlem', kocRaporu.gozlemler]]) {
      if (!ogeler.length) continue;
      ekle(panel, 'h3', baslik);
      liste(panel, ogeler, (li, oge) => {
        ekle(li, 'span', RUBRIK[oge.olcut].ad).className = 'koc-rozet';
        li.append(' ', oge[alan]);
        if (oge.alinti) ekle(li, 'blockquote', oge.alinti).className = 'koc-alinti';
      });
    }
    ekle(panel, 'div').id = 'koc-kalibrasyon';
    kocKalibrasyonGoster();
    if (kocRaporu.sonraki_adim) {
      ekle(panel, 'h3', 'Sonraki adım');
      ekle(panel, 'p', kocRaporu.sonraki_adim);
    }
    $('koc-yanit-durum').textContent = 'Rapor doğrulandı. ' + kocAtimMesaji(kocRaporu);
    $('koc-geribildirim').hidden = !kocRaporu.sorular.length && !kocRaporu.gozlemler.length;
  } catch (hata) {
    kocRaporu = undefined;
    $('koc-yanit-durum').textContent = hata.message + (hata.atilan || hata.yazdigiIcinAtilan ? ' ' + kocAtimMesaji(hata) : '');
  }
});

$('koc-geribildirim').addEventListener('click', () => {
  const satirlar = [`Taslak ${kocTaslak.no} · ${tarihYaz(kocTaslak.zaman)}`];
  for (const [tur, alan, ogeler] of [['Soru', 'soru', kocRaporu.sorular], ['Gözlem', 'gozlem', kocRaporu.gozlemler]]) {
    for (const oge of ogeler) {
      satirlar.push(`${tur} · ${RUBRIK[oge.olcut].ad} · ${oge[alan]}`);
      if (oge.alinti) satirlar.push('Alıntı · ' + oge.alinti);
    }
  }
  proje().kayitlar.push(kayitYaz('geribildirim', { kisi: KOC_KISI, metin: satirlar.join('\n') }));
  $('koc-geribildirim').hidden = true;
  claudeSonuclariniTemizle();
  goster();
  sakla('Koç geri bildirimi günlüğe eklendi.');
  $('koc-geribildirim-durum').textContent = $('durum').textContent;
  $('koc-geribildirim-durum').tabIndex = -1;
  $('koc-geribildirim-durum').focus();
});

const tartismalar = new WeakMap();
let tartismaTaslak;
let tartisma;
let rolIndisi;
let tartismaKopyalama = 0;

function tartismaIstemiTemizle() {
  tartismaKopyalama++;
  $('tartisma-istem-kutu').hidden = true;
  $('tartisma-istem').value = $('tartisma-istem-durum').textContent = '';
}

function tartismaTaslagiSec(taslak) {
  tartismaTaslak = taslak;
  tartismaIstemiTemizle();
  $('tartisma-yanit-form').reset();
  $('tartisma-rol-form').hidden = true;
  for (const id of ['tartisma-yanit-durum', 'tartisma-rol-durum', 'tartisma-kayit-durum']) $(id).textContent = '';
  $('tartisma-rol-ayarlari').open = $('tartisma-claude').open = false;
  if (!taslak) {
    tartisma = undefined;
    $('tartisma-roller').replaceChildren();
    $('tartisma-ozet').replaceChildren();
    $('tartisma-konu').value = $('tartisma-tez').value = $('tartisma-sayac').textContent = '';
    return;
  }
  const kayit = proje().kayitlar[taslak.sira];
  if (!tartismalar.has(kayit)) {
    const roller = varsayilanRoller();
    tartismalar.set(kayit, { konu: '', tez: '', roller, cevrimdisi: cevrimdisiTartisma(taslak.alanlar.metin, roller) });
  }
  tartisma = tartismalar.get(kayit);
  $('tartisma-konu').value = tartisma.konu;
  $('tartisma-tez').value = tartisma.tez;
  $('tartisma-yanit-durum').textContent = tartisma.claudeDurum ?? '';
  tartismaRolListesi();
  tartismaKartlari();
}

function tartismaGoster() {
  const secim = $('tartisma-taslak');
  const taslak = rapor.taslaklar.find(t => t.sira === tartismaTaslak?.sira) ?? rapor.taslaklar.at(-1);
  secim.replaceChildren();
  for (const t of rapor.taslaklar) secenek(secim, t.sira, `Taslak ${t.no} · ${tarihYaz(t.zaman)}`);
  if (taslak) secim.value = taslak.sira;
  $('tartisma-alan').hidden = !taslak;
  $('tartisma-yok').hidden = Boolean(taslak);
  if (taslak?.sira !== tartismaTaslak?.sira || taslak?.alanlar !== tartismaTaslak?.alanlar) tartismaTaslagiSec(taslak);
  else tartismaTaslak = taslak;
}

function tartismaRolListesi() {
  const liste = $('tartisma-rol-listesi');
  $('tartisma-rol-baslik').textContent = `Rolleri düzenle (${tartisma.roller.length}/${ROL_SINIRI})`;
  liste.replaceChildren();
  const duzenle = (ad, i) => {
    const dugme = ekle(liste, 'button', ad);
    dugme.type = 'button';
    dugme.addEventListener('click', () => {
      rolIndisi = i;
      const form = $('tartisma-rol-form');
      const rol = tartisma.roller[i];
      form.elements.ad.value = rol?.ad ?? '';
      form.elements.bakis.value = rol?.bakis ?? '';
      $('tartisma-rol-sil').hidden = !rol || tartisma.roller.length === 1;
      form.hidden = false;
      $('tartisma-rol-durum').textContent = '';
      form.elements.ad.focus();
    });
  };
  tartisma.roller.forEach(({ ad }, i) => duzenle(ad, i));
  if (tartisma.roller.length < ROL_SINIRI) duzenle('Rol ekle', tartisma.roller.length);
}

function tartismaVerisi() {
  const claude = new Map(tartisma.claude?.roller.map(g => [g.rol, g.itirazlar]));
  const gruplar = tartisma.cevrimdisi.map(({ rol, itirazlar }, i) => ({
    rol, bakis: tartisma.roller[i].bakis, itirazlar: [...itirazlar, ...(claude.get(rol) ?? [])]
  }));
  return { taslak: tartismaTaslak, konu: tartisma.konu, tez: tartisma.tez, gruplar, ozet: tartisma.claude?.ozet };
}

function tartismaSayaciGoster(gruplar = tartismaVerisi().gruplar) {
  const sayac = $('tartisma-sayac');
  const mesaj = `${yanitsizItirazSayisi(gruplar)} yanıtlanmamış itiraz`;
  if (sayac.textContent !== mesaj) sayac.textContent = mesaj;
}

function tartismaKartlari() {
  const { gruplar, ozet } = tartismaVerisi();
  const panel = $('tartisma-roller');
  const acik = new Set(Array.from(panel.querySelectorAll('details[open]'), d => d.dataset.rol));
  panel.replaceChildren();
  gruplar.forEach(({ rol, bakis, itirazlar }, i) => {
    const kart = ekle(panel, 'section');
    kart.className = 'tartisma-rol';
    const baslik = ekle(kart, 'h4', rol);
    baslik.id = 'tartisma-rol-' + i;
    kart.setAttribute('aria-labelledby', baslik.id);
    ekle(kart, 'p', bakis);
    const detay = ekle(kart, 'details');
    detay.dataset.rol = rol;
    detay.open = acik.has(rol);
    ekle(detay, 'summary', `${itirazlar.length} itirazı incele`);
    const liste = ekle(detay, 'ol');
    for (const oge of itirazlar) {
      const li = ekle(liste, 'li');
      if (oge.itiraz) ekle(li, 'p', 'Claude · ' + oge.itiraz);
      if (oge.alinti) ekle(li, 'blockquote', oge.alinti).className = 'koc-alinti';
      else if (oge.alintiDogrulandi === false) ekle(li, 'p', 'Alıntı doğrulanamadı.').className = 'koc-alinti';
      const etiket = ekle(li, 'label', oge.soru);
      const yanit = ekle(etiket, 'textarea');
      yanit.rows = 2;
      yanit.value = oge.yanit ?? '';
      yanit.addEventListener('input', () => {
        oge.yanit = yanit.value;
        tartismaSayaciGoster(gruplar);
        $('tartisma-kayit-durum').textContent = '';
      });
    }
  });
  const ozetPanel = $('tartisma-ozet');
  ozetPanel.replaceChildren();
  if (ozet) {
    ekle(ozetPanel, 'h3', 'Moderatör özeti');
    ekle(ozetPanel, 'p', ozet);
  }
  tartismaSayaciGoster(gruplar);
}

function tartismaClaudeTemizle() {
  tartismaIstemiTemizle();
  tartisma.claudeDurum = '';
  if (tartisma.claude) {
    tartisma.claude = undefined;
    tartisma.claudeDurum = 'Tartışma bilgileri değişti. Güncel bilgilerle yeni bir Claude yanıtı alabilirsin.';
  }
  $('tartisma-yanit-durum').textContent = tartisma.claudeDurum;
  $('tartisma-yanit-form').reset();
}

function tartismaRolleriniGuncelle(roller, mesaj) {
  const onceki = new Map(tartisma.cevrimdisi.map(grup => [grup.rol, grup.itirazlar]));
  tartisma.cevrimdisi = cevrimdisiTartisma(tartismaTaslak.alanlar.metin, roller);
  for (const grup of tartisma.cevrimdisi) {
    const yanitlar = new Map(onceki.get(grup.rol)?.map(oge => [oge.soru, oge.yanit]));
    for (const oge of grup.itirazlar) oge.yanit = yanitlar.get(oge.soru);
  }
  tartisma.roller = roller;
  tartismaClaudeTemizle();
  $('tartisma-rol-form').hidden = true;
  $('tartisma-kayit-durum').textContent = '';
  tartismaRolListesi();
  tartismaKartlari();
  const durum = $('tartisma-rol-durum');
  durum.textContent = mesaj;
  durum.tabIndex = -1;
  durum.focus();
}

$('tartisma-taslak').addEventListener('change', olay => {
  tartismaTaslagiSec(rapor.taslaklar.find(t => t.sira === Number(olay.target.value)));
});
for (const alan of ['konu', 'tez']) {
  $('tartisma-' + alan).addEventListener('input', olay => {
    const raporVardi = Boolean(tartisma.claude);
    tartisma[alan] = olay.target.value;
    if (raporVardi || !$('tartisma-istem-kutu').hidden) tartismaClaudeTemizle();
    if (raporVardi) tartismaKartlari();
    $('tartisma-kayit-durum').textContent = '';
  });
}
$('tartisma-rol-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const { ad, bakis } = olay.currentTarget.elements;
  try {
    tartismaRolleriniGuncelle(rolKaydet(tartisma.roller, { ad: ad.value, bakis: bakis.value }, rolIndisi), 'Rol kaydedildi.');
  } catch (hata) {
    $('tartisma-rol-durum').textContent = hata.message;
  }
});
$('tartisma-rol-sil').addEventListener('click', () => {
  tartismaRolleriniGuncelle(rolSil(tartisma.roller, rolIndisi), 'Rol kaldırıldı.');
});
$('tartisma-rol-vazgec').addEventListener('click', () => {
  $('tartisma-rol-form').hidden = true;
  $('tartisma-rol-listesi').children[rolIndisi]?.focus();
});
$('tartisma-istem-sec').addEventListener('click', () => {
  $('tartisma-istem').focus();
  $('tartisma-istem').select();
});
$('tartisma-ac').addEventListener('click', async () => {
  const istek = ++tartismaKopyalama;
  const mesaj = $('tartisma-istem-durum');
  let sonuc;
  try {
    sonuc = tartismaIstemi(tartismaTaslak.alanlar.metin, tartisma.konu, tartisma.tez, tartisma.roller);
  } catch (hata) {
    mesaj.textContent = hata.message;
    $(tartisma.konu.trim() ? 'tartisma-tez' : 'tartisma-konu').focus();
    return;
  }
  const { istem, kirpildi } = sonuc;
  const alan = $('tartisma-istem');
  const kirpma = kirpildi ? ' İsteme taslağın başlangıcı sığdı.' : '';
  alan.value = istem;
  $('tartisma-istem-kutu').hidden = false;
  try {
    const kopyalama = navigator.clipboard?.writeText(istem);
    window.open('https://claude.ai/new', '_blank', 'noopener');
    if (!kopyalama) throw new Error('Pano kullanılamıyor.');
    await kopyalama;
    if (istek === tartismaKopyalama) mesaj.textContent = 'İstem kopyalandı. Claude’da yapıştır.' + kirpma;
  } catch {
    if (istek !== tartismaKopyalama) return;
    mesaj.textContent = 'Panoya erişilemedi. İstemi elle kopyalayabilirsin.' + kirpma;
    alan.focus();
    alan.select();
  }
});

$('tartisma-yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const onceki = tartisma.claude;
    const sonuc = tartismaYanitiOku($('tartisma-yanit').value, tartismaTaslak.alanlar.metin, tartisma.roller);
    for (const grup of sonuc.roller) {
      const eski = onceki?.roller.find(g => g.rol === grup.rol)?.itirazlar ?? [];
      for (const oge of grup.itirazlar) {
        oge.yanit = eski.find(e => e.itiraz === oge.itiraz && e.soru === oge.soru && e.alinti === oge.alinti)?.yanit;
      }
    }
    tartisma.claude = sonuc;
    const adet = sonuc.roller.reduce((sayi, rol) => sayi + rol.itirazlar.length, 0);
    tartisma.claudeDurum = `${adet} itiraz eklendi. ${sonuc.eslesmeyen} alıntı doğrulanamadı. ` +
      `${sonuc.atilan} geçersiz veya fazla öğe, ${sonuc.yazdigiIcinAtilan} yeniden yazım önerisi atıldı.`;
    $('tartisma-yanit-durum').textContent = tartisma.claudeDurum;
    $('tartisma-kayit-durum').textContent = '';
    tartismaKartlari();
  } catch (hata) {
    $('tartisma-yanit-durum').textContent = hata.message;
  }
});

$('tartisma-indir').addEventListener('click', () => {
  indir('tartisma-masasi.md', 'text/markdown;charset=utf-8', tartismaMarkdown(tartismaVerisi()));
});
$('tartisma-kaydet').addEventListener('click', () => {
  const kayit = tartismaKaydi(tartismaVerisi(), new Date().toISOString());
  if (kayit.alanlar.metin === tartisma.sonKayit && proje().kayitlar.some(k =>
    k.tur === kayit.tur && k.alanlar.kisi === kayit.alanlar.kisi && k.alanlar.metin === kayit.alanlar.metin)) {
    $('tartisma-kayit-durum').textContent = 'Bu tartışma günlüğe zaten eklendi.';
    return;
  }
  proje().kayitlar.push(kayit);
  tartisma.sonKayit = kayit.alanlar.metin;
  claudeSonuclariniTemizle();
  goster();
  sakla('Tartışma geri bildirimi günlüğe eklendi.');
  $('tartisma-kayit-durum').textContent = $('durum').textContent;
});

const karneForm = $('karne-form');
const karneAlanlari = karneForm.elements;
karneAlanlari.aciklama.maxLength = ACIKLAMA_SINIRI;
karneAlanlari.kaynak.maxLength = KAYNAK_SINIRI;
$('karne-yanit').maxLength = YANIT_SINIRI;
let karneKaydi;
let karneSinav;
let karneKopyalama = 0;

function karneOzetiGoster(panel) {
  liste(panel, karneSatirlari(rapor.karne), (li, satir) => { li.textContent = satir; });
  if (rapor.karne.oneri) ekle(panel, 'p', rapor.karne.oneri);
}

function karneKaynakGoster() {
  const kaynakGerekli = karneAlanlari.dogrulama.value === 'kaynak';
  $('karne-kaynak').hidden = !kaynakGerekli;
  karneAlanlari.kaynak.required = kaynakGerekli;
}

function karneBenzerlikGoster() {
  const aciklama = karneAlanlari.aciklama.value;
  const { yanit, alinti } = karneKaydi.alanlar;
  const uyari = aciklama.trim() && benzerlikOlc(aciklama, yanit, alinti).uyari ? BENZERLIK_UYARISI : '';
  if ($('karne-benzerlik').textContent !== uyari) $('karne-benzerlik').textContent = uyari;
}

function karneIstemiTemizle() {
  karneKopyalama++;
  $('karne-istem-kutu').hidden = true;
  $('karne-istem').value = $('karne-istem-durum').textContent = '';
}

function karneSinaviGoster() {
  const panel = $('karne-sinav');
  panel.replaceChildren();
  if (karneSinav?.sorular.length) {
    ekle(panel, 'h3', 'Sorular ve cevapların');
    const sorular = ekle(panel, 'ol');
    for (const oge of karneSinav.sorular) {
      const li = ekle(sorular, 'li');
      ekle(li, 'p', SORU_TURLERI[oge.tur] + ' · ' + oge.neden).className = 'muted';
      const alan = ekle(ekle(li, 'label', oge.soru), 'textarea');
      alan.rows = 2;
      alan.maxLength = CEVAP_SINIRI;
      alan.value = oge.cevap;
      alan.addEventListener('input', () => {
        oge.cevap = alan.value;
        $('karne-durum').textContent = '';
      });
    }
  }
  if (karneSinav?.eksikler.length) {
    ekle(panel, 'h3', 'Gözden geçirilecek noktalar');
    liste(panel, karneSinav.eksikler, (li, oge) => {
      ekle(li, 'blockquote', oge.alinti).className = 'koc-alinti';
      ekle(li, 'p', oge.aciklama);
    });
  }
}

function karneKaydiSec(kayit) {
  karneKaydi = kayit;
  karneForm.reset();
  karneIstemiTemizle();
  $('karne-yanit-form').reset();
  $('karne-claude').open = Boolean(kayit?.karne?.sinav);
  $('karne-etkilesim').open = false;
  $('karne-yanit-durum').textContent = $('karne-durum').textContent = $('karne-benzerlik').textContent = '';
  const metinler = $('karne-metinler');
  metinler.replaceChildren();
  const kart = kayit?.karne;
  karneSinav = kart?.sinav && structuredClone(kart.sinav);
  karneSinaviGoster();
  for (const ad of ['aciklama', 'dogrulama', 'kaynak', 'ozDeger']) karneAlanlari[ad].value = kart?.[ad] ?? '';
  karneKaynakGoster();
  if (!kayit) return;
  for (const [ad, etiket] of [['istek', 'İstek'], ['yanit', 'YZ yanıtı'], ['alinti', 'YZ çıktısı']]) {
    if (!kayit.alanlar[ad]) continue;
    ekle(metinler, 'dt', etiket);
    ekle(metinler, 'dd', kayit.alanlar[ad]);
  }
  karneBenzerlikGoster();
}

function karneGoster() {
  const secim = $('karne-kayit');
  const kayitlar = proje().kayitlar;
  const konum = rapor.yz.find(k => kayitlar[k.sira] === karneKaydi) ?? rapor.yz[0];
  secim.replaceChildren();
  rapor.yz.forEach((k, i) => {
    const istek = k.alanlar.istek.trim();
    secenek(secim, k.sira, `${i + 1}. ${istek.slice(0, 65)}${istek.length > 65 ? '…' : ''}`);
  });
  if (konum) secim.value = konum.sira;
  $('karne-yok').hidden = Boolean(konum);
  $('karne-alan').hidden = !konum;
  const kayit = konum && kayitlar[konum.sira];
  if (kayit !== karneKaydi) karneKaydiSec(kayit);
  const panel = $('karne-ozet');
  panel.replaceChildren();
  if (konum) karneOzetiGoster(panel);
}

$('karne-kayit').addEventListener('change', olay => karneKaydiSec(proje().kayitlar[Number(olay.target.value)]));
karneAlanlari.dogrulama.addEventListener('change', karneKaynakGoster);
karneForm.addEventListener('input', () => { $('karne-durum').textContent = ''; });
karneAlanlari.aciklama.addEventListener('input', () => {
  karneBenzerlikGoster();
  karneIstemiTemizle();
  $('karne-yanit-form').reset();
  if (karneSinav) {
    karneSinav = undefined;
    karneSinaviGoster();
    $('karne-yanit-durum').textContent = 'Açıklaman değişti. Güncel açıklamayla yeni bir mini sınav hazırlayabilirsin.';
  }
});

karneForm.addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    karneKaydi.karne = kontrolKarti({ ...Object.fromEntries(new FormData(karneForm)), sinav: karneSinav });
    rapor = raporOlustur(proje());
    raporGoster();
    karneGoster();
    sakla('Kontrol kartı kaydedildi.');
    $('karne-durum').textContent = $('durum').textContent;
  } catch (hata) {
    $('karne-durum').textContent = hata.message;
  }
});

$('karne-istem-sec').addEventListener('click', () => {
  $('karne-istem').focus();
  $('karne-istem').select();
});
$('karne-ac').addEventListener('click', async () => {
  const istek = ++karneKopyalama;
  const mesaj = $('karne-istem-durum');
  let sonuc;
  try {
    sonuc = karneIstemi(karneKaydi.alanlar, karneAlanlari.aciklama.value);
  } catch (hata) {
    mesaj.textContent = hata.message;
    karneAlanlari.aciklama.focus();
    return;
  }
  const { istem, kirpildi } = sonuc;
  const alan = $('karne-istem');
  const kirpma = kirpildi ? ' İstek veya YZ yanıtı istem sınırına sığacak biçimde kısaltıldı.' : '';
  alan.value = istem;
  $('karne-istem-kutu').hidden = false;
  try {
    const kopyalama = navigator.clipboard?.writeText(istem);
    window.open('https://claude.ai/new', '_blank', 'noopener');
    if (!kopyalama) throw new Error('Pano kullanılamıyor.');
    await kopyalama;
    if (istek === karneKopyalama) mesaj.textContent = 'İstem kopyalandı. Claude’da yapıştır.' + kirpma;
  } catch {
    if (istek !== karneKopyalama) return;
    mesaj.textContent = 'Panoya erişilemedi. İstemi elle kopyalayabilirsin.' + kirpma;
    alan.focus();
    alan.select();
  }
});
$('karne-yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const { sorular, eksikler, atilan } = karneYanitiOku($('karne-yanit').value, karneAlanlari.aciklama.value);
    for (const soru of sorular) {
      soru.cevap = karneSinav?.sorular.find(oge => oge.tur === soru.tur && oge.soru === soru.soru)?.cevap ?? '';
    }
    if (sorular.length || eksikler.length) {
      karneSinav = { sorular, eksikler };
      karneSinaviGoster();
      $('karne-durum').textContent = '';
    }
    $('karne-yanit-durum').textContent = `${sorular.length} soru, ${eksikler.length} geri bildirim doğrulandı. ${atilan} geçersiz veya fazla öğe atıldı.`;
  } catch (hata) {
    $('karne-yanit-durum').textContent = hata.message;
  }
});

const YONERGE_ORNEK = `Mahalle parklarında su tasarrufu için bir gözlem raporu hazırla. Çalışma bireysel yapılmalıdır.
Rapor 1500 kelime (±%10, kaynakça hariç) olmalı. En az 5 akademik kaynak kullan ve APA 7 ile atıf yap.
Giriş, Yöntem, Bulgular ve Tartışma bölümlerini içermeli.
Times New Roman 12 punto, 1,5 satır aralığı ve 2,5 cm kenar boşluğu kullan.
Raporu PDF olarak Moodle üzerinden teslim et. Dosya adı: Soyad_ParkRaporu.pdf
Son teslim: 20 Aralık 2027 saat 17:00.
Yapay zekâ kullanırsan hangi aşamada kullandığını belirtmelisin.`;

const yonergeVerisi = () => proje().yonerge ?? { metin: '', gereksinimler: [], kaynakcaHaric: false };
const yonergeDurum = metin => { $('yonerge-durum').textContent = metin; };

function yonergeKontrolTemizle() {
  $('yonerge-sonuc').replaceChildren();
  $('yonerge-kontrol-durum').textContent = '';
}

function yonergeClaudeTemizle() {
  $('yonerge-istem-kutu').hidden = true;
  $('yonerge-istem').value = '';
  $('yonerge-claude-durum').textContent = '';
  $('yonerge-yanit').value = '';
  $('yonerge-yanit-durum').textContent = '';
}

function yonergeTemizle() {
  $('yonerge-form').reset();
  $('yonerge-madde-form').reset();
  yonergeDurum('');
  yonergeClaudeTemizle();
  yonergeKontrolTemizle();
}

function yonergePlani(gereksinimler) {
  const tarih = new Date();
  const bugun = [tarih.getFullYear(), tarih.getMonth() + 1, tarih.getDate()]
    .map((parca, i) => String(parca).padStart(i === 0 ? 4 : 2, '0')).join('-');
  return araHedefler(proje().teslim, bugun, gereksinimler);
}

function yonergeGoster() {
  const { metin, gereksinimler, kaynakcaHaric, guncelDegil } = yonergeVerisi();
  $('yonerge-metin').value = metin;
  $('yonerge-kaynakca').checked = kaynakcaHaric;
  const panel = $('yonerge-liste');
  panel.replaceChildren();
  if (!gereksinimler.length) ekle(panel, 'p', 'Yönergeden gereksinimleri çıkar veya kendi kontrol maddeni ekle.');
  else liste(panel, gereksinimler, (li, madde) => {
    const label = ekle(li, 'label');
    label.className = 'check';
    const kutu = ekle(label, 'input');
    kutu.type = 'checkbox';
    kutu.checked = madde.isaretli === true;
    const metinAlani = ekle(label, 'span');
    ekle(metinAlani, 'span', YONERGE_TURLERI[madde.tur]).className = 'koc-rozet';
    ekle(metinAlani, 'span', madde.metin);
    if (madde.koken === 'claude') ekle(metinAlani, 'span', ' · Claude önerisi');
    kutu.addEventListener('change', () => {
      madde.isaretli = kutu.checked;
      raporGoster();
      sakla('Yönerge işareti güncellendi.');
    });
    if (madde.kaynakCumle) {
      const kaynak = ekle(li, 'details');
      ekle(kaynak, 'summary', 'Yönergedeki ifade');
      ekle(kaynak, 'p', madde.kaynakCumle);
    }
    const sil = ekle(li, 'button', 'Sil');
    sil.type = 'button';
    sil.setAttribute('aria-label', 'Maddeyi sil · ' + madde.metin);
    sil.addEventListener('click', () => {
      const sira = Array.from(li.parentElement.children).indexOf(li);
      yonergeMaddeleriKaydet(gereksinimler.filter(g => g.id !== madde.id), 'Madde silindi.');
      const kalanlar = panel.querySelectorAll('input');
      (kalanlar[Math.min(sira, kalanlar.length - 1)] ??
        $('yonerge-madde')).focus();
    });
  });
  const uyarilar = yonergeUyarilari(gereksinimler, proje().teslim);
  if (guncelDegil) uyarilar.unshift('Yönerge metni değişti. Listeyi güncellemek için gereksinimleri yeniden çıkar.');
  $('yonerge-uyarilar').textContent = uyarilar.join(' ');
  $('yonerge-yz').hidden = !gereksinimler.some(m => m.tur === 'yz-kurali');
  const plan = yonergePlani(gereksinimler);
  $('yonerge-hedefler').replaceChildren();
  for (const hedef of plan.hedefler) {
    const satir = ekle($('yonerge-hedefler'), 'li');
    ekle(satir, 'time', hedef.tarih).dateTime = hedef.tarih;
    ekle(satir, 'span', ' · ' + hedef.metin);
  }
  $('yonerge-plan-durum').textContent = plan.uyarilar.join(' ');
  $('yonerge-ics').disabled = !plan.hedefler.length;
}

function yonergeMaddeleriKaydet(gereksinimler, mesaj) {
  proje().yonerge = { ...yonergeVerisi(), gereksinimler };
  yonergeGoster();
  yonergeKontrolTemizle();
  raporGoster();
  yonergeDurum(mesaj);
  sakla(mesaj);
}

function yonergeMetniYaz(metin) {
  const veri = yonergeVerisi();
  if (veri.metin === metin) return;
  const guncelDegil = veri.gereksinimler.some(m => m.koken !== 'elle');
  proje().yonerge = { ...veri, metin, guncelDegil };
  yonergeClaudeTemizle();
  yonergeKontrolTemizle();
  yonergeDurum('Güncel metni listeye yansıtmak için gereksinimleri çıkar.');
}

$('yonerge-metin').addEventListener('input', olay => yonergeMetniYaz(olay.target.value));
$('yonerge-metin').addEventListener('change', () => sakla('Yönerge metni güncellendi.'));
$('yonerge-ornek').addEventListener('click', () => {
  $('yonerge-metin').value = YONERGE_ORNEK;
  yonergeMetniYaz(YONERGE_ORNEK);
  sakla('Örnek yönerge yüklendi.');
  $('yonerge-metin').focus();
});
$('yonerge-dosya').addEventListener('change', async olay => {
  const alan = olay.target;
  const dosya = alan.files[0];
  alan.value = '';
  if (!dosya) return;
  const etkinProje = proje();
  const oncekiMetin = yonergeVerisi().metin;
  try {
    if (!/\.txt$/iu.test(dosya.name) || dosya.size > YONERGE_SINIRI * 4 + 3) {
      throw new Error('En çok 100.000 karakterlik bir .txt dosyası seç.');
    }
    const metin = await dosya.text();
    if (proje() !== etkinProje || yonergeVerisi().metin !== oncekiMetin) return;
    if (metin.length > YONERGE_SINIRI) throw new Error('Metin dosyası 100.000 karakteri aşıyor.');
    $('yonerge-metin').value = metin;
    yonergeMetniYaz(metin);
    sakla('Yönerge dosyadan yüklendi.');
    $('yonerge-metin').focus();
  } catch (hata) {
    if (proje() === etkinProje) yonergeDurum(hata.message);
  }
});

$('yonerge-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const metin = $('yonerge-metin').value;
  if (!metin.trim() && !yonergeVerisi().guncelDegil) {
    yonergeDurum('Önce ödev yönergesini yaz veya bir metin dosyası aç.');
    return;
  }
  yonergeMetniYaz(metin);
  const { gereksinimler } = yonergeCozumle(metin, proje().teslim);
  const veri = yonergeVerisi();
  const oncekiler = veri.guncelDegil ? veri.gereksinimler.filter(m => m.koken !== 'claude') : veri.gereksinimler;
  const maddeler = yonergeListeyiYenile(oncekiler, gereksinimler);
  delete veri.guncelDegil;
  yonergeMaddeleriKaydet(maddeler, `Yönergeden ${gereksinimler.length} gereksinim çıkarıldı.`);
});
$('yonerge-madde-form').addEventListener('submit', olay => {
  olay.preventDefault();
  const metin = $('yonerge-madde').value.trim();
  if (!metin) {
    yonergeDurum('Önce kontrol maddesini yaz.');
    return;
  }
  const { gereksinimler } = yonergeVerisi();
  const maddeler = yonergeBirlestir(gereksinimler, [{ tur: 'diger', metin, kaynakCumle: '', koken: 'elle' }]);
  yonergeMaddeleriKaydet(maddeler, maddeler.length > gereksinimler.length ? 'Madde eklendi.' : 'Bu madde zaten listede.');
  olay.target.reset();
});
$('yonerge-kaynakca').addEventListener('change', olay => {
  proje().yonerge = { ...yonergeVerisi(), kaynakcaHaric: olay.target.checked };
  yonergeKontrolTemizle();
  sakla('Sözcük sayımı tercihi güncellendi.');
});
$('yonerge-ics').addEventListener('click', () => {
  const { hedefler } = yonergePlani(yonergeVerisi().gereksinimler);
  if (!hedefler.length) return;
  indir('ara-hedefler.ics', 'text/calendar;charset=utf-8', araHedefIcs(hedefler, proje().baslik));
});
$('yonerge-kontrol').addEventListener('click', () => {
  yonergeKontrolTemizle();
  const taslak = rapor.taslaklar.at(-1);
  if (!taslak) {
    $('yonerge-kontrol-durum').textContent = 'Denetlemek için günlüğe önce bir taslak kaydı ekle.';
    return;
  }
  const { gereksinimler, kaynakcaHaric, guncelDegil } = yonergeVerisi();
  if (guncelDegil) {
    $('yonerge-kontrol-durum').textContent = 'Taslağı denetlemeden önce güncel yönergeden gereksinimleri çıkar.';
    return;
  }
  if (!gereksinimler.length) {
    $('yonerge-kontrol-durum').textContent = 'Önce yönergeden gereksinimleri çıkar veya kontrol maddesi ekle.';
    return;
  }
  const etiketler = { gecti: 'Geçti', kaldi: 'Kaldı', elle: 'Elle kontrol' };
  const sonuc = teslimOncesiKontrol(gereksinimler, taslak.alanlar.metin, { kaynakcaHaric });
  $('yonerge-kontrol-durum').textContent = `Taslak ${taslak.no} kontrol edildi.`;
  kocTablosu($('yonerge-sonuc'), ['Gereksinim', 'Sonuç', 'Açıklama'],
    sonuc.map(({ sonuc, aciklama }, i) => [gereksinimler[i].metin, etiketler[sonuc], aciklama]), 'Teslim öncesi kontrol');
});
$('yonerge-claude').addEventListener('click', async () => {
  const metin = yonergeVerisi().metin;
  if (!metin.trim()) {
    $('yonerge-claude-durum').textContent = 'Önce ödev yönergesini ekle.';
    return;
  }
  const { istem, kirpildi } = yonergeIstemi(metin);
  const alan = $('yonerge-istem');
  const etkinProje = proje();
  const uyari = kirpildi ? ' İsteme yönergenin yalnızca başlangıcı sığdı.' : '';
  alan.value = istem;
  $('yonerge-istem-kutu').hidden = false;
  window.open('https://claude.ai/new', '_blank', 'noopener');
  try {
    await navigator.clipboard.writeText(istem);
    if (proje() !== etkinProje || alan.value !== istem) return;
    $('yonerge-claude-durum').textContent = 'İstem panoya kopyalandı. Claude açılmazsa sohbet bağlantısını kullan.' + uyari;
  } catch {
    if (proje() !== etkinProje || alan.value !== istem) return;
    $('yonerge-claude-durum').textContent = 'Panoya erişilemedi. Seçili istemi elle kopyalayabilirsin.' + uyari;
    alan.focus();
    alan.select();
  }
});
$('yonerge-yanit-form').addEventListener('submit', olay => {
  olay.preventDefault();
  try {
    const { metin, gereksinimler, guncelDegil } = yonergeVerisi();
    if (guncelDegil) throw new Error('Önerileri eklemeden önce güncel yönergeden gereksinimleri çıkar.');
    const yanit = yonergeYanitiOku($('yonerge-yanit').value, metin);
    const maddeler = yonergeBirlestir(gereksinimler, yanit.gereksinimler);
    const eklenen = maddeler.length - gereksinimler.length;
    const mesaj = `${eklenen} Claude önerisi eklendi. ${yanit.atilan} geçersiz veya fazla öğe, ${yanit.gereksinimler.length - eklenen} tekrar atlandı.`;
    yonergeMaddeleriKaydet(maddeler, mesaj);
    $('yonerge-yanit-durum').textContent = mesaj;
  } catch (hata) {
    $('yonerge-yanit-durum').textContent = hata.message;
  }
});

kayitFormunuSifirla();
goster();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    if (!$('durum').textContent) durum('Çevrimdışı önbellek hazırlanamadı.');
  });
}
