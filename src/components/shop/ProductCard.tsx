import { Link } from "@tanstack/react-router";
import { formatARS } from "@/lib/format";

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  price: number;
  discount_price?: number | null;
  image?: string | null;
  brand?: { name: string; color?: string | null } | null;
};

export function ProductCard({ p }: { p: ProductCardData }) {
  const hasDiscount = p.discount_price != null && p.discount_price < p.price;
  const finalPrice = hasDiscount ? p.discount_price! : p.price;
  return (
    <Link to="/product/$slug" params={{ slug: p.slug }} className="group block">
      <div className="aspect-[4/5] bg-muted overflow-hidden mb-3 relative">
        {p.image ? (
          <img
            src={p.image}
            alt={p.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            Sin imagen
          </div>
        )}
        {hasDiscount && (
          <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-[10px] px-2 py-1 tracking-wider">
            OFERTA
          </span>
        )}
      </div>
      <div>
        {p.brand && (
          <p className="text-[11px] uppercase tracking-widest flex items-center gap-1.5" style={{ color: p.brand.color ?? undefined }}>
            <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: p.brand.color ?? "currentColor" }} />
            {p.brand.name}
          </p>
        )}
        <p className="text-sm mt-0.5 group-hover:text-primary transition-colors">{p.name}</p>
        <p className="text-sm mt-1">
          {hasDiscount && (
            <span className="text-muted-foreground line-through mr-2 text-xs">
              {formatARS(p.price)}
            </span>
          )}
          <span className={hasDiscount ? "text-primary" : ""}>{formatARS(finalPrice)}</span>
        </p>
      </div>
    </Link>
  );
}
