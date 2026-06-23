import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const redeemManagerCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ code: z.string().min(4).max(64) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ok, error } = await supabaseAdmin.rpc("redeem_manager_code", {
      _user_id: userId,
      _code: data.code,
    });
    if (error) throw error;
    return { ok: !!ok };
  });

export const getMyRoles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    if (error) throw error;
    return (data ?? []).map((r) => r.role as string);
  });

const MANAGER_CODE = "1626";
const MANAGER_PASSWORD = "ReBien1626";
const MANAGER_EMAIL = "managers@rebien.local";

export const managerQuickLogin = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        name: z.string().trim().min(2).max(80),
        code: z.string().trim().min(1).max(32),
        password: z.string().min(1).max(64),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    if (data.code !== MANAGER_CODE || data.password !== MANAGER_PASSWORD) {
      return { ok: false as const, error: "Código o contraseña inválidos." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Find or create the shared manager auth user
    const list = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    let userId = list.data.users.find((u) => u.email === MANAGER_EMAIL)?.id;

    if (!userId) {
      const created = await supabaseAdmin.auth.admin.createUser({
        email: MANAGER_EMAIL,
        password: MANAGER_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: "Equipo ReBien" },
      });
      if (created.error || !created.data.user) {
        return { ok: false as const, error: created.error?.message ?? "No se pudo crear la cuenta." };
      }
      userId = created.data.user.id;
    } else {
      // Ensure password matches (in case it drifted)
      await supabaseAdmin.auth.admin.updateUserById(userId, { password: MANAGER_PASSWORD });
    }

    // Ensure profile + manager role
    await supabaseAdmin.from("profiles").upsert(
      { id: userId, full_name: "Equipo ReBien" },
      { onConflict: "id" },
    );
    await supabaseAdmin.from("user_roles").upsert(
      { user_id: userId, role: "manager" },
      { onConflict: "user_id,role" },
    );

    return { ok: true as const, email: MANAGER_EMAIL, password: MANAGER_PASSWORD };
  });
