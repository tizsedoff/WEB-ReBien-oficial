import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { listBrands } from "@/lib/shop.functions";
import { adminCreateBrand, adminUpdateBrand, adminDeleteBrand } from "@/lib/catalog.functions";
import { toast } from "sonner";
import { Trash2, Plus, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/brands")({
  component: Brands,
});

type BrandRow = {
  id: string;
  name: string;
  slug: string;
  color: string;
  description?: string | null;
  logo_url?: string | null;
  featured: boolean;
};

function Brands() {
  const qc = useQueryClient();
  const create = useServerFn(adminCreateBrand);
  const update = useServerFn(adminUpdateBrand);
  const remove = useServerFn(adminDeleteBrand);
  const { data, isLoading } = useQuery({
    queryKey: ["brands"],
    queryFn: () => listBrands() as Promise<BrandRow[]>,
  });

  const [form, setForm] = useState({ name: "", description: "", logo_url: "", color: "#C8102E", featured: false });

  const createMut = useMutation({
    mutationFn: () => create({ data: form }),
    onSuccess: () => {
      toast.success("Marca creada");
      setForm({ name: "", description: "", logo_url: "", color: "#C8102E", featured: false });
      qc.invalidateQueries({ queryKey: ["brands"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Error"),
  });

  const updateMut = useMutation({
    mutationFn: (vars: { id: string; patch: Partial<BrandRow> }) => update({ data: vars }),
    onSuccess: () => {
      toast.success("Marca actualizada");
      qc.invalidateQueries({ queryKey: ["brands"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Error"),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Marca eliminada");
      qc.invalidateQueries({ queryKey: ["brands"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Error"),
  });

  return (
    <div>
      <p className="eyebrow">Catálogo</p>
      <h1 className="font-display text-4xl mt-2 mb-2">Marcas</h1>
      <p className="text-sm text-muted-foreground mb-8">Gestioná las marcas y asigná un color identificativo a cada una.</p>

      <div className="bg-card border border-border p-5 mb-8 max-w-2xl">
        <p className="eyebrow mb-3">Nueva marca</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <input className="bg-secondary border border-border px-3 py-2 text-sm" placeholder="Nombre *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="bg-secondary border border-border px-3 py-2 text-sm" placeholder="URL del logo (opcional)" value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} />
          <textarea className="bg-secondary border border-border px-3 py-2 text-sm sm:col-span-2" placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          <label className="flex items-center gap-2 text-sm">
            <span>Color</span>
            <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-9 w-14 bg-transparent border border-border" />
            <input type="text" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="bg-secondary border border-border px-2 py-1 text-xs w-24" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
            Destacada
          </label>
        </div>
        <button
          disabled={!form.name || createMut.isPending}
          onClick={() => createMut.mutate()}
          className="mt-4 inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 text-sm disabled:opacity-50"
        >
          <Plus size={14} /> Crear marca
        </button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(data ?? []).map((b) => (
            <BrandCard key={b.id} b={b} onSave={(patch) => updateMut.mutate({ id: b.id, patch })} onDelete={() => delMut.mutate(b.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function BrandCard({ b, onSave, onDelete }: { b: BrandRow; onSave: (patch: Partial<BrandRow>) => void; onDelete: () => void }) {
  const [color, setColor] = useState(b.color || "#C8102E");
  const [featured, setFeatured] = useState(b.featured);
  const dirty = color !== b.color || featured !== b.featured;

  return (
    <div className="border border-border bg-card p-5 relative">
      <span className="absolute top-0 left-0 h-1 w-full" style={{ background: color }} />
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-2xl" style={{ color }}>{b.name}</p>
          <p className="text-xs text-muted-foreground mt-1">/{b.slug}</p>
        </div>
        <button onClick={() => confirm(`¿Eliminar ${b.name}?`) && onDelete()} className="text-muted-foreground hover:text-primary p-1">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="mt-4 flex items-center gap-3 text-xs">
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-7 w-10 bg-transparent border border-border" />
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
          Destacada
        </label>
        {dirty && (
          <button onClick={() => onSave({ color, featured })} className="ml-auto inline-flex items-center gap-1 text-primary">
            <Save size={12} /> Guardar
          </button>
        )}
      </div>
    </div>
  );
}
