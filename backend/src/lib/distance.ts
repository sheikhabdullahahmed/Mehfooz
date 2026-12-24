type Place = { latitude: number | null; longitude: number | null };

// Seedhi line ka fasla km mein (ek decimal). Kisi ki jagah maloom na ho to null.
export function kmBetween(a: Place, b: Place): number | null {
  if (a.latitude == null || a.longitude == null || b.latitude == null || b.longitude == null) return null;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

// Andaza: sarak seedhi line se taqreeban 1.4 guna, shehar mein 30 km/h, aur ghar se nikalne ke 3 minute.
export function etaFor(km: number | null): number | null {
  return km === null ? null : Math.round(3 + ((km * 1.4) / 30) * 60);
}
