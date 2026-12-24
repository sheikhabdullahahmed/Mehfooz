// [longitude, latitude], jaisa map library maangti hai.
export type LngLat = [number, number];

const EARTH_KM = 6371;
const KM_PER_DEGREE = (EARTH_KM * Math.PI) / 180;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

// Kisi jagah se itne km door ka point. angle 0 = mashriq, 90 = junoob.
export function offset([lng, lat]: LngLat, km: number, angle: number): LngLat {
  const a = rad(angle);
  return [lng + (km * Math.cos(a)) / (KM_PER_DEGREE * Math.cos(rad(lat))), lat - (km * Math.sin(a)) / KM_PER_DEGREE];
}

export function circle(center: LngLat, km: number): LngLat[] {
  return Array.from({ length: 73 }, (_, i) => offset(center, km, i * 5));
}

// Raaste ka wo point jahan "part" (0 se 1) hissa tay ho chuka ho.
export function along(route: LngLat[], part: number): LngLat {
  const shrink = Math.cos(rad(route[0][1]));
  const lengths = route.slice(1).map((p, i) => Math.hypot((p[0] - route[i][0]) * shrink, p[1] - route[i][1]));
  let left = lengths.reduce((sum, l) => sum + l, 0) * Math.min(Math.max(part, 0), 1);
  for (const [i, length] of lengths.entries()) {
    if (left <= length) {
      const t = length ? left / length : 0;
      const [a, b] = [route[i], route[i + 1]];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    left -= length;
  }
  return route[route.length - 1];
}
