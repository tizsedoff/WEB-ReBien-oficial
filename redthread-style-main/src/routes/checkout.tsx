import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { useCart } from "@/lib/cart";
import { formatARS } from "@/lib/format";
import { PROVINCIAS_AR, shippingCost } from "@/lib/argentina";
import { useState, useEffect, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createOrder } from "@/lib/orders.functions";
import { createMercadoPagoPreference } from "@/lib/mercadopago.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout — Boutique" }] }),
  component: Checkout,
});

type PaymentMethod = "mercadopago" | "card" | "transfer" | "cash_on_delivery";

function Checkout() {
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const create = useServerFn(createOrder);
  const createMpPref = useServerFn(createMercadoPagoPreference);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    street: "",
    number: "",
    apartment: "",
    city: "",
    province: "Buenos Aires",
    postalCode: "",
    notes: "",
  });
  const [payment, setPayment] = useState<PaymentMethod>("mercadopago");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user));
  }, []);

  useEffect(() => {
    if (items.length === 0) navigate({ to: "/cart" });
  }, [items.length, navigate]);

  const shipping = useMemo(
    () => shippingCost(form.province, subtotal),
    [form.province, subtotal],
  );
  const total = subtotal + shipping;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    if (!authed) {
      toast.error("Iniciá sesión para finalizar la compra");
      navigate({ to: "/auth", search: { redirect: "/checkout" } as any });
      return;
    }

    if (items.length === 0) {
      toast.error("Tu carrito está vacío");
      return;
    }

    setSubmitting(true);
    try {
      const res = await create({
        data: {
          items: items.map((i) => ({
            variantId: i.variantId,
            productName: i.name,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
          })),
          address: form,
          shippingCost: shipping,
          paymentMethod: payment,
        },
      });

      if (payment === "mercadopago") {
        const pref = await createMpPref({
          data: {
            orderId: res.orderId,
            items: items.map((i) => ({
              variantId: i.variantId,
              name: i.name,
              size: i.size,
              color: i.color,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              imageUrl: i.imageUrl ?? null,
            })),
            address: {
              fullName: form.fullName,
              phone: form.phone,
              street: form.street,
              number: form.number,
              postalCode: form.postalCode,
              city: form.city,
              province: form.province,
            },
            shippingCost: shipping,
            origin: window.location.origin,
          },
        });
        clear();
        window.location.href = pref.initPoint;
        return;
      }

      clear();
      toast.success("¡Pedido creado! Total " + formatARS(res.total));
      navigate({ to: "/account" });
    } catch (err: any) {
      console.error("[checkout] submit failed", err);
      toast.error(err?.message ?? "No pudimos procesar tu pedido");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SiteLayout>
      <form
        onSubmit={submit}
        className="max-w-[1200px] mx-auto px-5 lg:px-10 py-14 grid lg:grid-cols-[1fr_380px] gap-10"
      >
        <div className="space-y-8">
          <div>
            <p className="eyebrow">Paso 1</p>
            <h2 className="font-display text-3xl mt-2 mb-6">Datos de envío</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Nombre completo *" value={form.fullName} onChange={(v) => setForm({ ...form, fullName: v })} required />
              <Field label="Teléfono *" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required />
              <Field label="Calle *" value={form.street} onChange={(v) => setForm({ ...form, street: v })} required />
              <Field label="Número *" value={form.number} onChange={(v) => setForm({ ...form, number: v })} required />
              <Field label="Piso / Depto" value={form.apartment} onChange={(v) => setForm({ ...form, apartment: v })} />
              <Field label="Código postal *" value={form.postalCode} onChange={(v) => setForm({ ...form, postalCode: v })} required />
              <Field label="Ciudad *" value={form.city} onChange={(v) => setForm({ ...form, city: v })} required />
              <div>
                <label className="eyebrow block mb-2">Provincia *</label>
                <select
                  value={form.province}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                  className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink"
                >
                  {PROVINCIAS_AR.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <p className="eyebrow">Paso 2</p>
            <h2 className="font-display text-3xl mt-2 mb-6">Forma de pago</h2>
            <div className="space-y-2">
              {(
                [
                  { id: "mercadopago", label: "Mercado Pago (Tarjetas, efectivo, transferencia)" },
                  { id: "card", label: "Tarjeta de crédito o débito" },
                  { id: "transfer", label: "Transferencia bancaria" },
                  { id: "cash_on_delivery", label: "Pago al recibir (sujeto a zona)" },
                ] as { id: PaymentMethod; label: string }[]
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-3 border p-4 text-sm cursor-pointer ${
                    payment === opt.id ? "border-ink bg-secondary/60" : "border-border"
                  }`}
                >
                  <input
                    type="radio"
                    name="pay"
                    checked={payment === opt.id}
                    onChange={() => setPayment(opt.id)}
                    className="accent-primary"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              * Al confirmar con Mercado Pago, te redirigimos a la pasarela para completar el pago.
            </p>
          </div>
        </div>

        <aside className="bg-secondary/50 p-7 h-fit lg:sticky lg:top-24 space-y-4">
          <p className="eyebrow">Tu pedido</p>
          <div className="divide-y divide-border text-sm">
            {items.map((i) => (
              <div key={i.variantId} className="py-3 flex justify-between gap-3">
                <span className="truncate">
                  {i.quantity}× {i.name}{" "}
                  <span className="text-muted-foreground">
                    ({i.size}/{i.color})
                  </span>
                </span>
                <span>{formatARS(i.unitPrice * i.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-border pt-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatARS(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Envío a {form.province}</span>
              <span>{shipping === 0 ? "Gratis" : formatARS(shipping)}</span>
            </div>
            <div className="flex justify-between font-medium border-t border-border mt-3 pt-3 text-base">
              <span>Total</span>
              <span>{formatARS(total)}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-primary-foreground py-4 text-xs uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50"
          >
            {submitting
              ? "Procesando…"
              : payment === "mercadopago"
                ? "Pagar con Mercado Pago"
                : "Confirmar pedido"}
          </button>
          {authed === false && (
            <p className="text-xs text-muted-foreground text-center">
              Vas a necesitar iniciar sesión para confirmar.
            </p>
          )}
        </aside>
      </form>
    </SiteLayout>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="eyebrow block mb-2">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-secondary border border-border px-3 py-3 text-sm focus:outline-none focus:border-ink"
      />
    </div>
  );
}
