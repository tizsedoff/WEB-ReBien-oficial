import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { ProductCard } from "@/components/shop/ProductCard";
import { listProducts, listBrands, listCategories } from "@/lib/shop.functions";
import { Search } from "lucide-react";
import { useState, useEffect } from "react";

const searchSchema = z.object({
  q: z.string().optional(),
  brand: z.string().optional(),
  category: z.string().optional(),
  gender: z.enum(["mujer", "hombre", "unisex", "nino"]).optional(),
  sale: z.boolean().optional(),
});

export const Route = createFileRoute("/shop")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    context.queryClient.ensureQueryData(brandsOpts);
    context.queryClient.ensureQueryData(categoriesOpts);
    context.queryClient.ensureQueryData(productsOpts(deps));
  },
  head: () => ({
    meta: [
      { title: "Tienda — Boutique" },
      { name: "description", content: "Catálogo completo: ropa, calzado, abrigos. Marcas seleccionadas con envíos a toda Argentina." },
    ],
  }),
  component: Shop,
});

const brandsOpts = queryOptions({ queryKey: ["brands"], queryFn: () => listBrands() });
const categoriesOpts = queryOptions({ queryKey: ["categories"], queryFn: () => listCategories() });
const productsOpts = (s: z.infer<typeof searchSchema>) =>
  queryOptions({
    queryKey: ["products", s],
    queryFn: () => listProducts({
      data: {
        search: s.q,
        brand: s.brand,
        category: s.category,
        gender: s.gender,
        onSale: s.sale,
      },
    }),
  });

function Shop() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shop" });
  const { data: brands } = useSuspenseQuery(brandsOpts);
  const { data: categories } = useSuspenseQuery(categoriesOpts);
  const { data: products } = useSuspenseQuery(productsOpts(search));
  const [q, setQ] = useState(search.q ?? "");

  useEffect(() => setQ(search.q ?? ""), [search.q]);

  const update = (patch: Partial<z.infer<typeof searchSchema>>) =>
    navigate({ search: (prev: any) => ({ ...prev, ...patch }), replace: true });

  return (
    <SiteLayout>
      <div className="max-w-[1400px] mx-auto px-5 lg:px-10 pt-10 pb-24">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
          <div>
            <p className="eyebrow">Catálogo</p>
            <h1 className="font-display text-4xl mt-3">Toda la tienda</h1>
            <p className="text-muted-foreground text-sm mt-2">{products.length} productos</p>
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); update({ q: q || undefined }); }}
            className="relative max-w-sm w-full"
          >
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar productos…"
              className="w-full bg-secondary pl-10 pr-4 py-3 text-sm border border-transparent focus:border-ink focus:outline-none"
            />
          </form>
        </div>

        <div className="grid md:grid-cols-[220px_1fr] gap-10">
          {/* FILTERS */}
          <aside className="space-y-8 text-sm">
            <FilterGroup label="Género">
              <FilterBtn active={!search.gender} onClick={() => update({ gender: undefined })}>Todos</FilterBtn>
              {(["mujer", "hombre", "unisex", "nino"] as const).map((g) => (
                <FilterBtn key={g} active={search.gender === g} onClick={() => update({ gender: search.gender === g ? undefined : g })}>
                  {g === "nino" ? "Niñ@s" : g[0].toUpperCase() + g.slice(1)}
                </FilterBtn>
              ))}
            </FilterGroup>

            {brands.length > 0 && (
              <FilterGroup label="Marca">
                <FilterBtn active={!search.brand} onClick={() => update({ brand: undefined })}>Todas</FilterBtn>
                {brands.map((b) => (
                  <FilterBtn key={b.id} active={search.brand === b.slug} onClick={() => update({ brand: search.brand === b.slug ? undefined : b.slug })}>
                    {b.name}
                  </FilterBtn>
                ))}
              </FilterGroup>
            )}

            {categories.length > 0 && (
              <FilterGroup label="Categoría">
                <FilterBtn active={!search.category} onClick={() => update({ category: undefined })}>Todas</FilterBtn>
                {categories.map((c) => (
                  <FilterBtn key={c.id} active={search.category === c.slug} onClick={() => update({ category: search.category === c.slug ? undefined : c.slug })}>
                    {c.name}
                  </FilterBtn>
                ))}
              </FilterGroup>
            )}

            <FilterGroup label="Promociones">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!search.sale}
                  onChange={(e) => update({ sale: e.target.checked || undefined })}
                  className="accent-primary"
                />
                <span>Solo con descuento</span>
              </label>
            </FilterGroup>
          </aside>

          {/* GRID */}
          {products.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground text-sm">
              No encontramos productos con esos filtros.
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10">
              {products.map((p: any) => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-3">{label}</p>
      <div className="flex flex-col gap-1.5">{children}</div>
    </div>
  );
}
function FilterBtn({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`text-left text-sm py-1 transition-colors ${active ? "text-primary font-medium" : "text-muted-foreground hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}
