'use strict';
// Sépare une personne de son décor, sur l'appareil. Programme : MediaPipe (voir LICENCES.txt), chargé seulement au premier usage.
let outil = null;
const preparer = () => outil ||= (async () => {
  const { ImageSegmenter, FilesetResolver } = await import('./detourage/vision_bundle.mjs');
  const base = new URL('detourage', location.href).href;
  return ImageSegmenter.createFromOptions(await FilesetResolver.forVisionTasks(base), { baseOptions: { modelAssetPath: `${base}/personne.tflite`, delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
})().catch(x => { outil = null; throw x; });

const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// Masque de 512 de côté au plus, pour une zone de la photo.
function masque(seg, photo, [X, Y, l, h]) {
  const k = Math.min(1, 512 / Math.max(l, h)), p = toile(Math.max(1, Math.round(l * k)), Math.max(1, Math.round(h * k)));
  p.getContext('2d').drawImage(photo, X, Y, l, h, 0, 0, p.width, p.height);
  const r = seg.segment(p), n = r.confidenceMasks.length, m = r.confidenceMasks[0], w = m.width, H = m.height;
  // Un modèle à plusieurs catégories donne d'abord le décor ; le modèle simple donne directement la personne.
  const v = n > 1 ? m.getAsFloat32Array().map(q => 1 - q) : m.getAsFloat32Array().slice(); r.close();
  return { v, w, h: H };
}
// Ne garde que la plus grande forme d'un seul tenant : les morceaux de décor isolés disparaissent.
function principale({ v, w, h }) {
  const vu = new Int32Array(w * h), pile = []; let n = 0, mieux = 0, taille = 0;
  for (let d = 0; d < v.length; d++) {
    if (vu[d] || v[d] < .5) continue;
    let q = 0; vu[d] = ++n; pile.push(d);
    while (pile.length) { const i = pile.pop(), X = i % w; q++; for (const j of [X ? i - 1 : -1, X < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < v.length && !vu[j] && v[j] >= .5) { vu[j] = n; pile.push(j); } }
    if (q > taille) { taille = q; mieux = n; }
  }
  let g = w, dr = 0, haut = h, bas = 0;
  for (let i = 0; i < v.length; i++) if (mieux && vu[i] === mieux) { const X = i % w, Y = i / w | 0; g = Math.min(g, X); dr = Math.max(dr, X); haut = Math.min(haut, Y); bas = Math.max(bas, Y); } else if (vu[i]) v[i] = 0;
  // Bouche les trous : un vide entièrement entouré par la personne en fait partie, s'il est petit.
  const vide = new Uint8Array(w * h);
  for (let d = 0; d < v.length; d++) {
    if (vide[d] || v[d] >= .9) continue;
    const trou = []; let bord = false; vide[d] = 1; pile.push(d);
    while (pile.length) { const i = pile.pop(), X = i % w; trou.push(i); if (!X || X === w - 1 || i < w || i >= v.length - w) bord = true; for (const j of [X ? i - 1 : -1, X < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < v.length && !vide[j] && v[j] < .9) { vide[j] = 1; pile.push(j); } }
    if (!bord && trou.length < taille * .02) for (const i of trou) v[i] = 1;
  }
  return { part: taille / v.length, boite: [g / w, haut / h, (dr + 1) / w, (bas + 1) / h] };
}
// Renvoie la photo sans son décor, ou null si aucune personne n'est trouvée.
async function detourer(photo) {
  const seg = await preparer(), W = photo.width, H = photo.height;
  let zone = [0, 0, W, H], m = masque(seg, photo, zone), p = principale(m);
  if (p.part < .01) return null;
  // Personne petite dans la photo : second passage sur elle seule, pour des contours plus fins.
  const [a, b, c, d] = p.boite, mx = (c - a) * .15, my = (d - b) * .1, z = [Math.max(0, a - mx) * W, Math.max(0, b - my) * H, Math.min(1, c + mx) * W, Math.min(1, d + my) * H];
  if ((z[2] - z[0]) * (z[3] - z[1]) < W * H * .6) {
    const z2 = [z[0], z[1], z[2] - z[0], z[3] - z[1]], m2 = masque(seg, photo, z2), p2 = principale(m2);
    if (p2.part > .05) { zone = z2; m = m2; }
  }
  // Le bord est resserré vers la personne, sinon un liseré de décor reste visible autour des cheveux.
  const t = toile(m.w, m.h), x = t.getContext('2d'), i = x.createImageData(m.w, m.h);
  m.v.forEach((v, n) => { const s = Math.min(1, Math.max(0, (v - .5) / .4)); i.data[n * 4 + 3] = 255 * s * s * (3 - 2 * s); });
  x.putImageData(i, 0, 0);
  const s = toile(Math.round(zone[2]), Math.round(zone[3])), y = s.getContext('2d'); y.imageSmoothingQuality = 'high';
  y.drawImage(photo, ...zone, 0, 0, s.width, s.height); y.globalCompositeOperation = 'destination-in'; y.drawImage(t, 0, 0, s.width, s.height);
  return s;
}
