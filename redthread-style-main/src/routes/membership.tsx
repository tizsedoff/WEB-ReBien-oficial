import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Check, Sparkles } from "lucide-react";

export const Route = createFileRoute("/membership")({
  head: () => ({
    meta: [
      { title: "Membresía — Boutique" },
      { name: "description", content: "Membresía con beneficios: descuentos, regalos y acceso anticipado a lanzamientos." },
    ],
  }),
  component: Membership,
});

function Membership() {
  return (
    <SiteLayout>
      <section className="max-w-[1200px] mx-auto px-5 lg:px-10 py-16">
        <p className="eyebrow text-center">Comunidad</p>
        <h1 className="font-display text-5xl mt-3 text-center max-w-2xl mx-auto">Sumate y vestite mejor todo el año.</h1>
        <p className="text-muted-foreground mt-4 text-center max-w-xl mx-auto">
          Dos formas de ser parte. Sin compromisos, podés cancelar cuando quieras.
        </p>

        <div className="mt-16 grid md:grid-cols-2 gap-5">
          <Plan
            tier="Basic"
            price="Gratis"
            description="Para empezar a recibir beneficios."
            features={[
              "Acceso a sorteos mensuales",
              "Cupones de bienvenida",
              "Newsletter editorial",
              "Carrito persistente entre dispositivos",
            ]}
          />
          <Plan
            tier="Gold"
            price="$9.900/mes"
            description="Para quien compra en serio."
            highlight
            features={[
              "10% off en toda la tienda",
              "Acceso anticipado 48hs antes de cada drop",
              "Eventos privados con invitación",
              "Envío gratis sin mínimo",
              "Regalo de cumpleaños",
            ]}
          />
        </div>

        <p className="text-center text-xs text-muted-foreground mt-10">
          Los pagos de membresía se procesarán por Mercado Pago una vez activado el módulo.
        </p>
      </section>
    </SiteLayout>
  );
}

function Plan({ tier, price, description, features, highlight }: { tier: string; price: string; description: string; features: string[]; highlight?: boolean }) {
  return (
    <div className={`p-10 border ${highlight ? "bg-ink text-bone border-ink" : "border-border bg-card"}`}>
      <div className="flex items-center gap-2">
        {highlight && <Sparkles size={16} className="text-gold" />}
        <p className={`eyebrow ${highlight ? "text-gold" : ""}`}>{tier}</p>
      </div>
      <p className="font-display text-4xl mt-4">{price}</p>
      <p className={`mt-2 text-sm ${highlight ? "text-bone/70" : "text-muted-foreground"}`}>{description}</p>
      <ul className="mt-8 space-y-3 text-sm">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2">
            <Check size={16} className={highlight ? "text-gold mt-0.5 shrink-0" : "text-primary mt-0.5 shrink-0"} /> {f}
          </li>
        ))}
      </ul>
      <Link
        to="/auth"
        className={`mt-10 inline-flex w-full justify-center py-4 text-xs uppercase tracking-widest ${highlight ? "bg-gold text-gold-foreground" : "bg-primary text-primary-foreground"}`}
      >
        {highlight ? "Hacerme Gold" : "Empezar gratis"}
      </Link>
    </div>
  );
}
