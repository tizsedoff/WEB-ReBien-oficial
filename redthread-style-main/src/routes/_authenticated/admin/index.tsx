import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminStats } from "@/lib/admin.functions";
import { formatARS } from "@/lib/format";
import { TrendingUp, ShoppingBag, Store, AlertTriangle } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: Dashboard,
});

function Dashboard() {
  const fn = useServerFn(adminStats);
  const { data, isLoading } = useQuery({ queryKey: ["admin-stats"], queryFn: () => fn() });

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Cargando…</p>;

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Resumen</p>
        <h1 className="font-display text-4xl mt-2">Dashboard</h1>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={TrendingUp} label="Ventas hoy" value={formatARS(data.todaySales)} sub={`${data.todayCount} pedidos`} />
        <Stat icon={ShoppingBag} label="Ventas del mes" value={formatARS(data.monthSales)} sub={`${data.monthCount} pedidos`} />
        <Stat icon={Store} label="Online vs Físico" value={`${formatARS(data.online)} / ${formatARS(data.physical)}`} sub="este mes" />
        <Stat icon={AlertTriangle} label="Stock crítico" value={String(data.lowStock.length)} sub="variantes ≤ 3 unidades" highlight />
      </div>

      <div className="bg-card border border-border p-6">
        <p className="eyebrow mb-4">Ventas diarias · este mes</p>
        <div className="h-72">
          <ResponsiveContainer>
            <AreaChart data={data.series}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }}
                formatter={(v: any) => formatARS(Number(v))}
              />
              <Area type="monotone" dataKey="online" stroke="oklch(0.5 0.21 25)" fill="oklch(0.5 0.21 25 / 0.2)" />
              <Area type="monotone" dataKey="physical" stroke="oklch(0.74 0.12 85)" fill="oklch(0.74 0.12 85 / 0.2)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-6 mt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-2"><span className="w-2 h-2 bg-primary" /> Online</span>
          <span className="flex items-center gap-2"><span className="w-2 h-2 bg-gold" /> Físico</span>
        </div>
      </div>

      <div className="bg-card border border-border p-6">
        <p className="eyebrow mb-4">Stock bajo</p>
        {data.lowStock.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todo en orden.</p>
        ) : (
          <div className="divide-y divide-border text-sm">
            {data.lowStock.slice(0, 10).map((v: any) => (
              <div key={v.id} className="py-2 flex justify-between">
                <span>{v.product?.name} <span className="text-muted-foreground">· {v.size}/{v.color}</span></span>
                <span className={v.stock === 0 ? "text-destructive font-medium" : "text-primary"}>{v.stock} u.</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, highlight }: any) {
  return (
    <div className={`p-5 border ${highlight ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
      <div className="flex items-center justify-between">
        <p className="eyebrow">{label}</p>
        <Icon size={16} className={highlight ? "text-primary" : "text-muted-foreground"} />
      </div>
      <p className="font-display text-2xl mt-3">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </div>
  );
}
