import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertStaff(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .in("role", ["admin", "manager"]);
  if (error) throw error;
  if (!data || data.length === 0) throw new Error("Forbidden");
}

export const adminStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const [{ data: todayOrders }, { data: monthOrders }, { data: lowStock }, { data: byChannel }] =
      await Promise.all([
        supabaseAdmin.from("orders").select("total").gte("created_at", today.toISOString()),
        supabaseAdmin.from("orders").select("total, channel, created_at").gte("created_at", monthStart.toISOString()),
        supabaseAdmin
          .from("product_variants")
          .select("id, size, color, stock, product:products(name, slug)")
          .lte("stock", 3)
          .order("stock"),
        supabaseAdmin
          .from("orders")
          .select("channel, total")
          .gte("created_at", monthStart.toISOString()),
      ]);

    const todaySales = (todayOrders ?? []).reduce((s, o: any) => s + Number(o.total ?? 0), 0);
    const monthSales = (monthOrders ?? []).reduce((s, o: any) => s + Number(o.total ?? 0), 0);
    const online = (byChannel ?? []).filter((o: any) => o.channel === "online").reduce((s, o: any) => s + Number(o.total ?? 0), 0);
    const physical = (byChannel ?? []).filter((o: any) => o.channel === "physical").reduce((s, o: any) => s + Number(o.total ?? 0), 0);

    // Daily series for month
    const days: Record<string, { online: number; physical: number }> = {};
    for (const o of monthOrders ?? []) {
      const d = new Date((o as any).created_at).toISOString().slice(0, 10);
      days[d] = days[d] || { online: 0, physical: 0 };
      const ch = (o as any).channel as "online" | "physical";
      days[d][ch] += Number((o as any).total ?? 0);
    }
    const series = Object.entries(days)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, v]) => ({ day: day.slice(5), ...v }));

    return {
      todaySales,
      monthSales,
      todayCount: todayOrders?.length ?? 0,
      monthCount: monthOrders?.length ?? 0,
      lowStock: lowStock ?? [],
      online,
      physical,
      series,
    };
  });

export const adminListOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("id, created_at, status, total, channel, customer_name, customer_email, user_id")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return data ?? [];
  });

export const adminUpdateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), status: z.enum(["pending", "paid", "shipped", "delivered", "cancelled"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("orders").update({ status: data.status }).eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const adminCreatePhysicalSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        customerName: z.string().optional(),
        items: z
          .array(
            z.object({
              variantId: z.string().uuid(),
              productName: z.string(),
              size: z.string(),
              color: z.string(),
              quantity: z.number().int().min(1),
              unitPrice: z.number().min(0),
            }),
          )
          .min(1),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const subtotal = data.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        channel: "physical",
        status: "paid",
        customer_name: data.customerName ?? "Venta mostrador",
        subtotal,
        total: subtotal,
        payment_method: "cash",
      })
      .select("id")
      .single();
    if (error) throw error;
    const { error: e2 } = await supabaseAdmin.from("order_items").insert(
      data.items.map((i) => ({
        order_id: order.id,
        variant_id: i.variantId,
        product_name: i.productName,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        unit_price: i.unitPrice,
      })),
    );
    if (e2) throw e2;
    return { orderId: order.id };
  });

export const adminInventory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("product_variants")
      .select("id, size, color, stock, product:products(id, name, slug, brand:brands(name))")
      .order("stock");
    if (error) throw error;
    return data ?? [];
  });

export const adminUpdateStock = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ variantId: z.string().uuid(), stock: z.number().int().min(0) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("product_variants")
      .update({ stock: data.stock })
      .eq("id", data.variantId);
    if (error) throw error;
    return { ok: true };
  });

export const adminListCodes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("manager_codes")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

export const adminCreateCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ role: z.enum(["admin", "manager"]).default("manager") }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertStaff(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const code = "BTQ-" + Math.random().toString(36).slice(2, 8).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    const { error } = await supabaseAdmin.from("manager_codes").insert({ code, role: data.role });
    if (error) throw error;
    return { code };
  });
