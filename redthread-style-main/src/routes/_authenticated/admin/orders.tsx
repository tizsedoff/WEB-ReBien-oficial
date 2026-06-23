import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminListOrders, adminUpdateOrderStatus } from "@/lib/admin.functions";
import { formatARS, formatDate } from "@/lib/format";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/orders")({
  component: Orders,
});

const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"] as const;

function Orders() {
  const fn = useServerFn(adminListOrders);
  const update = useServerFn(adminUpdateOrderStatus);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-orders"], queryFn: () => fn() });

  const mutate = useMutation({
    mutationFn: (vars: { id: string; status: any }) => update({ data: vars }),
    onSuccess: () => {
      toast.success("Estado actualizado");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
  });

  return (
    <div>
      <p className="eyebrow">Operaciones</p>
      <h1 className="font-display text-4xl mt-2 mb-8">Pedidos</h1>

      <div className="bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Canal</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={6} className="p-6 text-muted-foreground">Cargando…</td></tr>}
            {(data ?? []).map((o: any) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
                <td className="px-4 py-3">{formatDate(o.created_at)}</td>
                <td className="px-4 py-3">{o.customer_name ?? o.customer_email ?? "—"}</td>
                <td className="px-4 py-3 capitalize">{o.channel}</td>
                <td className="px-4 py-3">{formatARS(Number(o.total))}</td>
                <td className="px-4 py-3">
                  <select
                    value={o.status}
                    onChange={(e) => mutate.mutate({ id: o.id, status: e.target.value })}
                    className="bg-secondary border border-border px-2 py-1 text-xs capitalize"
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {data && data.length === 0 && <tr><td colSpan={6} className="p-6 text-muted-foreground">Sin pedidos todavía.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
