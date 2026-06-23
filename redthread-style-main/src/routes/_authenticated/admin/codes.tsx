import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminListCodes, adminCreateCode } from "@/lib/admin.functions";
import { toast } from "sonner";
import { Copy, Plus } from "lucide-react";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/codes")({
  component: Codes,
});

function Codes() {
  const list = useServerFn(adminListCodes);
  const create = useServerFn(adminCreateCode);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["codes"], queryFn: () => list() });

  const gen = useMutation({
    mutationFn: (role: "admin" | "manager") => create({ data: { role } }),
    onSuccess: (r) => {
      toast.success(`Código creado: ${r.code}`);
      qc.invalidateQueries({ queryKey: ["codes"] });
    },
  });

  return (
    <div>
      <p className="eyebrow">Acceso</p>
      <h1 className="font-display text-4xl mt-2 mb-2">Códigos de manager</h1>
      <p className="text-sm text-muted-foreground mb-8">
        Generá un código y compartilo con la persona. Lo ingresa al registrarse y queda con permisos de staff.
      </p>

      <div className="flex gap-2 mb-6">
        <button onClick={() => gen.mutate("manager")} className="bg-primary text-primary-foreground px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2">
          <Plus size={14} /> Crear código de Manager
        </button>
        <button onClick={() => gen.mutate("admin")} className="bg-ink text-bone px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2">
          <Plus size={14} /> Crear código de Admin
        </button>
      </div>

      <div className="bg-card border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Código</th>
              <th className="px-4 py-3 font-medium">Rol</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Creado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading && <tr><td colSpan={4} className="p-6 text-muted-foreground">Cargando…</td></tr>}
            {(data ?? []).map((c: any) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-mono">
                  <button
                    onClick={() => { navigator.clipboard.writeText(c.code); toast.success("Copiado"); }}
                    className="flex items-center gap-2 hover:text-primary"
                  >
                    {c.code} <Copy size={12} />
                  </button>
                </td>
                <td className="px-4 py-3 capitalize">{c.role}</td>
                <td className="px-4 py-3">
                  {c.used ? <span className="text-muted-foreground">Usado · {formatDate(c.used_at)}</span> : <span className="text-primary">Disponible</span>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(c.created_at)}</td>
              </tr>
            ))}
            {data && data.length === 0 && <tr><td colSpan={4} className="p-6 text-muted-foreground">Todavía no hay códigos.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
