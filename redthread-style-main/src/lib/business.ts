// Datos comerciales de ReBien Boutique — Oberá, Misiones.
export const BUSINESS = {
  name: "ReBien Boutique",
  city: "Oberá",
  province: "Misiones",
  country: "Argentina",
  address: "Av. Libertad 360, Oberá, Misiones",
  // Número en formato internacional sin "+" ni espacios.
  whatsapp: "5493755301413",
  whatsappDisplay: "+54 9 3755 30-1413",
  email: "tizsedoff@gmail.com",
  hours: "Lun a Vie · 8 a 12 y 15 a 19:30",
  hoursSchemaOrg: "Mo-Fr 08:00-12:00,15:00-19:30",
  instagram: "",
  facebook: "",
  mapsUrl: "https://maps.google.com/?q=Av.+Libertad+360,+Oberá,+Misiones",
} as const;

export function waLink(message?: string) {
  const encodedMessage = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${BUSINESS.whatsapp}${encodedMessage}`;
}
