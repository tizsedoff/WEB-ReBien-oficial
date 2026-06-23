export const PROVINCIAS_AR = [
  "Buenos Aires",
  "CABA",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

// Costo de envío estimado por zona (placeholder; ajustar con tabla real)
export function shippingCost(province: string, subtotal: number): number {
  if (subtotal >= 80000) return 0; // envío gratis sobre $80.000
  const metro = ["CABA", "Buenos Aires"];
  if (metro.includes(province)) return 4500;
  const patagonia = ["Chubut", "Santa Cruz", "Tierra del Fuego", "Neuquén", "Río Negro"];
  if (patagonia.includes(province)) return 9500;
  return 6500;
}
