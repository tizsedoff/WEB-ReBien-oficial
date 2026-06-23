import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { getMyRoles } from "@/lib/auth.functions";
import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, Package, ShoppingCart, Boxes, Tag, Calendar, KeyRound, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/orders", label: "Pedidos", icon: ShoppingCart },
  { to: "/admin/inventory", label: "Inventario", icon: Boxes },
  { to: "/admin/products", label: "Productos", icon: Package },
  { to: "/admin/brands", label: "Marcas", icon: Tag },
  { to: "/admin/events", label: "Eventos", icon: Calendar },
  { to: "/admin/codes", label: "Códigos", icon: KeyRound },
];

function AdminLayout() {
  const fetchRoles = useServerFn(getMyRoles);
  const { data: roles, isLoading } = useQuery({ queryKey: ["my-roles"], queryFn: () => fetchRoles() });
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (isLoading) {
    return <div className="p-10 text-sm text-muted-foreground">Verificando acceso…</div>;
  }
  const isStaff = (roles ?? []).some((r) => r === "admin" || r === "manager");
  if (!isStaff) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="eyebrow">Acceso restringido</p>
          <h1 className="font-display text-4xl mt-3">Sólo para staff</h1>
          <p className="text-muted-foreground mt-3">Necesitás un código de manager para acceder a esta área.</p>
          <Link to="/" className="inline-flex mt-6 items-center gap-2 underline"><ArrowLeft size={14} /> Volver</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-secondary/30">
      <aside className="w-60 bg-ink text-bone p-6 sticky top-0 h-screen hidden md:flex flex-col">
        <Link to="/" className="bg-bone/10 p-2 inline-block w-fit"><Logo className="h-8 w-auto" /></Link>
        <p className="eyebrow text-bone/50 mt-1">Panel</p>
        <nav className="mt-10 flex-1 space-y-0.5">
          {NAV.map((n) => {
            const active = n.exact ? path === n.to : path.startsWith(n.to);
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${active ? "bg-bone/10 text-bone" : "text-bone/60 hover:text-bone hover:bg-bone/5"}`}
              >
                <Icon size={15} /> {n.label}
              </Link>
            );
          })}
        </nav>
        <Link to="/" className="text-xs text-bone/50 flex items-center gap-2 hover:text-bone">
          <ArrowLeft size={12} /> Volver al sitio
        </Link>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden bg-ink text-bone w-full fixed top-0 z-30 px-4 py-3 flex justify-between items-center">
        <Link to="/" className="bg-bone/10 p-1.5"><Logo className="h-6 w-auto" /></Link>
        <nav className="flex gap-1 overflow-x-auto">
          {NAV.map((n) => {
            const Icon = n.icon;
            return <Link key={n.to} to={n.to} className="p-2 text-bone/70"><Icon size={16} /></Link>;
          })}
        </nav>
      </div>

      <main className="flex-1 p-6 lg:p-10 mt-12 md:mt-0 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}
