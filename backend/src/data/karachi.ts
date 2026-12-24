// Karachi ki asli jaghein: OpenStreetMap se (frontend/src/data/places.ts wali). Donor ka ilaqa aur
// seed ke hospitals yahin se aate hain. Naya ilaqa dalna ho to OSM se asli coordinates lein.

export const AREAS = [
  { id: "johar", name: "Gulistan-e-Johar", longitude: 67.12539, latitude: 24.91284 },
  { id: "bahadurabad", name: "Bahadurabad", longitude: 67.0674, latitude: 24.88234 },
  { id: "pechs", name: "PECHS", longitude: 67.05872, latitude: 24.86848 },
  { id: "mehmoodabad", name: "Mehmoodabad", longitude: 67.06209, latitude: 24.84854 },
  { id: "defence", name: "Defence", longitude: 67.06757, latitude: 24.83304 },
  { id: "korangi", name: "Korangi", longitude: 67.12981, latitude: 24.82682 },
  { id: "zamanTown", name: "Zaman Town", longitude: 67.15271, latitude: 24.8363 },
  { id: "landhi", name: "Landhi", longitude: 67.17741, latitude: 24.83519 },
] as const;

export type AreaId = (typeof AREAS)[number]["id"];

export const HOSPITALS = [
  { name: "Liaquat National Hospital", longitude: 67.06845, latitude: 24.89312 },
  { name: "Civil Hospital", longitude: 67.01032, latitude: 24.85936 },
  { name: "Indus Hospital", longitude: 67.11139, latitude: 24.81659 },
  { name: "Jinnah Hospital", longitude: 67.04713, latitude: 24.85174 },
  { name: "Aga Khan University Hospital", longitude: 67.07407, latitude: 24.89278 },
  { name: "Ziauddin Hospital", longitude: 67.00742, latitude: 24.81756 },
] as const;
