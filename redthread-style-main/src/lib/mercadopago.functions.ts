import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const itemSchema = z.object({
  variantId: z.string(),
  name: z.string(),
  size: z.string(),
  color: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: z.number().min(0),
  imageUrl: z
    .preprocess(
      (v) => {
        if (typeof v !== "string") return v;
        const s = v.trim();
        if (!s) return undefined;
        try {
          const u = new URL(s);
          return u.protocol === "http:" || u.protocol === "https:" ? s : undefined;
        } catch {
          return undefined;
        }
      },
      z.string().url().optional().nullable(),
    )
    .optional()
    .nullable(),
});

const addressSchema = z.object({
  fullName: z.string(),
  phone: z.string(),
  street: z.string(),
  number: z.string(),
  postalCode: z.string(),
  city: z.string(),
  province: z.string(),
});

const inputSchema = z.object({
  orderId: z.string(),
  items: z.array(itemSchema).min(1),
  address: addressSchema,
  shippingCost: z.number().min(0),
  origin: z.string().url(),
});

export type CreatePreferenceResult = {
  preferenceId: string;
  initPoint: string;
  isSandbox: boolean;
};

function getAccessToken(): string {
  const token =
    process.env.MERCADO_PAGO_ACCESS_TOKEN ||
    process.env.VITE_MERCADO_PAGO_ACCESS_TOKEN;
  if (!token) {
    throw new Error(
      "Mercado Pago no está configurado. Definí MERCADO_PAGO_ACCESS_TOKEN en el servidor.",
    );
  }
  return token;
}

export const createMercadoPagoPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<CreatePreferenceResult> => {
    const token = getAccessToken();
    const isSandbox = !token.startsWith("APP_USR-");

    const body = {
      items: data.items.map((i) => ({
        id: i.variantId,
        title: `${i.name} (${i.size}/${i.color})`,
        quantity: i.quantity,
        unit_price: Number(i.unitPrice),
        currency_id: "ARS",
        picture_url: i.imageUrl ?? undefined,
      })),
      payer: {
        name: data.address.fullName,
        phone: { number: data.address.phone },
        address: {
          zip_code: data.address.postalCode,
          street_name: data.address.street,
          street_number: Number(data.address.number) || undefined,
        },
      },
      shipments:
        data.shippingCost > 0
          ? {
              cost: data.shippingCost,
              mode: "not_specified" as const,
            }
          : undefined,
      back_urls: {
        success: `${data.origin}/account`,
        pending: `${data.origin}/account`,
        failure: `${data.origin}/checkout`,
      },
      auto_return: "approved" as const,
      external_reference: data.orderId,
      statement_descriptor: "ReBien",
    };

    const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        `Mercado Pago ${res.status}: ${errText || res.statusText}`,
      );
    }

    const pref = (await res.json()) as {
      id: string;
      init_point: string;
      sandbox_init_point: string;
    };

    return {
      preferenceId: pref.id,
      initPoint: isSandbox ? pref.sandbox_init_point : pref.init_point,
      isSandbox,
    };
  });
