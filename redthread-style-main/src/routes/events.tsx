import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { listEvents } from "@/lib/shop.functions";
import { formatDate } from "@/lib/format";
import eventImg from "@/assets/event-1.jpg";

const opts = queryOptions({ queryKey: ["events"], queryFn: () => listEvents() });

export const Route = createFileRoute("/events")({
  head: () => ({
    meta: [
      { title: "Eventos — Boutique" },
      { name: "description", content: "Lanzamientos, presentaciones y eventos privados de la boutique." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(opts),
  component: Events,
});

function Events() {
  const { data: events } = useSuspenseQuery(opts);
  return (
    <SiteLayout>
      <section className="max-w-[1200px] mx-auto px-5 lg:px-10 py-16">
        <p className="eyebrow">Agenda</p>
        <h1 className="font-display text-5xl mt-3 max-w-2xl">Eventos y lanzamientos</h1>
        <p className="text-muted-foreground mt-4 max-w-xl">Vení a ver las nuevas colecciones en persona. Los miembros Gold tienen acceso prioritario.</p>

        <div className="mt-14 space-y-10">
          {events.length === 0 && (
            <div className="border border-border p-10 text-center text-muted-foreground">Pronto anunciaremos nuevas fechas.</div>
          )}
          {events.map((e: any) => (
            <article key={e.id} className="grid md:grid-cols-[2fr_3fr] gap-6 border-b border-border pb-10">
              <div className="aspect-[4/3] bg-muted overflow-hidden">
                <img src={e.image_url ?? eventImg} alt={e.title} className="w-full h-full object-cover" loading="lazy" />
              </div>
              <div>
                <p className="eyebrow">{formatDate(e.starts_at)}</p>
                <h2 className="font-display text-3xl mt-3">{e.title}</h2>
                {e.location && <p className="text-sm text-muted-foreground mt-2">{e.location}</p>}
                <p className="text-sm mt-4 leading-relaxed">{e.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
