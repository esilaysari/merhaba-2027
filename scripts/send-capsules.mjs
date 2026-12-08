// Zaman kapsülü gönderici: tarihi gelen kapsülleri e-postayla yollar.
// GitHub Actions her sabah çalıştırır (bkz. .github/workflows/kapsul.yml).
// Gerekli ortam değişkenleri:
//   FIREBASE_SERVICE_ACCOUNT  -> servis hesabı JSON'unun tamamı
//   SMTP_USER, SMTP_PASS      -> gönderen e-posta ve uygulama şifresi
//   SMTP_HOST (ops., varsayılan smtp.gmail.com), SMTP_PORT (ops., 465)
//   SITE_URL (ops.)           -> e-postadaki "panoya git" bağlantısı
//   DRY_RUN=1 (ops.)          -> göndermeden sadece listeler

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';

const need = ['FIREBASE_SERVICE_ACCOUNT', 'SMTP_USER', 'SMTP_PASS'];
const missing = need.filter((k) => !process.env[k]);
if (missing.length) {
  console.error('Eksik ortam değişkeni: ' + missing.join(', '));
  process.exit(1);
}

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const DRY = process.env.DRY_RUN === '1';
const SITE = process.env.SITE_URL || '';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT || 465),
  secure: Number(process.env.SMTP_PORT || 465) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const CATS = { hedef: ['Hedefim', '#ffe873'], hayal: ['Hayalim', '#c9e4ff'], aliskanlik: ['Yeni alışkanlığım', '#c8f0c4'],
  ogren: ['Öğrenmek istediğim', '#ffd0de'], yer: ['Gitmek istediğim yer', '#ffd9b0'], motto: ['Mottom', '#e4d6ff'] };
// E-posta istemcileri desenleri göstermediği için her temanın düz rengi
const THEMES = { mantar: ['#b88a55', '#7a5530'], tahta: ['#2f4a3a', '#6b4a2b'], gece: ['#1f2a4a', '#111a33'],
  pembe: ['#f6c9d3', '#e79aae'], gok: ['#bfe0f5', '#8cc3e6'], kraft: ['#c9a77c', '#9c7a50'],
  beyaz: ['#fbfaf7', '#d9d4c7'], lavanta: ['#ddd0f3', '#9b86c9'], nane: ['#bfe8d6', '#6fbfa0'],
  seftali: ['#ffcdb5', '#f0a07a'], limon: ['#fbe57d', '#e0c341'], gunbatimi: ['#e45d7a', '#7a3b5e'],
  deniz: ['#14506f', '#0d3b56'], kar: ['#cfe3f2', '#9fbfd9'], ekose: ['#b3262a', '#5c1414'],
  altin: ['#e2bd5f', '#a8842e'], cam: ['#173f2b', '#0f2a1c'], yildiz: ['#1c2244', '#0c1128'],
  sus: ['#a3182a', '#6b0f1b'], kartanesi: ['#8cb9e0', '#4f86b8'], kamis: ['#d7263d', '#8f1626'],
  fisek: ['#0f1028', '#05061a'], konfeti: ['#1d1a2e', '#0e0c1c'] };
// Kendi fotoğrafını zemin yapanlar ("foto") e-postada varsayılan mantar renginde görünür.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const okColor = (c) => /^#[0-9a-f]{6}$/i.test(c || '');

function emailHtml(p, createdAt) {
  const [bg, fr] = THEMES[p.theme] || THEMES.mantar;
  const when = createdAt ? createdAt.toDate().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'bir süre önce';
  const notes = (p.items || []).map((it) => {
    const [label, catColor] = CATS[it.c] || CATS.hedef;
    const color = okColor(it.col) ? it.col : catColor;
    return `<div style="display:inline-block;vertical-align:top;width:170px;margin:8px;padding:14px 12px;background:${color};color:#1d2433;font-family:Arial,sans-serif;box-shadow:0 3px 8px rgba(0,0,0,.2)">
      ${it.e ? `<div style="font-size:28px;line-height:1">${esc(it.e)}</div>` : ''}
      <div style="font-size:11px;font-weight:bold;opacity:.65;margin:4px 0">${esc(label)}</div>
      <div style="font-size:16px;line-height:1.3">${esc(it.t)}</div></div>`;
  }).join('');
  return `<!DOCTYPE html><html><body style="margin:0;background:#f4efe6;padding:24px 12px">
  <div style="max-width:640px;margin:0 auto;font-family:Arial,sans-serif;color:#1d2433">
    <p style="font-size:16px">Merhaba${p.name ? ' ' + esc(p.name) : ''} 👋</p>
    <p style="font-size:16px;line-height:1.5">${esc(when)} tarihinde kendine bir zaman kapsülü bırakmıştın. Açılma günü geldi! İşte o gün hayal ettiğin 2027:</p>
    <div style="background:${bg};border:10px solid ${fr};border-radius:14px;padding:18px;text-align:center">
      <div style="display:inline-block;background:#fffdf6;padding:12px 26px;margin-bottom:8px">
        <div style="font-size:44px;font-weight:bold;color:#e2483d;line-height:1">2027</div>
        ${p.name ? `<div style="font-size:18px;font-weight:bold">${esc(p.name)}</div>` : ''}
        ${p.word ? `<div style="display:inline-block;margin-top:6px;background:#1d2433;color:#fffdf6;padding:3px 12px;border-radius:99px;font-size:13px;font-weight:bold">${esc(p.word)}</div>` : ''}
      </div>
      <div>${notes}</div>
    </div>
    <p style="font-size:16px;line-height:1.5">Hangilerini gerçekleştirdin? Hangileri hâlâ yolda? Kendine gurur payı bırakmayı unutma. 🌱</p>
    ${SITE ? `<p><a href="${esc(SITE)}" style="display:inline-block;background:#e2483d;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Yeni panonu hazırla</a></p>` : ''}
    <p style="font-size:12px;color:#5b6170">Bu e-postayı kendi isteğinle kurduğun zaman kapsülü nedeniyle aldın. Adresin gönderimden sonra sistemden silindi.</p>
  </div></body></html>`;
}

function emailText(p) {
  const lines = (p.items || []).map((it) => `- ${(CATS[it.c] || CATS.hedef)[0]}: ${it.e ? it.e + ' ' : ''}${it.t}`);
  return `Zaman kapsülün açıldı!\n\n2027${p.name ? ' — ' + p.name : ''}${p.word ? '\nKelimen: ' + p.word : ''}\n\n${lines.join('\n')}\n`;
}

const due = await db.collection('kapsuller')
  .where('sent', '==', false)
  .where('sendAt', '<=', Timestamp.now())
  .limit(200)
  .get();

console.log(`Gönderilecek kapsül: ${due.size}${DRY ? ' (deneme modu)' : ''}`);
let ok = 0, fail = 0;

for (const doc of due.docs) {
  const k = doc.data();
  try {
    if (DRY) { console.log(`• ${doc.id} -> ${k.email}`); continue; }
    await transporter.sendMail({
      from: `"Merhaba 2027" <${process.env.SMTP_USER}>`,
      to: k.email,
      subject: '⏳ Zaman kapsülün açıldı: 2027 panon',
      text: emailText(k.pano || {}),
      html: emailHtml(k.pano || {}, k.createdAt),
    });
    // Gönderildi olarak işaretle ve e-posta adresini sil
    await doc.ref.update({ sent: true, sentAt: FieldValue.serverTimestamp(), email: FieldValue.delete() });
    ok++;
  } catch (err) {
    fail++;
    console.error(`Hata (${doc.id}):`, err.message);
  }
}

console.log(`Bitti. Gönderilen: ${ok}, hatalı: ${fail}`);
process.exit(fail ? 1 : 0);
