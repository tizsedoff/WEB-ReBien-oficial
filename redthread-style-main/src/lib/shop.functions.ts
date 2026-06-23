import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Public reads use admin client (RLS allows public reads anyway, but this avoids needing a bearer during SSR)
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const listBrands = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const { data, error } = await sb
    .from("brands")
    .select("id, name, slug, logo_url, featured")
    .order("name");
  if (error) throw error;
  return data ?? [];
});

export const listCategories = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const { data, error } = await sb
    .from("categories")
    .select("id, name, slug, parent_id, position")
    .order("position");
  if (error) throw error;
  return data ?? [];
});

export const listEvents = createServerFn({ method: "GET" }).handler(async () => {
  const sb = await admin();
  const { data, error } = await sb
    .from("events")
    .select("*")
    .eq("active", true)
    .order("starts_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
});

const filterSchema = z
  .object({
    search: z.string().optional(),
    brand: z.string().optional(),
    category: z.string().optional(),
    gender: z.string().optional(),
    minPrice: z.number().optional(),
    maxPrice: z.number().optional(),
    onSale: z.boolean().optional(),
    featured: z.boolean().optional(),
    limit: z.number().optional(),
  })
  .optional();

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => filterSchema.parse(input ?? {}))
  .handler(async ({ data }) => {
    const sb = await admin();
    const f = data ?? {};
    let q = sb
      .from("products")
      .select(
        "id, name, slug, price, discount_price, gender, featured, brand:brands(name, slug, color), category:categories(name, slug), images:product_images(url, position)",
      )
      .eq("active", true);

    if (f.search) q = q.ilike("name", `%${f.search}%`);
    if (f.brand) q = q.eq("brand.slug", f.brand);
    if (f.category) q = q.eq("category.slug", f.category);
    if (f.gender) q = q.eq("gender", f.gender as any);
    if (f.minPrice != null) q = q.gte("price", f.minPrice);
    if (f.maxPrice != null) q = q.lte("price", f.maxPrice);
    if (f.onSale) q = q.not("discount_price", "is", null);
    if (f.featured) q = q.eq("featured", true);
    if (f.limit) q = q.limit(f.limit);

    q = q.order("created_at", { ascending: false });

    const { data: rows, error } = await q;
    if (error) throw error;
    return (rows ?? []).map((p: any) => ({
      ...p,
      image: p.images?.sort((a: any, b: any) => a.position - b.position)[0]?.url ?? null,
    }));
  });

export const getProductBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: z.string() }).parse(input))
  .handler(async ({ data }) => {
    const sb = await admin();
    const { data: product, error } = await sb
      .from("products")
      .select(
        "*, brand:brands(name, slug), category:categories(name, slug), images:product_images(url, position, alt), variants:product_variants(id, size, color, stock, sku)",
      )
      .eq("slug", data.slug)
      .eq("active", true)
      .maybeSingle();
    if (error) throw error;
    if (!product) return null;
    product.images?.sort((a: any, b: any) => a.position - b.position);
    return product;
  });
