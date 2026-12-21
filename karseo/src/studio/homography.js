'use strict';
/** Homographie 3×3 qui envoie les 4 coins du rectangle source sur un quadrilatère cible. */
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) throw new Error('Quadrilatère dégénéré');
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** src, dst : [[x,y] × 4]. Renvoie la matrice (9 coefficients) qui envoie src → dst. */
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  return [...solve(A, b), 1];
}

/**
 * Plaque l'image RGBA `src` (sw×sh) sur le quadrilatère `quad` dans une image de taille dw×dh.
 * Renvoie { data, left, top, width, height } : un calque RGBA limité à l'emprise du quadrilatère.
 * Échantillonnage bilinéaire inverse + suréchantillonnage 2×2 des bords pour l'anticrénelage.
 */
function warpToQuad(src, sw, sh, quad, dw, dh) {
  const Hm = homography(quad, [[0, 0], [sw, 0], [sw, sh], [0, sh]]); // destination → source
  const xs = quad.map((p) => p[0]), ys = quad.map((p) => p[1]);
  const left = Math.max(0, Math.floor(Math.min(...xs)) - 1), top = Math.max(0, Math.floor(Math.min(...ys)) - 1);
  const right = Math.min(dw, Math.ceil(Math.max(...xs)) + 1), bottom = Math.min(dh, Math.ceil(Math.max(...ys)) + 1);
  const width = Math.max(1, right - left), height = Math.max(1, bottom - top);
  const out = Buffer.alloc(width * height * 4);
  const sample = (x, y, acc) => {
    const w = Hm[6] * x + Hm[7] * y + Hm[8];
    const sx = (Hm[0] * x + Hm[1] * y + Hm[2]) / w - 0.5;
    const sy = (Hm[3] * x + Hm[4] * y + Hm[5]) / w - 0.5;
    if (sx < -0.5 || sy < -0.5 || sx > sw - 0.5 || sy > sh - 0.5) return;
    const x0 = Math.max(0, Math.min(sw - 1, Math.floor(sx))), y0 = Math.max(0, Math.min(sh - 1, Math.floor(sy)));
    const x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1);
    const fx = Math.max(0, Math.min(1, sx - x0)), fy = Math.max(0, Math.min(1, sy - y0));
    for (let c = 0; c < 4; c++) {
      const a = src[(y0 * sw + x0) * 4 + c], b = src[(y0 * sw + x1) * 4 + c];
      const d = src[(y1 * sw + x0) * 4 + c], e = src[(y1 * sw + x1) * 4 + c];
      acc[c] += (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
    }
    acc[4]++;
  };
  const offs = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const acc = [0, 0, 0, 0, 0];
      for (const [ox, oy] of offs) sample(left + x + ox, top + y + oy, acc);
      if (!acc[4]) continue;
      const i = (y * width + x) * 4;
      // la couleur est moyennée sur les échantillons couverts, l'alpha sur les 4 sous-pixels
      out[i] = acc[0] / acc[4]; out[i + 1] = acc[1] / acc[4]; out[i + 2] = acc[2] / acc[4];
      out[i + 3] = acc[3] / 4;
    }
  }
  return { data: out, left, top, width, height };
}

module.exports = { homography, warpToQuad };
