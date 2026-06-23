import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { getProductBySlug } from "@/lib/shop.functions";
import { formatARS } from "@/lib/format";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { toast } from "sonner";
import { ShoppingBag, Truck, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ context, params }) => {
    const opts = queryOptions({
      queryKey: ["product", params.slug],
      queryFn: () => getProductBySlug({ data: { slug: params.slug } }),
    });
    const data = await context.queryClient.ensureQueryData(opts);
    if (!data) throw notFound();
  },
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug} — Boutique` },
    ],
  }),
  component: ProductPage,
  notFoundComponent: () => (
    <SiteLayout>
      <div className="max-w-xl mx-auto py-32 px-5 text-center">
        <p className="eyebrow">404</p>
        <h1 className="font-display text-4xl mt-3">Producto no encontrado</h1>
      </div>
    </SiteLayout>
  ),
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: product } = useSuspenseQuery(
    queryOptions({
      queryKey: ["product", slug],
      queryFn: () => getProductBySlug({ data: { slug } }),
    }),
  );
  const cart = useCart();
  const navigate = useNavigate();
  const p: any = product!;
  const [size, setSize] = useState<string>("");
  const [color, setColor] = useState<string>(p.variants?.[0]?.color ?? "");

  const sizes = Array.from(new Set((p.variants ?? []).filter((v: any) => v.color === color).map((v: any) => v.size)));
  const colors = Array.from(new Set((p.variants ?? []).map((v: any) => v.color)));
  const variant = (p.variants ?? []).find((v: any) => v.size === size && v.color === color);
  const hasDiscount = p.discount_price && p.discount_price < p.price;
  const finalPrice = hasDiscount ? p.discount_price : p.price;
  const mainImage = p.images?.[0]?.url;

  const handleAdd = () => {
    if (!variant) {
      toast.error("Elegí un talle");
      return;
    }
    if (variant.stock <= 0) {
      toast.error("Sin stock disponible");
      return;
    }
    cart.add({
      variantId: variant.id,
      productId: p.id,
      productSlug: p.slug,
      name: p.name,
      brand: p.brand?.name,
      size: variant.size,
      color: variant.color,
      unitPrice: finalPrice,
      imageUrl: mainImage,
      quantity: 1,
    });
    toast.success("Agregado al carrito", {
      action: { label: "Ver carrito", onClick: () => navigate({ to: "/cart" }) },
    });
  };

  return (
    <SiteLayout>
      <div className="max-w-[1400px] mx-auto px-5 lg:px-10 py-10 grid lg:grid-cols-2 gap-10">
        <div className="space-y-3">
          {(p.images ?? [{ url: mainImage }]).map((img: any, i: number) => (
            <div key={i} className="aspect-[4/5] bg-muted overflow-hidden">
              {img.url ? (
                <img src={img.url} alt={img.alt ?? p.name} className="w-full h-full object-cover" loading={i === 0 ? "eager" : "lazy"} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">Sin imagen</div>
              )}
            </div>
          ))}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start space-y-6">
          {p.brand && <p className="eyebrow">{p.brand.name}</p>}
          <h1 className="font-display text-4xl">{p.name}</h1>
          <p className="text-2xl">
            {hasDiscount && <span className="text-muted-foreground line-through text-base mr-3">{formatARS(p.price)}</span>}
            <span className={hasDiscount ? "text-primary" : ""}>{formatARS(finalPrice)}</span>
          </p>

          {colors.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Color: <span className="text-foreground">{color}</span></p>
              <div className="flex gap-2">
                {colors.map((c) => (
                  <button
                    key={c as string}
                    onClick={() => { setColor(c as string); setSize(""); }}
                    className={`px-4 py-2 text-xs uppercase tracking-wider border ${color === c ? "border-ink bg-ink text-bone" : "border-border hover:border-foreground"}`}
                  >
                    {c as string}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Talle</p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const v = (p.variants ?? []).find((vv: any) => vv.size === s && vv.color === color);
                  const oos = !v || v.stock <= 0;
                  return (
                    <button
                      key={s as string}
                      onClick={() => setSize(s as string)}
                      disabled={oos}
                      className={`min-w-[3rem] px-3 py-2 text-xs uppercase border transition ${size === s ? "border-ink bg-ink text-bone" : "border-border hover:border-foreground"} ${oos ? "opacity-40 line-through cursor-not-allowed" : ""}`}
                    >
                      {s as string}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            onClick={handleAdd}
            className="w-full bg-primary text-primary-foreground py-4 text-xs uppercase tracking-widest hover:bg-primary/90 flex items-center justify-center gap-2 transition"
          >
            <ShoppingBag size={16} /> Agregar al carrito
          </button>

          {p.description && (
            <div className="pt-4 border-t border-border">
              <p className="eyebrow mb-3">Descripción</p>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{p.description}</p>
            </div>
          )}

          <div className="pt-4 border-t border-border space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-3"><Truck size={16} /> Envíos a toda Argentina</div>
            <div className="flex items-center gap-3"><RotateCcw size={16} /> Cambios y devoluciones dentro de 15 días</div>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
