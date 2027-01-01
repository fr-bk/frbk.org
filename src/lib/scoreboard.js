// Eitt talpar per rad i eit 5 × 7-rutenett. Teikn alle lyspunkta i éin SVG-sti.
const codes = {
  A: "0e11111f111111",
  B: "1e11111e11111e",
  C: "0f10101010100f",
  D: "1e11111111111e",
  E: "1f10101e10101f",
  F: "1f10101e101010",
  G: "0f10101711110f",
  H: "1111111f111111",
  I: "0e04040404040e",
  J: "0702020212120c",
  K: "11121418141211",
  L: "1010101010101f",
  M: "111b1515111111",
  N: "11191515131111",
  O: "0e11111111110e",
  P: "1e11111e101010",
  Q: "0e11111115120d",
  R: "1e11111e141211",
  S: "0f10100e01011e",
  T: "1f040404040404",
  U: "1111111111110e",
  V: "11111111110a04",
  W: "1111111515150a",
  X: "11110a040a1111",
  Y: "11110a04040404",
  Z: "1f01020408101f",
  Æ: "0f14141f141417",
  Ø: "0f11131519111e",
  Å: "040a040a111f11",
  0: "0e11111111110e",
  1: "040c040404040e",
  2: "0e11010204081f",
  3: "1e01010601011e",
  4: "02060a121f0202",
  5: "1f10101e01011e",
  6: "0e10101e11110e",
  7: "1f010204080808",
  8: "0e11110e11110e",
  9: "0e11110f01010e",
  "-": "0000001f000000",
  "/": "01010204081010",
  ":": "00040000000400",
  ".": "00000000000404",
  "?": "0e110102040004",
};

export function matrix(letters) {
  const source = letters.toLocaleUpperCase("nn-NO").replace(/[–—]/g, "-").normalize("NFC");
  const dots = [];
  let x = 0;
  for (let ch of source) {
    if (ch === " ") {
      x += 4;
      continue;
    }
    const enc = codes[ch] || codes["?"],
      thin = ".:".includes(ch),
      medium = ch === "I";
    for (let y = 0; y < 7; y++) {
      let bits = parseInt(enc.slice(y * 2, y * 2 + 2), 16);
      for (let col = 0; col < 5; col++) {
        if ((bits & (16 >> col)) === 0) continue;
        const colX = x + col - (thin ? 2 : medium ? 1 : 0);
        dots.push("M" + (colX + 0.49) + " " + (y + 0.5) + "h.02");
      }
    }
    x += thin ? 2 : medium ? 4 : 6;
  }
  return { viewBox: "0 0 " + (x - 1) + " 7", path: dots.join("") };
}
