import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { listMyOrders } from "@/lib/orders.functions";
import { getMyRoles } from "@/lib/auth.functions";
import { supabase } from "@/integrations/supabase/client";
import { formatARS, formatDate } from "@/lib/format";
import { LogOut, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "Mi cuenta — Boutique" }] }),
  component: Account,
});

function Account() {
  const navigate = useNavigate();
  const fetchOrders = useServerFn(listMyOrders);
  const fetchRoles = useServerFn(getMyRoles);
  const orders = useQuery({ queryKey: ["my-orders"], queryFn: () => fetchOrders() });
  const roles = useQuery({ queryKey: ["my-roles"], queryFn: () => fetchRoles() });
  const isStaff = (roles.data ?? []).some((r) => r === "admin" || r === "manager");

  const logout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <SiteLayout>
      <section className="max-w-[1100px] mx-auto px-5 lg:px-10 py-14">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="eyebrow">Mi cuenta</p>
            <h1 className="font-display text-4xl mt-3">Hola</h1>
          </div>
          <div className="flex gap-3">
            {isStaff && (
              <Link to="/admin" className="inline-flex items-center gap-2 bg-ink text-bone px-4 py-2 text-xs uppercase tracking-widest">
                <ShieldCheck size={14} /> Panel
              </Link>
            )}
            <button onClick={logout} className="inline-flex items-center gap-2 border border-border px-4 py-2 text-xs uppercase tracking-widest hover:bg-secondary">
              <LogOut size={14} /> Salir
            </button>
          </div>
        </div>

        <h2 className="font-display text-2xl mb-4">Mis pedidos</h2>
        {orders.isLoading ? (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : (orders.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground border border-border p-8">Todavía no hiciste compras. <Link to="/shop" className="underline">Ir a la tienda</Link>.</p>
        ) : (
          <div className="border border-border divide-y divide-border">
            {(orders.data ?? []).map((o) => (
              <div key={o.id} className="p-4 flex justify-between items-center text-sm">
                <div>
                  <p className="font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8)}</p>
                  <p>{formatDate(o.created_at)} · <span className="capitalize">{o.status}</span></p>
                </div>
                <p>{formatARS(Number(o.total))}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
