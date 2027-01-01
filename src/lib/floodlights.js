import { getTimes } from "suncalc";

// Kunstgrasbana i Fiksdal. Både soloppgang og solnedgang ligg innanfor
// same UTC-døgn her, også ved sommarsolkverv. Tidssona til lesaren er utan betydning.
const latitude = 62.617;
const longitude = 6.8579;

export function floodlights(now = new Date()) {
  const { sunrise, sunset } = getTimes(now, latitude, longitude, 0, 0);
  const midnight = new Date(now).setUTCHours(24, 0, 0, 0);

  if (!sunrise || !sunset) return { lit: false, next: midnight };
  if (now < sunrise) return { lit: true, next: sunrise.getTime() };
  if (now < sunset) return { lit: false, next: sunset.getTime() };
  return { lit: true, next: midnight };
}
