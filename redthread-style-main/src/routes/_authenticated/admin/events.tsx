import { createFileRoute } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { listEvents } from "@/lib/shop.functions";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/events")({
  component: AdminEvents,
});

function AdminEvents() {
  const { data, isLoading } = useQuery(queryOptions({ queryKey: ["events"], queryFn: () => listEvents() }));
  return (
    <div>
      <p className="eyebrow">Comunidad</p>
      <h1 className="font-display text-4xl mt-2 mb-8">Eventos</h1>
      {isLoading ? <p className="text-sm text-muted-foreground">Cargando…</p> : (
        <div className="space-y-3">
          {(data ?? []).map((e: any) => (
            <div key={e.id} className="border border-border bg-card p-5 flex justify-between items-center">
              <div>
                <p className="eyebrow">{formatDate(e.starts_at)}</p>
                <p className="font-display text-xl mt-1">{e.title}</p>
                <p className="text-xs text-muted-foreground">{e.location}</p>
              </div>
              <span className={`text-xs px-2 py-1 ${e.active ? "bg-secondary" : "bg-muted text-muted-foreground"}`}>
                {e.active ? "Activo" : "Inactivo"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
