'use strict';
// ---------- La charte : tout ce qui se change facilement est ici ----------
const COUL = { bleu: '#1e73be', bleuFonce: '#155a99', vert: '#6abd44', noir: '#353535', nuit: '#222222', or: '#f5c451', blanc: '#ffffff' };
const BANDEAU = { largeur: .85, opacite: .85 }; // part de la largeur, et transparence du bleu
const MOTS_TITRE = 4;
const SIGNATURE = "REM - L’autre Gironde 98.4 FM";
const MENTION_IA = 'Illustration générée par IA';
// Format : nom, largeur, hauteur, puis marges du haut et du bas que l'application recouvre (stories).
const FORMATS = { carre: ['Carré', 1500, 1500], portrait: ['Portrait', 1080, 1350], article: ['Article', 1920, 1080], story: ['Story', 1080, 1920, 250, 300] };
// Champs : [clé, nom affiché, exemple]
const MODELES = {
  titre: { nom: 'Titre', champs: [['titre', 'Titre (bandeau bleu)', 'Ce week-end'], ['sous', 'Seconde ligne (en or)', '26 et 27 décembre']] },
  chiffre: { nom: 'Grand chiffre', champs: [['surtitre', 'Lieu ou sujet', 'Sud-Gironde - Aide contre le froid'], ['chiffre', 'Chiffre', '254'], ['titre', 'Ce que dit le chiffre', 'Foyers aidés en 2025'], ['detail', 'Précision', '92 % vivent mieux un an après'], ['bas', 'Bande jaune du bas', "L'État arrête de financer cette aide fin 2027"]] },
  appel: { nom: 'Appel', champs: [['titre', 'Sujet et lieu (bandeau bleu)', 'Incendie à Baigneaux'], ['sous', 'Ce qu’on demande (en or)', 'Appel à témoignages'], ['detail', 'Consigne, en bas (facultatif)', 'Racontez-nous en commentaire']] },
  alerte: { nom: 'Alerte', champs: [['titre', 'Titre', 'Appel aux auditeurs'], ['sous', 'Seconde ligne (en or)', 'Vos infos, vos photos'], ['detail', 'Consigne', 'Signalez en commentaire']] },
};
const PLACES = { haut: 'En haut', bas: 'En bas', separe: 'Titre en haut, or en bas' };
const CADRAGES = { remplir: 'Remplir le format', entiere: 'Image entière' };
const VIDES = { bleu: 'Bleu', vert: 'Vert', noir: 'Anthracite' }; // couleur autour d'une image entière
const SIGNATURES = { pastille: 'Pastille blanche', logo: 'Logo', aucune: 'Aucune' };

// ---------- État ----------
const $ = id => document.getElementById(id), c = $('c'), x = c.getContext('2d');
const e = { format: 'carre', modele: 'titre', place: 'haut', signature: 'pastille', textes: {}, photo: null, cadrage: 'remplir', vide: 'bleu', zoom: 1, px: .5, py: .5, sombre: 0, tailles: {}, ia: false, credit: '' };
let W, H, U, SH, SB; // SH et SB : marges à laisser libres en haut et en bas. largeur, hauteur, et U = un centième du petit côté

// ---------- Textes ----------
// Espaces insécables, pour ne jamais laisser « ! » ou « % » seul en début de ligne.
// « week end » reste d'un seul tenant, même écrit sans tiret.
const propre = t => t.replace(/week[ -]end/gi, m => m.replace(' ', '\u00a0')).replace(/[ \u00a0\u202f]+([!?:;»%€])/g, '\u00a0$1').replace(/«[ \u00a0\u202f]*/g, '«\u00a0').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\d) (?=h\b)/gi, '$1\u00a0').replace(/'/g, '’').trim();
const vide = () => MODELES[e.modele].champs.every(([k]) => !(e.textes[k] || '').trim());
const exemple = () => vide() && !e.photo;
function texte(k) {
  if (exemple()) return propre(MODELES[e.modele].champs.find(f => f[0] === k)[2]);
  return propre(e.textes[k] || '');
}
// Taille choisie pour un texte, modèle par modèle : 1 est la taille normale.
const cleTaille = k => `${e.modele}.${k}`, tailleDe = k => e.tailles[cleTaille(k)] ?? 1;
const police = s => { x.font = `${s}px Anton`; };
function couper(t, max) {
  const lignes = [];
  for (const para of t.split('\n')) {
    let l = '';
    for (const mot of para.split(' ').filter(Boolean)) {
      const essai = l ? l + ' ' + mot : mot;
      if (l && x.measureText(essai).width > max) { lignes.push(l); l = mot; } else l = essai;
    }
    if (l) lignes.push(l);
  }
  return lignes;
}
// Garde le moins de lignes possible, tant que le texte reste assez grand. Puis équilibre les lignes.
function composer(t, taille, max, nbMax) {
  const mini = t.split('\n').length;
  for (let n = mini; n < nbMax; n++) { const m = ajuster(t, taille, max, n); if (m.s >= taille * .62) return m; }
  return ajuster(t, taille, max, Math.max(nbMax, mini));
}
// Applique le curseur « Taille du texte » : f > 1 agrandit, quitte à passer sur plus de lignes.
function composerA(t, taille, max, nbMax, f) {
  const m = composer(t, taille, max, nbMax);
  return f === 1 ? m : ajuster(t, m.s * f, max, f < 1 ? m.lignes.length : 9);
}
function ajuster(t, taille, max, voulu) {
  let s = taille, lignes;
  for (;; s *= .96) {
    police(s); lignes = couper(t, max);
    if (s < U || (lignes.length <= voulu && lignes.every(l => x.measureText(l).width <= max))) break;
  }
  let bas = max * .3, haut = max;
  for (let i = 0; i < 12 && lignes.length > 1; i++) {
    const m = (bas + haut) / 2, essai = couper(t, m);
    if (essai.length <= lignes.length && essai.every(l => x.measureText(l).width <= m)) haut = m; else bas = m;
  }
  lignes = couper(t, haut);
  return { s, lignes, larg: Math.max(...lignes.map(l => x.measureText(l).width)) };
}

// ---------- Dessin ----------
function rond(X, Y, L, h, r, coul) { x.fillStyle = coul; x.beginPath(); x.roundRect(X, Y, L, h, r); x.fill(); }
const ombre = (on, f = .55) => { x.shadowColor = on ? `rgba(0,0,0,${f})` : 'transparent'; x.shadowBlur = on ? U * 1.1 : 0; x.shadowOffsetY = on ? U * .3 : 0; };
function lignes(m, cx, y, coul, inter) {
  police(m.s); x.fillStyle = coul; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  // Une capitale Anton mesure environ 0,86 fois la taille : on la centre dans l'interligne.
  m.lignes.forEach((l, i) => x.fillText(l, cx, y + inter * i + inter / 2 + m.s * .43));
}

// Titre et Appel : la photo reste visible, sans voile de couleur.
const simple = () => e.modele === 'titre' || e.modele === 'appel';
function fond() {
  const alerte = e.modele === 'alerte';
  if (alerte) x.fillStyle = COUL.nuit;
  else if (e.photo && e.vide !== 'bleu') x.fillStyle = COUL[e.vide];
  else { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, COUL.bleu); g.addColorStop(1, COUL.bleuFonce); x.fillStyle = g; }
  x.fillRect(0, 0, W, H);
  if (!e.photo) return;
  const [L, h] = tailleImage(), X = (W - L) * (deborde(L, W) ? e.px : .5), Y = (H - h) * (deborde(h, H) ? e.py : .5);
  x.fillStyle = '#fff'; x.fillRect(X, Y, L, h);
  x.drawImage(e.photo, X, Y, L, h);
  // Les modèles pleins de texte posent un voile de couleur sur l'image, pour rester lisibles.
  if (!simple()) { x.globalAlpha = .72; x.fillStyle = alerte ? COUL.nuit : COUL.bleuFonce; x.fillRect(X, Y, L, h); x.globalAlpha = 1; }
  x.fillStyle = `rgba(0,0,0,${e.sombre})`; x.fillRect(X, Y, L, h);
}
// « Remplir » couvre tout le format ; « Image entière » montre tout et laisse du vide autour.
// L'image ne se déplace que dans le sens où elle dépasse. Là où il y a du vide, elle reste centrée.
const deborde = (image, format) => image - format > 1;
const mobile = () => { const [L, h] = tailleImage(); return deborde(L, W) || deborde(h, H); };
function tailleImage() {
  const k = Math[e.cadrage === 'entiere' ? 'min' : 'max'](W / e.photo.width, H / e.photo.height) * e.zoom;
  return [e.photo.width * k, e.photo.height * k];
}

function rayures(y, h) {
  x.save(); x.beginPath(); x.rect(0, y, W, h); x.clip(); x.fillStyle = COUL.nuit; x.fillRect(0, y, W, h); x.fillStyle = COUL.or;
  const p = U * 12;
  for (let X = -p; X < W + p; X += p) { x.beginPath(); x.moveTo(X, y + h); x.lineTo(X + p / 2, y + h); x.lineTo(X + p / 2 + h * .8, y); x.lineTo(X + h * .8, y); x.fill(); }
  x.restore();
}
function triangle(cx, y, h) {
  const d = h * .56, r = h * .07;
  x.fillStyle = x.strokeStyle = COUL.or; x.lineJoin = 'round'; x.lineWidth = r * 2;
  x.beginPath(); x.moveTo(cx, y + r); x.lineTo(cx + d - r, y + h - r); x.lineTo(cx - d + r, y + h - r); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = COUL.nuit; x.beginPath(); x.moveTo(cx - h * .075, y + h * .3); x.lineTo(cx + h * .075, y + h * .3); x.lineTo(cx + h * .045, y + h * .68); x.lineTo(cx - h * .045, y + h * .68); x.fill();
  x.beginPath(); x.arc(cx, y + h * .81, h * .07, 0, 7); x.fill();
}

// Un empilement de blocs centrés. S'il est trop haut pour la zone, tout rétrécit ensemble.
// bloc : { t, s (taille en U), n (lignes au plus), coul, maj, genre: 'bande' | 'triangle', av (espace avant) }
// Un bloc « souple » (triangle, grand chiffre) rétrécit pour laisser grandir les textes. ref : hauteur de zone à taille normale.
function pile(blocs, haut, bas, cale, ref = bas - haut) {
  const max = W * BANDEAU.largeur;
  blocs = blocs.filter(b => b.genre === 'triangle' || b.t);
  if (!blocs.length) return;
  const zone = bas - haut;
  let faits, total;
  const poser = (k, part, place = zone) => {
    faits = blocs.map((b, i) => {
      const av = i ? (b.av ?? 2) * U * k : 0;
      if (b.genre === 'triangle') return { b, av, h: b.s * U * k };
      const dedans = b.genre ? U * 2.5 : 0;
      const m = composerA(b.maj === false ? b.t : b.t.toLocaleUpperCase('fr'), b.s * U * k, max - dedans * 2, b.n || 2, part === null ? 1 : b.f > 1 ? 1 + (b.f - 1) * part : b.f);
      const inter = m.s * 1.2, marge = b.genre === 'bande' ? m.s * .16 : 0;
      return { b, av, h: inter * m.lignes.length + marge * 2, m, inter, marge };
    });
    total = faits.reduce((n, f) => n + f.av + f.h, 0);
    const g = faits.find(f => f.b.souple && !(f.b.f > 1));
    if (g && part !== null && total > place) {
      const q = Math.max(.4, 1 - (total - place) / g.h); total -= g.h * (1 - q); g.h *= q;
      if (g.m) { g.m.s *= q; g.inter *= q; }
    }
    return total <= place;
  };
  let k = 1; while (!poser(k, null, ref) && k > .15) k *= .96;
  // Les agrandissements demandés sont réduits ensemble, juste assez pour tenir dans la place disponible.
  for (let part = 1; !poser(k, part) && part > 0; part = Math.max(0, part - .02));
  while (total > zone && k > .15) { k *= .96; poser(k, 0); }
  let y = cale === 'haut' ? haut : cale === 'bas' ? bas - total : haut + (bas - haut - total) / 2;
  for (const f of faits) {
    y += f.av;
    if (f.b.genre === 'triangle') triangle(W / 2, y, f.h);
    else {
      if (f.b.genre) {
        x.globalAlpha = e.photo ? BANDEAU.opacite : 1;
        rond((W - max) / 2, y, max, f.h, U * .6, COUL.bleu); x.globalAlpha = 1; ombre(true, .45);
      } else if (e.photo) ombre(true, .7);
      lignes(f.m, W / 2, y + f.marge, f.b.coul, f.inter); ombre(false);
    }
    y += f.h;
  }
}

// La signature et la mention sont dessinées en dernier. basY : bas de la pastille.
const hSign = () => e.signature === 'logo' ? U * 17 : e.signature === 'pastille' ? U * 7.6 : 0;
function signer(basY) {
  const h = hSign();
  if (e.signature === 'pastille') {
    police(U * 4.3); const L = x.measureText(SIGNATURE).width + U * 7.5;
    rond((W - L) / 2, basY - h, L, h, h / 2, COUL.blanc);
    lignes({ s: U * 4.3, lignes: [SIGNATURE] }, W / 2, basY - h, COUL.bleu, h);
  } else if (e.signature === 'logo') { const l = $('logo'), L = h * l.naturalWidth / l.naturalHeight; x.drawImage(l, (W - L) / 2, basY - h, L, h); }
}
function mention(basY, coul) {
  const t = [e.ia ? MENTION_IA : '', e.credit.trim()].filter(Boolean).join(' - '); if (!t) return;
  // Sur sa propre ligne, tout en bas à droite, pour ne pas toucher la signature.
  let s = U * 1.9; const f = () => { x.font = `600 ${s}px Roboto,"Segoe UI",Arial,sans-serif`; };
  f(); while (x.measureText(t).width > W - U * 5 && s > U) { s *= .95; f(); }
  x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.fillStyle = coul; if (coul === COUL.blanc) ombre(true, .9);
  x.fillText(t, W - U * 2.5, basY); ombre(false);
}
const aMention = () => e.ia || !!e.credit.trim();

function dessiner() {
  const [, w, h, sh = 0, sb = 0] = FORMATS[e.format]; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  W = w; H = h; SH = sh; SB = sb; U = Math.min(w, h) / 100;
  fond();
  const t = texte, pied = SB + U * (aMention() ? 6.2 : 4.5), hs = hSign();
  if (simple()) {
    const dessus = H - pied - hs - (hs ? U * 3 : 0);
    const haut = SH + U * 4.5, titre = { t: t('titre'), f: tailleDe('titre'), s: 10.5, n: 3, coul: COUL.blanc, genre: 'bande' }, or = { t: t('sous'), f: tailleDe('sous'), s: 7.2, n: 2, coul: COUL.or, av: 1.2 };
    const consigne = { t: e.modele === 'appel' ? t('detail') : '', f: tailleDe('detail'), s: 5.4, n: 2, coul: COUL.blanc, maj: false, av: 1 };
    if (e.place === 'bas') pile([titre, or, consigne], haut, dessus, 'bas');
    else {
      const separe = e.place === 'separe', milieu = haut + (dessus - haut) * (separe ? .6 : consigne.t ? .78 : 1);
      pile(separe ? [titre] : [titre, or], haut, milieu, 'haut'); pile(separe ? [or, consigne] : [consigne], milieu, dessus, 'bas');
    }
    signer(H - pied); mention(H - SB - U * 2, COUL.blanc);
  } else if (e.modele === 'chiffre') {
    const bas = t('bas'); let hb = 0, hb1 = 0, m;
    if (bas) {
      const compose = f => composerA(bas.toLocaleUpperCase('fr'), 5.6 * U, Math.min(W * .9, U * 150), 2, f), m1 = compose(1);
      m = compose(Math.min(tailleDe('bas'), 1.4)); hb1 = (m.s * m.lignes.length - m1.s * m1.lignes.length) * 1.25; // place prise en plus par la bande
      hb = m.s * 1.25 * m.lignes.length + U * 3 + hs + (hs ? U * 1.5 : 0) + (aMention() ? U * 5 : U * 2.5) + SB;
      x.fillStyle = COUL.or; x.fillRect(0, H - hb, W, hb);
      lignes(m, W / 2, H - hb + U * 2, COUL.noir, m.s * 1.25);
    }
    const p = bas ? SB + (aMention() ? U * 5 : U * 2.8) : pied;
    const finC = H - (bas ? hb : pied + hs) - U * 3;
    pile([{ t: t('surtitre'), f: tailleDe('surtitre'), s: 5.2, n: 2, coul: COUL.blanc }, { t: t('chiffre'), f: tailleDe('chiffre'), s: 44, n: 1, souple: true, coul: COUL.blanc, av: 0 }, { t: t('titre'), f: tailleDe('titre'), s: 8.5, n: 2, coul: COUL.blanc, av: 0 }, { t: t('detail'), f: tailleDe('detail'), s: 5.6, n: 2, coul: COUL.blanc, maj: false, av: 1 }], SH + U * 4, finC, 'centre', finC + hb1 - SH - U * 4);
    signer(H - p); mention(H - SB - U * 1.8, bas ? COUL.noir : COUL.blanc);
  } else {
    const r = U * 8; rayures(0, r); rayures(H - r, r);
    const bord = Math.max(r, SB), p = bord + U * (aMention() ? 5 : 3.5);
    pile([{ genre: 'triangle', s: 34, souple: true }, { t: t('titre'), f: tailleDe('titre'), s: 15, n: 2, coul: COUL.blanc, av: 3 }, { t: t('sous'), f: tailleDe('sous'), s: 8, n: 2, coul: COUL.or, av: 1 }, { t: t('detail'), f: tailleDe('detail'), s: 5, n: 2, coul: COUL.blanc, maj: false, av: 1 }], Math.max(r, SH) + U * 4, H - p - hs - U * 3, 'centre');
    signer(H - p); mention(H - bord - U * 1.6, COUL.blanc);
  }
  if (exemple()) { x.save(); x.globalAlpha = .55; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.restore(); }
}

// ---------- Vérifications avant publication ----------
function verifier() {
  const a = [], tout = [...MODELES[e.modele].champs.map(([k]) => e.textes[k] || ''), e.credit].join('\n');
  if (/radio[\s-]+entre[\s-]+deux[\s-]+mers/i.test(tout)) a.push('« Radio Entre-Deux-Mers » est l’ancien nom. Écris « REM ».');
  if (/[—–]/.test(tout)) a.push('Pas de tiret long dans les publications. Mets un tiret court ou un point.');
  const mots = (e.textes.titre || '').split(/\s+/).filter(m => /[\p{L}\p{N}]/u.test(m)).length;
  if (simple() && mots > MOTS_TITRE) a.push(`Titre de ${mots} mots : la charte en prévoit ${MOTS_TITRE} au plus. Mets le reste dans la seconde ligne.`);
  if (e.photo && !e.ia && !e.credit.trim()) a.push('Indique le crédit de la photo, ou coche « Illustration générée par IA ».');
  if (e.signature === 'aucune') a.push('Le visuel n’est pas signé REM.');
  $('alertes').replaceChildren(...a.map(m => Object.assign(document.createElement('li'), { textContent: m }))); $('alertes').hidden = !a.length;
}
let prevu = 0;
function maj() {
  if (prevu) return;
  prevu = requestAnimationFrame(() => {
    prevu = 0; dessiner(); verifier();
    $('b-enr').disabled = $('b-copier').disabled = exemple();
    const glisse = !!e.photo && mobile(); c.classList.toggle('photo', glisse); c.style.touchAction = glisse ? 'none' : '';
    $('aide').textContent = exemple() ? 'Exemple : choisis une image ou écris ton texte.' : glisse ? 'Glisse l’image pour la recadrer.' : '';
    $('cadre').hidden = $('b-retirer').hidden = !e.photo; $('b-photo').textContent = e.photo ? "Changer l'image" : 'Choisir une image';
    $('b-vide').hidden = e.cadrage !== 'entiere' || e.modele === 'alerte'; $('place').hidden = !simple();
  });
}

// ---------- Commandes ----------
function boutons(id, liste, cle, apres) {
  for (const [k, v] of Object.entries(liste)) {
    const b = document.createElement('button'); b.textContent = Array.isArray(v) ? v[0] : v.nom || v; if (Array.isArray(v)) b.title = `${v[1]} × ${v[2]} pixels`;
    b.setAttribute('aria-pressed', e[cle] === k);
    b.onclick = () => { e[cle] = k; for (const f of $(id).children) f.setAttribute('aria-pressed', f === b); apres?.(); maj(); };
    $(id).append(b);
  }
}
function champs() {
  $('champs').replaceChildren(...MODELES[e.modele].champs.map(([k, nom, ex]) => {
    const l = document.createElement('label'), z = document.createElement('textarea'); l.className = 'champ'; l.textContent = nom;
    z.rows = 1; z.placeholder = ex; z.value = e.textes[k] || ''; z.dataset.cle = k; z.oninput = () => { e.textes[k] = z.value; z.rows = Math.min(4, z.value.split('\n').length); maj(); }; l.append(z);
    const g = document.createElement('div'), n = document.createElement('label'), q = document.createElement('input'); g.className = 'texte'; n.className = 'reglage'; n.textContent = 'Taille';
    Object.assign(q, { type: 'range', min: .5, max: 1.8, step: .02, value: tailleDe(k) }); q.setAttribute('aria-label', `Taille : ${nom}`);
    q.oninput = () => { e.tailles[cleTaille(k)] = +q.value; maj(); }; q.ondblclick = () => { q.value = 1; q.oninput(); };
    n.append(q); g.append(l, n); return g;
  }));
}
const recentrer = () => { e.zoom = $('zoom').value = 1; e.px = e.py = .5; };
boutons('cadrages', CADRAGES, 'cadrage', recentrer); boutons('vides', VIDES, 'vide'); boutons('formats', FORMATS, 'format'); boutons('modeles', MODELES, 'modele', champs); boutons('places', PLACES, 'place'); boutons('signatures', SIGNATURES, 'signature'); champs();
for (const k of ['zoom', 'sombre']) $(k).oninput = ev => { e[k] = +ev.target.value; maj(); };
$('ia').onchange = ev => { e.ia = ev.target.checked; maj(); };
$('credit').oninput = ev => { e.credit = ev.target.value; maj(); };
const dire = t => { $('msg').textContent = t; };

let demande = 0;
async function ouvrir(f) {
  if (!f) return;
  const n = ++demande, url = URL.createObjectURL(f), im = new Image();
  try {
    im.src = url; await im.decode(); if (n !== demande) return;
    if (!im.naturalWidth) throw 0;
    // Les très grandes photos sont réduites une fois, pour que l'aperçu reste rapide.
    const k = Math.min(1, 4000 / Math.max(im.naturalWidth, im.naturalHeight)), t = document.createElement('canvas');
    t.width = Math.round(im.naturalWidth * k); t.height = Math.round(im.naturalHeight * k); t.getContext('2d').drawImage(im, 0, 0, t.width, t.height);
    e.photo = t; recentrer();
    // Une nouvelle image n'a ni le crédit ni l'origine de la précédente.
    e.credit = $('credit').value = ''; e.ia = $('ia').checked = false;
    dire(Math.min(t.width, t.height) < 800 ? 'Cette image est petite : elle risque d’être floue.' : 'L’image reste sur ton appareil : rien n’est envoyé.'); maj();
  } catch { if (n === demande) dire('Cette image ne s’ouvre pas. Essaie un fichier JPG ou PNG. Les photos HEIC d’iPhone s’ouvrent dans Safari.'); }
  finally { URL.revokeObjectURL(url); }
}
$('b-photo').onclick = () => $('fichier').click();
$('fichier').onchange = ev => { ouvrir(ev.target.files[0]); ev.target.value = ''; };
$('b-retirer').onclick = () => { demande++; e.photo = null; e.credit = $('credit').value = ''; e.ia = $('ia').checked = false; maj(); };
addEventListener('dragover', ev => { ev.preventDefault(); $('scene').classList.add('sur'); });
addEventListener('dragleave', ev => { if (!ev.relatedTarget) $('scene').classList.remove('sur'); });
addEventListener('drop', ev => { ev.preventDefault(); $('scene').classList.remove('sur'); ouvrir(ev.dataTransfer.files[0]); });
addEventListener('paste', ev => { const f = [...ev.clipboardData.files].find(f => f.type.startsWith('image/')); if (f) { ev.preventDefault(); ouvrir(f); } });

// Recadrage : à la souris, au doigt ou avec les flèches du clavier.
function bouger(dx, dy) {
  const [L, h] = tailleImage(), mx = W - L, my = H - h, borne = v => Math.min(1, Math.max(0, v));
  if (deborde(L, W)) e.px = borne(e.px + dx / mx); if (deborde(h, H)) e.py = borne(e.py + dy / my); maj();
}
let pris = null;
c.onpointerdown = ev => { if (e.photo) { pris = [ev.clientX, ev.clientY]; c.setPointerCapture(ev.pointerId); } };
c.onpointermove = ev => { if (!pris || !e.photo) return; const k = W / c.clientWidth; bouger((ev.clientX - pris[0]) * k, (ev.clientY - pris[1]) * k); pris = [ev.clientX, ev.clientY]; };
c.onpointerup = c.onpointercancel = () => { pris = null; };
c.onkeydown = ev => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (d && e.photo) { ev.preventDefault(); bouger(d[0] * U * 2, d[1] * U * 2); } };

// ---------- Sortie ----------
const enBlob = (type, q) => new Promise((ok, non) => { dessiner(); c.toBlob(b => b ? ok(b) : non(new Error('vide')), type, q); });
function nomFichier() {
  const t = MODELES[e.modele].champs.map(([k]) => e.textes[k] || '').join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
  return `${t || 'visuel'}-rem-${e.format}.jpg`;
}
$('b-enr').onclick = async () => {
  try {
    const b = await enBlob('image/jpeg', .92), nom = nomFichier(), f = new File([b], nom, { type: 'image/jpeg' });
    // Sur téléphone, le menu de partage permet d'enregistrer dans les photos ou d'envoyer directement.
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; } catch (x) { if (x.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    dire(`Enregistré : ${nom}`);
  } catch { dire('L’image n’a pas pu être enregistrée. Réessaie.'); }
};
$('b-copier').onclick = async () => {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': enBlob('image/png') })]); dire('Image copiée. Colle-la dans ton article ou ta publication.'); }
  catch { dire('La copie n’est pas possible ici. Utilise « Enregistrer l’image ».'); }
};

Promise.all([document.fonts.load('40px Anton', 'ÉA'), $('logo').decode().catch(() => {})]).finally(maj);
