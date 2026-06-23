import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminInventory, adminUpdateStock } from "@/lib/admin.functions";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/admin/inventory")({
  component: Inventory,
});

function Inventory() {
  const fn = useServerFn(adminInventory);
  const upd = useServerFn(adminUpdateStock);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-inventory"], queryFn: () => fn() });
  const [search, setSearch] = useState("");

  const mutate = useMutation({
    mutationFn: (vars: { variantId: string; stock: number }) => upd({ data: vars }),
    onSuccess: () => {
      toast.success("Stock actualizado");
      qc.invalidateQueries({ queryKey: ["admin-inventory"] });
    },
  });

  const filtered = (data ?? []).filter((v: any) =>
    !search || `${v.product?.name} ${v.size} ${v.color} ${v.product?.brand?.name ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div>
      <p className="eyebrow">Logística</p>
      <h1 className="font-display text-4xl mt-2 mb-6">Control de stock</h1>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar producto, talle, color…"
        className="bg-card border border-border px-3 py-2 text-sm w-full max-w-sm mb-6"
      />
      <div className="bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Producto</th>
              <th className="px-4 py-3 font-medium">Marca</th>
              <th className="px-4 py-3 font-medium">Talle</th>
              <th className="px-4 py-3 font-medium">Color</th>
              <th className="px-4 py-3 font-medium w-32">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={5} className="p-6 text-muted-foreground">Cargando…</td></tr>}
            {filtered.map((v: any) => (
              <tr key={v.id}>
                <td className="px-4 py-3">{v.product?.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{v.product?.brand?.name ?? "—"}</td>
                <td className="px-4 py-3">{v.size}</td>
                <td className="px-4 py-3">{v.color}</td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    defaultValue={v.stock}
                    onBlur={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isNaN(n) && n !== v.stock) mutate.mutate({ variantId: v.id, stock: n });
                    }}
                    className={`w-20 bg-secondary border border-border px-2 py-1 text-sm ${v.stock <= 3 ? "border-primary" : ""}`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
