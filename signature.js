'use strict';
// ---------- Ce qui se change facilement ----------
const BLEU = '#497cbf', VERT = '#6abd44', BLANC = '#ffffff';
const L = 500, H = 150; // toutes les mesures du dessin sont dans ce repère
const TAILLES = { 1: 'Normale (500 × 150)', 2: 'Grande (1000 × 300)' };
const FONDS = { damier: 'Transparence', blanc: 'Sur blanc', sombre: 'Sur sombre' };
// Champs : [clé, nom affiché, exemple, texte de départ]
const CHAMPS = [['prenom', 'Prénom', 'Prénom'], ['nom', 'Nom', 'Nom'], ['fonction', 'Fonction', 'Fonction à REM'], ['tel', 'Téléphone', '05 00 00 00 00'], ['mail', 'Adresse mail', 'prenom@remradio.fr'], ['site', 'Site', 'www.remradio.fr', 'www.remradio.fr']];
const ROND = { x: 88.2, y: 75.3, r: 59.3 }, TEXTE = 220.5, FIN = 392; // FIN : le texte s'arrête avant le logo

const $ = id => document.getElementById(id), c = $('c'), x = c.getContext('2d');
const e = { textes: Object.fromEntries(CHAMPS.map(f => [f[0], f[3] || ''])), photo: null, origine: null, detouree: false, decor: true, zoom: 1, px: 0, py: 0, taille: '1', fond: 'damier' };
const exemple = () => !e.photo && CHAMPS.every(f => e.textes[f[0]].trim() === (f[3] || ''));
const t = k => (exemple() ? CHAMPS.find(f => f[0] === k)[2] : e.textes[k]).trim().replace(/'/g, '’');

// ---------- Dessin ----------
function ecrire(texte, X, y, taille, gras, coul, max, espace = 0) {
  const f = s => { x.font = `${gras} ${s}px Montserrat`; x.letterSpacing = `${espace * s / taille}px`; };
  f(taille); const l = x.measureText(texte).width; if (l > max) f(taille * max / l);
  x.fillStyle = coul; x.textBaseline = 'alphabetic'; x.fillText(texte, X, y); x.letterSpacing = '0px';
}
// Pictogrammes de 11 de large, centrés sur (cx, cy).
const PICTOS = {
  tel(cx, cy) { x.save(); x.translate(cx - 6, cy - 6); x.scale(.5, .5); x.fill(new Path2D('M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.4 11.4 0 0 0 .57 3.6 1 1 0 0 1-.25 1z')); x.restore(); },
  mail(cx, cy) { x.beginPath(); x.roundRect(cx - 5.5, cy - 4, 11, 8, 1); x.fill(); x.strokeStyle = BLEU; x.lineWidth = .9; x.beginPath(); x.moveTo(cx - 5.3, cy - 3); x.lineTo(cx, cy + 1); x.lineTo(cx + 5.3, cy - 3); x.stroke(); },
  site(cx, cy) {
    x.strokeStyle = BLANC; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, 4.7, 0, 7); x.stroke();
    x.beginPath(); x.ellipse(cx, cy, 2.1, 4.7, 0, 0, 7); x.moveTo(cx - 4.4, cy - 1.6); x.lineTo(cx + 4.4, cy - 1.6); x.moveTo(cx - 4.4, cy + 1.6); x.lineTo(cx + 4.4, cy + 1.6); x.stroke();
  },
};
// Photo ordinaire : elle remplit le rond. Photo détourée : posée en bas du rond, devant le dégradé.
function cadre() {
  const d = ROND.r * 2, p = e.photo, k = (e.detouree ? d * .92 / p.height : d / Math.min(p.width, p.height)) * e.zoom;
  const l = p.width * k, h = p.height * k;
  const mx = e.detouree ? (d + l) / 2 - 10 : (l - d) / 2, my = e.detouree ? (d + h) / 2 - 10 : (h - d) / 2, borne = (v, m) => Math.min(m, Math.max(-m, v));
  e.px = borne(e.px, mx); e.py = borne(e.py, my);
  const base = e.detouree ? ROND.y + ROND.r - h : ROND.y - h / 2;
  return [ROND.x - l / 2 + e.px, base + e.py, l, h];
}
function dessiner(ech) {
  c.width = L * ech; c.height = H * ech; // remet aussi le fond à zéro : il est transparent
  x.setTransform(ech, 0, 0, ech, 0, 0); x.imageSmoothingQuality = 'high'; x.textAlign = 'left';
  x.fillStyle = VERT; x.beginPath(); x.roundRect(0, 0, 74.7, 80, [0, 15, 0, 0]); x.fill(); x.beginPath(); x.roundRect(0, 70, 82.7, 80, [0, 0, 14, 0]); x.fill();
  x.fillStyle = BLEU; x.beginPath(); x.roundRect(167.3, 0, L - 167.3, H, [75, 0, 0, 75]); x.fill();

  const g = x.createLinearGradient(ROND.x - ROND.r, 0, ROND.x + ROND.r, 0); g.addColorStop(0, BLEU); g.addColorStop(1, VERT);
  x.fillStyle = g; x.beginPath(); x.arc(ROND.x, ROND.y, ROND.r, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(ROND.x, ROND.y, ROND.r, 0, 7); x.clip();
  if (e.photo) x.drawImage(e.photo, ...cadre());
  else { x.fillStyle = '#ffffffb0'; x.beginPath(); x.arc(ROND.x, 62, 19, 0, 7); x.fill(); x.beginPath(); x.ellipse(ROND.x, 128, 38, 40, 0, 0, 7); x.fill(); }
  x.restore();

  const nom = [t('prenom'), t('nom').toLocaleUpperCase('fr')].filter(Boolean).join(' '), fonction = t('fonction');
  ecrire(nom, TEXTE, fonction ? 41 : 48, 18.2, 600, BLANC, FIN - TEXTE, -.55);
  if (fonction) {
    x.font = '600 8px Montserrat'; const l = Math.min(FIN - TEXTE, Math.max(72.3, x.measureText(fonction).width + 18));
    x.fillStyle = BLANC; x.beginPath(); x.roundRect(TEXTE - .5, 49, l, 14, 3.8); x.fill();
    x.textAlign = 'center'; ecrire(fonction, TEXTE - .5 + l / 2, 58.9, 8, 600, BLEU, l - 12); x.textAlign = 'left';
  }
  const infos = ['tel', 'mail', 'site'].filter(k => t(k));
  infos.forEach((k, i) => { const y = 82.6 + (i + (3 - infos.length) / 2) * 13.2; x.fillStyle = BLANC; PICTOS[k](222.7, y); ecrire(t(k), 233.5, y + 3.1, 8.6, 400, BLANC, FIN - 233.5, .5); });
  const logo = $('logo'); if (logo.naturalWidth) x.drawImage(logo, 399, 32, 94, 94 * logo.naturalHeight / logo.naturalWidth);
}
let prevu = 0;
function maj() {
  prevu ||= requestAnimationFrame(() => {
    prevu = 0; dessiner(3);
    const ex = exemple(); $('b-enr').disabled = $('b-copier').disabled = ex || e.occupe;
    $('aide').textContent = ex ? 'Exemple : remplis tes informations.' : e.occupe ? '' : e.photo ? 'Glisse la photo pour la placer dans le rond.' : 'Il reste à choisir une photo.';
    $('etat').textContent = e.etat || ''; $('etat').hidden = !e.etat;
    $('b-retirer').hidden = $('l-zoom').hidden = !e.photo; $('b-photo').textContent = e.photo ? 'Changer la photo' : 'Choisir une photo';
    c.classList.toggle('photo', !!e.photo); c.style.touchAction = e.photo ? 'none' : '';
    $('scene').className = `f-${e.fond}`;
  });
}

// ---------- Commandes ----------
function boutons(id, liste, cle) {
  for (const [k, nom] of Object.entries(liste)) {
    const b = document.createElement('button'); b.textContent = nom; b.setAttribute('aria-pressed', e[cle] === k);
    b.onclick = () => { e[cle] = k; for (const f of $(id).children) f.setAttribute('aria-pressed', f === b); maj(); };
    $(id).append(b);
  }
}
boutons('fonds', FONDS, 'fond'); boutons('tailles', TAILLES, 'taille');
for (const [k, nom, ex] of CHAMPS) {
  const l = document.createElement('label'), z = document.createElement('input'); l.className = 'champ'; l.textContent = nom;
  Object.assign(z, { type: 'text', placeholder: ex, value: e.textes[k], autocomplete: 'off' }); z.dataset.cle = k; z.oninput = () => { e.textes[k] = z.value; maj(); }; l.append(z); $('champs').append(l);
}
$('zoom').oninput = ev => { e.zoom = +ev.target.value; maj(); };
// etat : ce qui se passe avec la photo, affiché en gras sous l'aperçu.
const dire = m => { $('msg').textContent = m; };
const direPhoto = m => { e.etat = m; maj(); };

// Rogne le vide autour d'une photo détourée. Renvoie null si la photo n'a pas de transparence.
function rogner(t) {
  const w = t.width, h = t.height, d = t.getContext('2d').getImageData(0, 0, w, h).data; let g = w, r = -1, haut = h, b = -1, vides = 0;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) if (d[(y * w + X) * 4 + 3] > 20) { if (X < g) g = X; if (X > r) r = X; if (y < haut) haut = y; b = y; } else vides++;
  if (vides < w * h * .02 || r < 0) return null;
  const n = document.createElement('canvas'); n.width = r - g + 1; n.height = b - haut + 1; n.getContext('2d').drawImage(t, -g, -haut); return n;
}
let demande = 0;
// Choisit la version à montrer : déjà détourée, détourée ici, ou avec son décor.
async function placer(n) {
  const p = e.origine; let net = rogner(p), mot = 'Photo déjà détourée : le dégradé apparaît derrière.';
  if (!net) {
    poser(p, false); mot = 'Photo avec son décor : elle remplit le rond.';
    if (e.decor) {
      e.occupe = true; direPhoto('Je retire le décor… La première fois, cela peut prendre une minute.');
      await new Promise(ok => setTimeout(ok, 60)); // laisse le message s'afficher
      try { const d = await detourer(p); if (n !== demande) return; net = d && rogner(d); mot = net ? 'Décor remplacé. Vérifie bien le contour des cheveux.' : 'Aucune personne trouvée : la photo garde son décor.'; }
      catch (x) { console.error(x); if (n !== demande) return; mot = `Le décor n’a pas pu être retiré. Décoche puis recoche la case pour réessayer. (${x?.message || x})`; }
    }
  }
  e.occupe = false; if (net) poser(net, true);
  direPhoto(mot);
}
function poser(photo, detouree) {
  e.photo = photo; e.detouree = detouree; e.px = e.py = 0; $('zoom').min = detouree ? .5 : 1; e.zoom = $('zoom').value = 1; maj();
}
async function ouvrir(f) {
  if (!f) return;
  const n = ++demande, url = URL.createObjectURL(f), im = new Image();
  try {
    im.src = url; await im.decode(); if (n !== demande) return; if (!im.naturalWidth) throw 0;
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), p = document.createElement('canvas');
    p.width = Math.round(im.naturalWidth * k); p.height = Math.round(im.naturalHeight * k); p.getContext('2d').drawImage(im, 0, 0, p.width, p.height);
    e.origine = p; await placer(n);
  } catch { if (n === demande) direPhoto('Cette photo ne s’ouvre pas. Essaie un fichier JPG ou PNG.'); }
  finally { URL.revokeObjectURL(url); }
}
$('b-photo').onclick = () => $('fichier').click();
$('fichier').onchange = ev => { ouvrir(ev.target.files[0]); ev.target.value = ''; };
$('decor').onchange = ev => { e.decor = ev.target.checked; if (e.origine) placer(++demande); };
$('b-retirer').onclick = () => { demande++; e.occupe = false; e.photo = e.origine = null; e.etat = ''; maj(); };
addEventListener('dragover', ev => { ev.preventDefault(); $('scene').classList.add('sur'); });
addEventListener('dragleave', ev => { if (!ev.relatedTarget) $('scene').classList.remove('sur'); });
addEventListener('drop', ev => { ev.preventDefault(); $('scene').classList.remove('sur'); ouvrir(ev.dataTransfer.files[0]); });
addEventListener('paste', ev => { const f = [...ev.clipboardData.files].find(f => f.type.startsWith('image/')); if (f) { ev.preventDefault(); ouvrir(f); } });

let pris = null;
const bouger = (dx, dy) => { e.px += dx; e.py += dy; maj(); };
c.onpointerdown = ev => { if (e.photo) { pris = [ev.clientX, ev.clientY]; c.setPointerCapture(ev.pointerId); } };
c.onpointermove = ev => { if (!pris || !e.photo) return; const k = L / c.clientWidth; bouger((ev.clientX - pris[0]) * k, (ev.clientY - pris[1]) * k); pris = [ev.clientX, ev.clientY]; };
c.onpointerup = c.onpointercancel = () => { pris = null; };
c.onkeydown = ev => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (d && e.photo) { ev.preventDefault(); bouger(...d); } };

// ---------- Sortie : toujours en PNG, le seul des deux formats courants qui garde la transparence ----------
const enBlob = () => new Promise((ok, non) => { dessiner(+e.taille); c.toBlob(b => { maj(); b ? ok(b) : non(new Error('vide')); }, 'image/png'); });
$('b-enr').onclick = async () => {
  try {
    const b = await enBlob(), q = `${e.textes.prenom} ${e.textes.nom}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const nom = `signature-rem${q ? '-' + q : ''}.png`, f = new File([b], nom, { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    dire(`Enregistré : ${nom}`);
  } catch { dire('La signature n’a pas pu être enregistrée. Réessaie.'); }
};
$('b-copier').onclick = async () => {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': enBlob() })]); dire('Signature copiée. Colle-la dans les réglages de ta messagerie.'); }
  catch { dire('La copie n’est pas possible ici. Utilise « Enregistrer la signature ».'); }
};
Promise.all([document.fonts.load('600 18px Montserrat', 'ÉA'), document.fonts.load('400 9px Montserrat', 'é@'), $('logo').decode().catch(() => {})]).finally(maj);
