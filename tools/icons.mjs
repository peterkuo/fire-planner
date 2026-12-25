// Original FIRE Planner artwork: calm forest-green canvas with cream growth-fan curves and amber milestone dot.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

function distToCurve(u, v, fn) {
  // Approximate Euclidean distance to y = fn(u) in normalized [0,1] space.
  let minD = 9;
  for (let i = -3; i <= 3; i++) {
    const su = Math.max(0.14, Math.min(0.86, u + i * 0.012));
    const sv = fn(su);
    const d = Math.hypot(u - su, v - sv);
    if (d < minD) minD = d;
  }
  return minD;
}

const bgDark = [45, 90, 70];     // #2d5a46
const cream = [245, 243, 236];   // #f5f3ec
const softMint = [168, 206, 186];
const amber = [217, 138, 60];    // #d98a3c

const upper = u => {
  const t = Math.max(0, Math.min(1, (u - 0.14) / 0.72));
  return 0.78 - 0.56 * Math.pow(t, 1.15);
};
const mid = u => {
  const t = Math.max(0, Math.min(1, (u - 0.14) / 0.72));
  return 0.78 - 0.36 * Math.pow(t, 1.35);
};
const lower = u => {
  const t = Math.max(0, Math.min(1, (u - 0.14) / 0.72));
  return 0.78 - 0.16 * Math.pow(t, 1.65);
};

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    const v = (y + 0.5) / n;
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      // Subtle vertical vignette for tactile paper depth.
      let c = blend(bgDark, [34, 70, 54], v * 0.45);

      if (u >= 0.14 && u <= 0.86) {
        const yUp = upper(u);
        const yLo = lower(u);
        // Fan envelope between P90 (upper) and P10 (lower).
        if (v >= yUp && v <= yLo) {
          c = blend(c, softMint, 0.28);
        }
        // Baseline axis.
        if (Math.abs(v - 0.79) < 0.014) {
          c = blend(c, cream, 0.35);
        }
        // Median (P50) crisp cream curve.
        const dMid = distToCurve(u, v, mid);
        if (dMid < 0.029) {
          const aa = Math.min(1, (0.029 - dMid) / 0.008);
          c = blend(c, cream, aa);
        }
        // Upper bound subtle line.
        const dUp = distToCurve(u, v, upper);
        if (dUp < 0.014) {
          const aa = Math.min(1, (0.014 - dUp) / 0.006);
          c = blend(c, softMint, aa * 0.72);
        }
      }

      // Milestone dot at right end of median curve.
      const dDot = Math.hypot(u - 0.83, v - mid(0.83));
      if (dDot < 0.068) {
        const aa = Math.min(1, (0.068 - dDot) / 0.009);
        c = blend(c, amber, aa);
      }

      const idx = y * (n * 3 + 1) + 1 + x * 3;
      data[idx] = c[0];
      data[idx + 1] = c[1];
      data[idx + 2] = c[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
