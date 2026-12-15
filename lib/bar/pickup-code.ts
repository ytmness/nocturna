const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Código corto tipo K47 para gritar en barra. */
export function generatePickupCode(length = 3): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}
