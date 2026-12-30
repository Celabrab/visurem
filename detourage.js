'use strict';
// Sépare une personne de son décor, sur l'appareil. Modèle MODNet, moteur ONNX Runtime (voir LICENCES.txt), chargés au premier usage.
let outil = null;
const preparer = () => outil ||= (async () => {
  const ort = await import('./detourage/ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths = new URL('detourage/', location.href).href; ort.env.wasm.numThreads = 1;
  const r = await fetch('detourage/personne.onnx'); if (!r.ok) throw new Error(`modèle : ${r.status}`);
  return { ort, modele: await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'] }) };
})().catch(x => { outil = null; throw x; });

const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// Masque d'une zone de la photo : de 0 (décor) à 1 (personne), avec les demi-teintes des cheveux.
async function masque({ ort, modele }, photo, [X, Y, l, h]) {
  const k = 512 / Math.min(l, h), cote = v => Math.min(1024, Math.max(32, Math.round(v * k / 32) * 32)), w = cote(l), H = cote(h), p = toile(w, H), x = p.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, H); x.drawImage(photo, X, Y, l, h, 0, 0, w, H);
  const d = x.getImageData(0, 0, w, H).data, n = w * H, e = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) e[c * n + i] = d[i * 4 + c] / 127.5 - 1;
  const r = await modele.run({ [modele.inputNames[0]]: new ort.Tensor('float32', e, [1, 3, H, w]) });
  // Les teintes presque nulles sont un voile de décor, les presque pleines sont la personne.
  return { v: Float32Array.from(r[modele.outputNames[0]].data, q => Math.min(1, Math.max(0, (q - .06) / .88))), w, h: H };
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
  let zone = [0, 0, W, H], m = await masque(seg, photo, zone), p = principale(m);
  if (p.part < .01) return null;
  // Personne petite dans la photo : second passage sur elle seule, pour des contours plus fins.
  const [a, b, c, d] = p.boite, mx = (c - a) * .15, my = (d - b) * .1, z = [Math.max(0, a - mx) * W, Math.max(0, b - my) * H, Math.min(1, c + mx) * W, Math.min(1, d + my) * H];
  if ((z[2] - z[0]) * (z[3] - z[1]) < W * H * .6) {
    const z2 = [z[0], z[1], z[2] - z[0], z[3] - z[1]], m2 = await masque(seg, photo, z2), p2 = principale(m2);
    if (p2.part > .05) { zone = z2; m = m2; }
  }
  return assembler(photo, zone, m);
}

// Moyenne sur un carré de rayon r, canal par canal.
function flou(a, w, h, r) {
  const t = new Float32Array(a.length), s = new Float32Array(a.length), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let q = 0; for (let i = -r; i <= r; i++) q += a[y * w + Math.min(w - 1, Math.max(0, i))]; for (let x = 0; x < w; x++) { t[y * w + x] = q / n; q += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let q = 0; for (let i = -r; i <= r; i++) q += t[Math.min(h - 1, Math.max(0, i)) * w + x]; for (let y = 0; y < h; y++) { s[y * w + x] = q / n; q += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  return s;
}
// Applique le masque, et retire des bords la couleur de l'ancien décor : sinon un mur blanc laisse un liseré dans les cheveux.
function assembler(photo, zone, m) {
  const k = Math.min(1, 1100 / Math.max(zone[2], zone[3])), w = Math.round(zone[2] * k), h = Math.round(zone[3] * k), n = w * h;
  const t = toile(m.w, m.h), tx = t.getContext('2d'), ti = tx.createImageData(m.w, m.h); m.v.forEach((v, i) => { ti.data[i * 4 + 3] = 255 * v; }); tx.putImageData(ti, 0, 0);
  const g = toile(w, h), gx = g.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.drawImage(t, 0, 0, w, h); const am = gx.getImageData(0, 0, w, h).data;
  const s = toile(w, h), x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(photo, ...zone, 0, 0, w, h); const im = x.getImageData(0, 0, w, h), d = im.data;
  const a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = am[i * 4 + 3] / 255; b[i] = 1 - a[i]; }
  const rayons = [Math.max(4, Math.round(Math.max(w, h) * .06)), 3], fa = rayons.map(r => flou(a, w, h, r));
  for (let c = 0; c < 3; c++) {
    const I = new Float32Array(n); for (let i = 0; i < n; i++) I[i] = d[i * 4 + c];
    let F = I, B = I;
    rayons.forEach((r, q) => {
      const f = flou(F.map((v, i) => v * a[i]), w, h, r), e = flou(B.map((v, i) => v * b[i]), w, h, r); F = new Float32Array(n); B = e;
      for (let i = 0; i < n; i++) { f[i] /= fa[q][i] + 1e-4; e[i] /= 1 - fa[q][i] + 1e-4; F[i] = Math.min(255, Math.max(0, f[i] + a[i] * (I[i] - a[i] * f[i] - b[i] * e[i]))); }
    });
    for (let i = 0; i < n; i++) d[i * 4 + c] = F[i];
  }
  for (let i = 0; i < n; i++) d[i * 4 + 3] = 255 * a[i];
  x.putImageData(im, 0, 0); return s;
}
