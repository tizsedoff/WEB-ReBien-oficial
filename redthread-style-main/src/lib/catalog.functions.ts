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

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/* ----------------------------- BRANDS ----------------------------- */

const brandSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  logo_url: z.string().trim().max(500).optional().nullable(),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color hex inválido")
    .default("#C8102E"),
  featured: z.boolean().default(false),
});

export const adminCreateBrand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => brandSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const slug = data.slug || slugify(data.name);
    const { data: row, error } = await supabaseAdmin
      .from("brands")
      .insert({ ...data, slug })
      .select("*")
      .single();
    if (error) throw error;
    return row;
  });

export const adminUpdateBrand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), patch: brandSchema.partial() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("brands").update(data.patch).eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const adminDeleteBrand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("brands").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

/* ---------------------------- PRODUCTS ---------------------------- */

const variantSchema = z.object({
  size: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(40),
  stock: z.number().int().min(0).default(0),
  sku: z.string().trim().max(60).optional().nullable(),
});

const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  brand_id: z.string().uuid().optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  gender: z.enum(["mujer", "hombre", "unisex", "nino"]).default("unisex"),
  price: z.number().min(0),
  discount_price: z.number().min(0).nullable().optional(),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  images: z.array(z.string().trim().min(1).max(500)).default([]),
  variants: z.array(variantSchema).default([]),
});

export const adminCreateProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => productSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const slug = data.slug || slugify(data.name);
    const { images, variants, ...rest } = data;
    const { data: product, error } = await supabaseAdmin
      .from("products")
      .insert({ ...rest, slug })
      .select("id")
      .single();
    if (error) throw error;
    if (images.length) {
      const { error: e2 } = await supabaseAdmin.from("product_images").insert(
        images.map((url, i) => ({ product_id: product.id, url, position: i })),
      );
      if (e2) throw e2;
    }
    if (variants.length) {
      const { error: e3 } = await supabaseAdmin.from("product_variants").insert(
        variants.map((v) => ({ ...v, product_id: product.id })),
      );
      if (e3) throw e3;
    }
    return { id: product.id, slug };
  });

export const adminUpdateProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        patch: productSchema.partial().omit({ images: true, variants: true }),
        images: z.array(z.string().min(1).max(500)).optional(),
        variants: z.array(variantSchema).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (Object.keys(data.patch).length) {
      const { error } = await supabaseAdmin.from("products").update(data.patch).eq("id", data.id);
      if (error) throw error;
    }
    if (data.images) {
      await supabaseAdmin.from("product_images").delete().eq("product_id", data.id);
      if (data.images.length) {
        const { error } = await supabaseAdmin.from("product_images").insert(
          data.images.map((url, i) => ({ product_id: data.id, url, position: i })),
        );
        if (error) throw error;
      }
    }
    if (data.variants) {
      await supabaseAdmin.from("product_variants").delete().eq("product_id", data.id);
      if (data.variants.length) {
        const { error } = await supabaseAdmin.from("product_variants").insert(
          data.variants.map((v) => ({ ...v, product_id: data.id })),
        );
        if (error) throw error;
      }
    }
    return { ok: true };
  });

export const adminDeleteProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("products").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const adminGetProduct = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("products")
      .select(
        "*, images:product_images(url, position), variants:product_variants(id, size, color, stock, sku)",
      )
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw error;
    return row;
  });
