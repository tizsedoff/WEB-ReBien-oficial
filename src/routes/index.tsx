import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ProductCard } from "@/components/shop/ProductCard";
import { listProducts, listBrands } from "@/lib/shop.functions";
import { ArrowRight, Truck, Star, MapPin } from "lucide-react";
import heroImg from "@/assets/hero-1.jpg";
import knitImg from "@/assets/category-knit.jpg";
import shoesImg from "@/assets/category-shoes.jpg";
import coatsImg from "@/assets/category-coats.jpg";
import { BUSINESS, waLink } from "@/lib/business";

const featuredOpts = queryOptions({
  queryKey: ["products", "featured"],
  queryFn: () => listProducts({ data: { featured: true, limit: 8 } }),
});
const brandsOpts = queryOptions({ queryKey: ["brands"], queryFn: () => listBrands() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ReBien Boutique — Ropa de mujer en Oberá, Misiones" },
      { name: "description", content: "Boutique de ropa para mujer en Oberá, Misiones. Prendas seleccionadas, envíos a toda Argentina y retiro en el local." },
    ],
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(featuredOpts);
    context.queryClient.ensureQueryData(brandsOpts);
  },
  component: Home,
});

function Home() {
  const { data: featured } = useSuspenseQuery(featuredOpts);
  const { data: brands } = useSuspenseQuery(brandsOpts);

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative">
        <div className="grid lg:grid-cols-2 min-h-[80vh]">
          <div className="relative order-2 lg:order-1 flex items-center px-6 lg:px-20 py-20">
            <div className="max-w-lg">
              <p className="eyebrow">Nueva temporada</p>
              <h1 className="font-display text-5xl lg:text-7xl mt-5 leading-[1.05]">
                Vestite<br />
                <span className="text-primary italic">como querés.</span>
              </h1>
              <p className="mt-6 text-muted-foreground max-w-md">
                Prendas elegidas una por una para mujeres de {BUSINESS.city}. Envíos a toda Argentina, retiro en el local y atención personalizada por WhatsApp.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-7 py-4 text-xs uppercase tracking-widest hover:bg-primary/90 transition-colors"
                >
                  Ver tienda <ArrowRight size={14} />
                </Link>
                <a
                  href={waLink(`Hola ${BUSINESS.name}, quisiera hacer una consulta.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-ink px-7 py-4 text-xs uppercase tracking-widest hover:bg-ink hover:text-bone transition-colors"
                >
                  Consultar por WhatsApp
                </a>
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2 relative overflow-hidden bg-muted min-h-[60vh] lg:min-h-full">
            <img src={heroImg} alt="Campaña de temporada" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        </div>
      </section>

      {/* USP STRIP */}
      <section className="border-y border-border bg-secondary/40">
        <div className="max-w-[1400px] mx-auto px-5 lg:px-10 py-6 grid sm:grid-cols-3 gap-6 text-sm">
          <div className="flex items-center gap-3"><Truck size={18} className="text-primary" /> Envíos a todo el país</div>
          <div className="flex items-center gap-3"><Star size={18} className="text-gold" /> Prendas elegidas a mano</div>
          <div className="flex items-center gap-3"><MapPin size={18} className="text-primary" /> Retiro gratis en {BUSINESS.city}</div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-[1400px] mx-auto px-5 lg:px-10 py-24">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="eyebrow">Categorías</p>
            <h2 className="font-display text-4xl mt-3">Encontrá lo que buscás</h2>
          </div>
          <Link to="/shop" className="hidden md:inline-flex text-xs uppercase tracking-widest hover:text-primary">
            Ver todo →
          </Link>
        </div>
        <div className="grid md:grid-cols-3 gap-3">
          {[
            { img: knitImg, label: "Tejidos", to: "/shop", search: { category: "knit" } },
            { img: shoesImg, label: "Calzado", to: "/shop", search: { category: "calzado" } },
            { img: coatsImg, label: "Abrigos", to: "/shop", search: { category: "abrigos" } },
          ].map((c) => (
            <Link key={c.label} to={c.to} search={c.search as any} className="group relative aspect-[4/5] overflow-hidden bg-muted">
              <img src={c.img} alt={c.label} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
              <span className="absolute bottom-6 left-6 text-bone font-display text-2xl">{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="max-w-[1400px] mx-auto px-5 lg:px-10 pb-24">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="eyebrow">Destacados</p>
            <h2 className="font-display text-4xl mt-3">Lo más buscado</h2>
          </div>
        </div>
        {featured.length === 0 ? (
          <p className="text-muted-foreground text-sm">Próximamente.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10">
            {featured.map((p: any) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </section>

      {/* BRANDS */}
      {brands.length > 0 && (
        <section className="border-y border-border bg-secondary/30 py-14">
          <div className="max-w-[1400px] mx-auto px-5 lg:px-10">
            <p className="eyebrow text-center">Marcas que trabajamos</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
              {brands.map((b) => (
                <Link
                  key={b.id}
                  to="/shop"
                  search={{ brand: b.slug } as any}
                  className="font-display text-xl text-muted-foreground hover:text-foreground transition-colors"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* VISIT US */}
      <section className="bg-ink text-bone py-24">
        <div className="max-w-[1100px] mx-auto px-5 lg:px-10 text-center">
          <p className="eyebrow text-gold">Visitanos</p>
          <h2 className="font-display text-4xl lg:text-5xl mt-4">Estamos en {BUSINESS.city}, {BUSINESS.province}</h2>
          <p className="mt-5 text-bone/70 max-w-xl mx-auto">
            {BUSINESS.address}. {BUSINESS.hours}. Acercate al local o escribinos por WhatsApp y te asesoramos al toque.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a
              href={waLink(`Hola ${BUSINESS.name}, quisiera hacer una consulta.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gold text-gold-foreground px-8 py-4 text-xs uppercase tracking-widest hover:opacity-90"
            >
              Escribinos por WhatsApp <ArrowRight size={14} />
            </a>
            <a
              href={BUSINESS.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-bone/40 px-8 py-4 text-xs uppercase tracking-widest hover:bg-bone hover:text-ink"
            >
              Cómo llegar
            </a>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
