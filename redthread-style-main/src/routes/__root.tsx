import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { CartProvider } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "sonner";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { BUSINESS } from "@/lib/business";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="font-display text-6xl mt-4">Página no encontrada</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Lo que buscás no existe o fue movido.
        </p>
        <Link
          to="/"
          className="inline-flex mt-8 items-center justify-center bg-primary text-primary-foreground px-6 py-3 text-xs uppercase tracking-widest hover:bg-primary/90 transition-colors"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-2xl">Algo no salió bien</h1>
        <p className="mt-2 text-sm text-muted-foreground">Probá refrescar la página.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="bg-primary text-primary-foreground px-5 py-2 text-xs uppercase tracking-widest"
          >
            Reintentar
          </button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ReBien Boutique — Moda femenina en Oberá, Misiones" },
      { name: "description", content: "Boutique de ropa femenina en Oberá, Misiones. Marcas seleccionadas, envíos a toda Argentina y retiro en el local. Pagá con Mercado Pago." },
      { property: "og:site_name", content: "ReBien Boutique" },
      { property: "og:title", content: "ReBien Boutique — Moda femenina en Oberá, Misiones" },
      { property: "og:description", content: "Boutique de ropa femenina en Oberá, Misiones. Envíos a toda Argentina y retiro en el local." },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "es_AR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "ReBien Boutique — Moda femenina en Oberá" },
      { name: "twitter:description", content: "Boutique de ropa femenina en Oberá, Misiones. Envíos a toda Argentina." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/SbBgQ3sS4eb8nf0fcWpWG5Or5YC3/social-images/social-1780609469951-Logo_re_bien.webp" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/SbBgQ3sS4eb8nf0fcWpWG5Or5YC3/social-images/social-1780609469951-Logo_re_bien.webp" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ClothingStore",
          name: BUSINESS.name,
          image: "https://ruby-blossom-shop.lovable.app/og.jpg",
          url: "https://ruby-blossom-shop.lovable.app",
          telephone: BUSINESS.whatsappDisplay,
          address: {
            "@type": "PostalAddress",
            streetAddress: BUSINESS.address,
            addressLocality: BUSINESS.city,
            addressRegion: BUSINESS.province,
            addressCountry: "AR",
          },
          openingHours: BUSINESS.hoursSchemaOrg,
          sameAs: [BUSINESS.instagram, BUSINESS.facebook].filter(Boolean),
        }),
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    const onChunkError = (e: Event | PromiseRejectionEvent) => {
      const msg = String((e as any)?.reason?.message ?? (e as any)?.message ?? "");
      if (
        /Importing a module script failed|Failed to fetch dynamically imported module|ChunkLoadError|error loading dynamically imported module/i.test(
          msg,
        )
      ) {
        try {
          const key = "rebien.reloaded.chunk";
          if (sessionStorage.getItem(key) !== "1") {
            sessionStorage.setItem(key, "1");
            window.location.reload();
          }
        } catch {
          window.location.reload();
        }
      }
    };
    window.addEventListener("error", onChunkError);
    window.addEventListener("unhandledrejection", onChunkError);
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener("error", onChunkError);
      window.removeEventListener("unhandledrejection", onChunkError);
    };
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <Outlet />
        <WhatsAppFab />
        <Toaster position="top-center" />
      </CartProvider>
    </QueryClientProvider>
  );
}
