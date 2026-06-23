import { MessageCircle } from "lucide-react";
import { BUSINESS, waLink } from "@/lib/business";

export function WhatsAppFab() {
  return (
    <a
      href={waLink(`Hola ${BUSINESS.name}, quisiera hacer una consulta.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Consultar por WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-white shadow-lg shadow-black/20 transition-transform hover:scale-105 active:scale-95"
    >
      <MessageCircle size={20} strokeWidth={2.25} />
      <span className="hidden sm:inline text-sm font-medium">WhatsApp</span>
    </a>
  );
}
