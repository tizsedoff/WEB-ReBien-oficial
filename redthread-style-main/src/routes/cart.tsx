import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { useCart } from "@/lib/cart";
import { formatARS } from "@/lib/format";
import { Trash2, Minus, Plus, ShoppingBag } from "lucide-react";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Carrito — Boutique" }] }),
  component: Cart,
});

function Cart() {
  const { items, remove, setQty, subtotal } = useCart();

  if (items.length === 0) {
    return (
      <SiteLayout>
        <div className="max-w-md mx-auto py-32 px-5 text-center">
          <ShoppingBag size={32} className="mx-auto text-muted-foreground" />
          <h1 className="font-display text-3xl mt-6">Tu carrito está vacío</h1>
          <p className="text-muted-foreground text-sm mt-2">Empezá a explorar la tienda.</p>
          <Link to="/shop" className="inline-flex mt-8 bg-primary text-primary-foreground px-6 py-3 text-xs uppercase tracking-widest">
            Ir a la tienda
          </Link>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="max-w-[1200px] mx-auto px-5 lg:px-10 py-14 grid lg:grid-cols-[1fr_360px] gap-10">
        <div>
          <p className="eyebrow">Carrito</p>
          <h1 className="font-display text-4xl mt-3 mb-10">Tu selección</h1>

          <div className="divide-y divide-border">
            {items.map((i) => (
              <div key={i.variantId} className="py-6 flex gap-4">
                <div className="w-24 h-32 bg-muted shrink-0 overflow-hidden">
                  {i.imageUrl && <img src={i.imageUrl} alt={i.name} className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  {i.brand && <p className="eyebrow">{i.brand}</p>}
                  <Link to="/product/$slug" params={{ slug: i.productSlug }} className="block mt-1 hover:text-primary text-sm">{i.name}</Link>
                  <p className="text-xs text-muted-foreground mt-1">{i.size} · {i.color}</p>
                  <div className="flex items-center gap-3 mt-3">
                    <div className="flex items-center border border-border">
                      <button onClick={() => setQty(i.variantId, i.quantity - 1)} className="p-2 hover:bg-secondary"><Minus size={12} /></button>
                      <span className="w-8 text-center text-sm">{i.quantity}</span>
                      <button onClick={() => setQty(i.variantId, i.quantity + 1)} className="p-2 hover:bg-secondary"><Plus size={12} /></button>
                    </div>
                    <button onClick={() => remove(i.variantId)} className="text-muted-foreground hover:text-destructive p-2"><Trash2 size={14} /></button>
                  </div>
                </div>
                <p className="text-sm">{formatARS(i.unitPrice * i.quantity)}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="bg-secondary/50 p-7 h-fit lg:sticky lg:top-24">
          <p className="eyebrow mb-4">Resumen</p>
          <div className="flex justify-between text-sm mb-2">
            <span>Subtotal</span><span>{formatARS(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm mb-2 text-muted-foreground">
            <span>Envío</span><span>Se calcula en checkout</span>
          </div>
          <div className="border-t border-border mt-4 pt-4 flex justify-between font-medium">
            <span>Total estimado</span><span>{formatARS(subtotal)}</span>
          </div>
          <Link to="/checkout" className="block text-center mt-6 bg-primary text-primary-foreground py-4 text-xs uppercase tracking-widest hover:bg-primary/90">
            Finalizar compra
          </Link>
          <p className="text-xs text-muted-foreground mt-4 text-center">
            Pagá con tarjeta o Mercado Pago. Envíos a todo el país.
          </p>
        </aside>
      </div>
    </SiteLayout>
  );
}
