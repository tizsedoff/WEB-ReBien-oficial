import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient, queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import { listProducts, listBrands, listCategories } from "@/lib/shop.functions";
import {
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminGetProduct,
} from "@/lib/catalog.functions";
import { formatARS } from "@/lib/format";
import { toast } from "sonner";
import { Plus, Trash2, X, Pencil } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/products")({
  component: Products,
});

type Variant = { size: string; color: string; stock: number; sku?: string | null };

type FormState = {
  name: string;
  description: string;
  brand_id: string;
  category_id: string;
  gender: "mujer" | "hombre" | "unisex" | "nino";
  price: string;
  discount_price: string;
  featured: boolean;
  active: boolean;
  images: string[];
  variants: Variant[];
};

const blank = (): FormState => ({
  name: "",
  description: "",
  brand_id: "",
  category_id: "",
  gender: "unisex",
  price: "",
  discount_price: "",
  featured: false,
  active: true,
  images: [],
  variants: [],
});

function Products() {
  const qc = useQueryClient();
  const { data: products, isLoading } = useQuery(
    queryOptions({ queryKey: ["admin-products"], queryFn: () => listProducts({ data: {} }) }),
  );
  const { data: brands } = useQuery({ queryKey: ["brands"], queryFn: () => listBrands() });
  const { data: categories } = useQuery({ queryKey: ["categories"], queryFn: () => listCategories() });

  const [editing, setEditing] = useState<string | null>(null); // id or "new"
  const remove = useServerFn(adminDeleteProduct);
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Producto eliminado");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["admin-inventory"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Error"),
  });

  return (
    <div>
      <div className="flex items-end justify-between mb-6">
        <div>
          <p className="eyebrow">Catálogo</p>
          <h1 className="font-display text-4xl mt-2">Productos</h1>
        </div>
        <button onClick={() => setEditing("new")} className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm">
          <Plus size={14} /> Nuevo producto
        </button>
      </div>

      <div className="bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Producto</th>
              <th className="px-4 py-3 font-medium">Marca</th>
              <th className="px-4 py-3 font-medium">Categoría</th>
              <th className="px-4 py-3 font-medium">Género</th>
              <th className="px-4 py-3 font-medium">Precio</th>
              <th className="px-4 py-3 font-medium w-32"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={6} className="p-6 text-muted-foreground">Cargando…</td></tr>}
            {(products ?? []).map((p: any) => (
              <tr key={p.id}>
                <td className="px-4 py-3 flex items-center gap-3">
                  {p.image && <img src={p.image} className="w-10 h-12 object-cover" alt="" />}
                  <div>
                    <p>{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.slug}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{p.brand?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{p.category?.name ?? "—"}</td>
                <td className="px-4 py-3 capitalize">{p.gender}</td>
                <td className="px-4 py-3">
                  {p.discount_price ? (
                    <span><span className="line-through text-muted-foreground">{formatARS(p.price)}</span> <span className="text-primary">{formatARS(p.discount_price)}</span></span>
                  ) : formatARS(p.price)}
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => setEditing(p.id)} className="p-1 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                  <button onClick={() => confirm(`¿Eliminar ${p.name}?`) && delMut.mutate(p.id)} className="p-1 text-muted-foreground hover:text-primary"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <ProductDrawer
          id={editing}
          brands={brands ?? []}
          categories={categories ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["admin-products"] });
            qc.invalidateQueries({ queryKey: ["admin-inventory"] });
          }}
        />
      )}
    </div>
  );
}

function ProductDrawer({
  id,
  brands,
  categories,
  onClose,
  onSaved,
}: {
  id: string;
  brands: any[];
  categories: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isNew = id === "new";
  const create = useServerFn(adminCreateProduct);
  const update = useServerFn(adminUpdateProduct);
  const get = useServerFn(adminGetProduct);

  const [form, setForm] = useState<FormState>(blank());
  const [loaded, setLoaded] = useState(isNew);

  useQuery({
    queryKey: ["admin-product", id],
    enabled: !isNew && !loaded,
    queryFn: async () => {
      const p: any = await get({ data: { id } });
      if (p) {
        setForm({
          name: p.name ?? "",
          description: p.description ?? "",
          brand_id: p.brand_id ?? "",
          category_id: p.category_id ?? "",
          gender: p.gender ?? "unisex",
          price: String(p.price ?? ""),
          discount_price: p.discount_price ? String(p.discount_price) : "",
          featured: !!p.featured,
          active: p.active !== false,
          images: (p.images ?? []).sort((a: any, b: any) => a.position - b.position).map((i: any) => i.url),
          variants: (p.variants ?? []).map((v: any) => ({ size: v.size, color: v.color, stock: v.stock, sku: v.sku })),
        });
        setLoaded(true);
      }
      return p;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const base = {
        name: form.name,
        description: form.description || null,
        brand_id: form.brand_id || null,
        category_id: form.category_id || null,
        gender: form.gender,
        price: Number(form.price),
        discount_price: form.discount_price ? Number(form.discount_price) : null,
        featured: form.featured,
        active: form.active,
      };
      if (isNew) {
        return create({ data: { ...base, images: form.images, variants: form.variants } });
      }
      return update({ data: { id, patch: base, images: form.images, variants: form.variants } });
    },
    onSuccess: () => {
      toast.success(isNew ? "Producto creado" : "Producto actualizado");
      onSaved();
    },
    onError: (e: any) => toast.error(e.message ?? "Error"),
  });

  const [newImg, setNewImg] = useState("");
  const [newVar, setNewVar] = useState<Variant>({ size: "", color: "", stock: 0, sku: "" });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-2xl bg-background h-full overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-background border-b border-border px-6 py-4 flex justify-between items-center z-10">
          <h2 className="font-display text-2xl">{isNew ? "Nuevo producto" : "Editar producto"}</h2>
          <button onClick={onClose}><X size={18} /></button>
        </div>

        <div className="p-6 space-y-6">
          {!loaded ? <p className="text-sm text-muted-foreground">Cargando…</p> : (
          <>
          <section className="space-y-3">
            <p className="eyebrow">Información</p>
            <input className="bg-secondary border border-border px-3 py-2 text-sm w-full" placeholder="Nombre *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <textarea className="bg-secondary border border-border px-3 py-2 text-sm w-full" placeholder="Descripción" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <select className="bg-secondary border border-border px-3 py-2 text-sm" value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })}>
                <option value="">— Marca —</option>
                {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select className="bg-secondary border border-border px-3 py-2 text-sm" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                <option value="">— Categoría —</option>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="bg-secondary border border-border px-3 py-2 text-sm" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as any })}>
                <option value="unisex">Unisex</option>
                <option value="mujer">Mujer</option>
                <option value="hombre">Hombre</option>
                <option value="nino">Niño</option>
              </select>
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Destacado
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Activo
              </label>
              <input type="number" step="0.01" className="bg-secondary border border-border px-3 py-2 text-sm" placeholder="Precio *" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <input type="number" step="0.01" className="bg-secondary border border-border px-3 py-2 text-sm" placeholder="Precio con descuento" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} />
            </div>
          </section>

          <section>
            <p className="eyebrow mb-3">Imágenes (URL)</p>
            <div className="flex gap-2 mb-3">
              <input className="bg-secondary border border-border px-3 py-2 text-sm flex-1" placeholder="https://..." value={newImg} onChange={(e) => setNewImg(e.target.value)} />
              <button onClick={() => { if (newImg) { setForm({ ...form, images: [...form.images, newImg] }); setNewImg(""); } }} className="bg-primary text-primary-foreground px-3 text-sm">Agregar</button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {form.images.map((url, i) => (
                <div key={i} className="relative">
                  <img src={url} className="w-full aspect-square object-cover" alt="" />
                  <button onClick={() => setForm({ ...form, images: form.images.filter((_, j) => j !== i) })} className="absolute top-1 right-1 bg-background/80 p-1"><X size={12} /></button>
                </div>
              ))}
            </div>
          </section>

          <section>
            <p className="eyebrow mb-3">Variantes (talle + color + stock)</p>
            <div className="grid grid-cols-12 gap-2 mb-3">
              <input className="col-span-3 bg-secondary border border-border px-2 py-1.5 text-sm" placeholder="Talle" value={newVar.size} onChange={(e) => setNewVar({ ...newVar, size: e.target.value })} />
              <input className="col-span-4 bg-secondary border border-border px-2 py-1.5 text-sm" placeholder="Color" value={newVar.color} onChange={(e) => setNewVar({ ...newVar, color: e.target.value })} />
              <input type="number" className="col-span-2 bg-secondary border border-border px-2 py-1.5 text-sm" placeholder="Stock" value={newVar.stock} onChange={(e) => setNewVar({ ...newVar, stock: Number(e.target.value) })} />
              <input className="col-span-2 bg-secondary border border-border px-2 py-1.5 text-sm" placeholder="SKU" value={newVar.sku ?? ""} onChange={(e) => setNewVar({ ...newVar, sku: e.target.value })} />
              <button onClick={() => { if (newVar.size && newVar.color) { setForm({ ...form, variants: [...form.variants, newVar] }); setNewVar({ size: "", color: "", stock: 0, sku: "" }); } }} className="col-span-1 bg-primary text-primary-foreground text-sm">+</button>
            </div>
            <ul className="divide-y divide-border border border-border">
              {form.variants.map((v, i) => (
                <li key={i} className="px-3 py-2 text-sm flex items-center gap-3">
                  <span className="flex-1">{v.size} · {v.color} {v.sku ? `· ${v.sku}` : ""}</span>
                  <input type="number" value={v.stock} onChange={(e) => { const next = [...form.variants]; next[i] = { ...v, stock: Number(e.target.value) }; setForm({ ...form, variants: next }); }} className="w-20 bg-secondary border border-border px-2 py-1 text-xs" />
                  <button onClick={() => setForm({ ...form, variants: form.variants.filter((_, j) => j !== i) })} className="text-muted-foreground hover:text-primary"><Trash2 size={13} /></button>
                </li>
              ))}
              {form.variants.length === 0 && <li className="px-3 py-4 text-xs text-muted-foreground">Sin variantes todavía</li>}
            </ul>
          </section>

          <button disabled={!form.name || !form.price || save.isPending} onClick={() => save.mutate()} className="w-full bg-primary text-primary-foreground py-3 text-sm disabled:opacity-50">
            {save.isPending ? "Guardando…" : isNew ? "Crear producto" : "Guardar cambios"}
          </button>
          </>
          )}
        </div>
      </div>
    </div>
  );
}
