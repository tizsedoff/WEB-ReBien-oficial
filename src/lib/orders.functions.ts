import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const itemSchema = z.object({
  variantId: z.string().uuid(),
  productName: z.string(),
  size: z.string(),
  color: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: z.number().min(0),
});

const addressSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(6),
  street: z.string().min(2),
  number: z.string().min(1),
  apartment: z.string().optional(),
  city: z.string().min(2),
  province: z.string().min(2),
  postalCode: z.string().min(3),
  notes: z.string().optional(),
});

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        items: z.array(itemSchema).min(1),
        address: addressSchema,
        shippingCost: z.number().min(0),
        paymentMethod: z.enum(["mercadopago", "card", "transfer", "cash_on_delivery"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const subtotal = data.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const total = subtotal + data.shippingCost;

    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        channel: "online",
        status: "pending",
        subtotal,
        shipping_cost: data.shippingCost,
        total,
        shipping_address: data.address,
        payment_method: data.paymentMethod,
      })
      .select("id")
      .single();
    if (error) throw error;

    const itemsPayload = data.items.map((i) => ({
      order_id: order.id,
      variant_id: i.variantId,
      product_name: i.productName,
      size: i.size,
      color: i.color,
      quantity: i.quantity,
      unit_price: i.unitPrice,
    }));
    const { error: e2 } = await supabase.from("order_items").insert(itemsPayload);
    if (e2) throw e2;

    return { orderId: order.id, total };
  });

export const listMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("orders")
      .select("id, created_at, status, total, channel")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  });
