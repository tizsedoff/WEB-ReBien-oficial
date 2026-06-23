import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, ShoppingBag, User, Menu, X, MapPin, Clock, Instagram, Facebook, Mail, MessageCircle } from "lucide-react";
import { useCart } from "@/lib/cart";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/Logo";
import { BUSINESS, waLink } from "@/lib/business";

const NAV = [
  { to: "/shop", label: "Tienda" },
  { to: "/shop?sale=true", label: "Ofertas" },
];

export function Header() {
  const { count } = useCart();
  const [authed, setAuthed] = useState(false);
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setAuthed(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => setOpen(false), [path]);

  return (
    <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-border">
      <div className="max-w-[1400px] mx-auto px-5 lg:px-10 h-16 flex items-center justify-between">
        <button
          className="md:hidden -ml-2 p-2"
          onClick={() => setOpen((o) => !o)}
          aria-label="Menú"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>

        <Link to="/" aria-label="ReBien — Inicio">
          <Logo className="h-9 w-auto" />
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to.split("?")[0]}
              search={n.to.includes("?") ? Object.fromEntries(new URLSearchParams(n.to.split("?")[1])) as any : undefined}
              className="hover:text-primary transition-colors"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link to="/shop" className="p-2 hover:text-primary" aria-label="Buscar">
            <Search size={18} />
          </Link>
          <Link
            to={authed ? "/account" : "/auth"}
            className="p-2 hover:text-primary"
            aria-label="Cuenta"
          >
            <User size={18} />
          </Link>
          <Link to="/cart" className="p-2 hover:text-primary relative" aria-label="Carrito">
            <ShoppingBag size={18} />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-primary text-primary-foreground text-[10px] font-medium rounded-full w-4 h-4 flex items-center justify-center">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {open && (
        <nav className="md:hidden border-t border-border bg-background">
          <div className="flex flex-col px-5 py-4 gap-3 text-sm">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to.split("?")[0]}
                search={n.to.includes("?") ? Object.fromEntries(new URLSearchParams(n.to.split("?")[1])) as any : undefined}
                className="py-1"
              >
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-32 border-t border-border bg-secondary/40">
      <div className="max-w-[1400px] mx-auto px-5 lg:px-10 py-16 grid md:grid-cols-4 gap-10">
        <div>
          <Logo className="h-10 w-auto" />
          <p className="text-sm text-muted-foreground mt-3 max-w-xs">
            Boutique de ropa para mujer en {BUSINESS.city}, {BUSINESS.province}. Envíos a toda Argentina y retiro en el local.
          </p>
          <div className="flex gap-3 mt-4">
            <a href={waLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="p-2 border border-border hover:text-primary"><MessageCircle size={16} /></a>
            {BUSINESS.instagram && (
              <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="p-2 border border-border hover:text-primary"><Instagram size={16} /></a>
            )}
            {BUSINESS.facebook && (
              <a href={BUSINESS.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="p-2 border border-border hover:text-primary"><Facebook size={16} /></a>
            )}
          </div>
        </div>
        <div>
          <p className="eyebrow mb-3">Visitanos</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2"><MapPin size={14} className="mt-0.5 shrink-0" /><a href={BUSINESS.mapsUrl} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">{BUSINESS.address}</a></li>
            <li className="flex items-start gap-2"><Clock size={14} className="mt-0.5 shrink-0" /><span>{BUSINESS.hours}</span></li>
            <li className="flex items-start gap-2"><Mail size={14} className="mt-0.5 shrink-0" /><a href={`mailto:${BUSINESS.email}`} className="hover:text-foreground">{BUSINESS.email}</a></li>
            <li className="flex items-start gap-2"><span className="font-semibold text-foreground">WhatsApp:</span><a href={waLink()} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">{BUSINESS.whatsappDisplay}</a></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-3">Tienda</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shop" className="hover:text-primary">Todos los productos</Link></li>
            <li><Link to="/auth" className="hover:text-primary">Iniciar sesión</Link></li>
            <li><Link to="/account" className="hover:text-primary">Mi cuenta</Link></li>
            <li><Link to="/cart" className="hover:text-primary">Carrito</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-3">Medios de pago</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>Mercado Pago</li>
            <li>Tarjetas de crédito y débito</li>
            <li>Transferencia bancaria</li>
            <li>Efectivo en local</li>
          </ul>
          <p className="eyebrow mb-2 mt-5">Envíos</p>
          <p className="text-sm text-muted-foreground">A toda Argentina por Correo Argentino y Andreani. Retiro gratis en {BUSINESS.city}.</p>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="max-w-[1400px] mx-auto px-5 lg:px-10 py-5 flex flex-col md:flex-row justify-between gap-2 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} {BUSINESS.name}. Todos los derechos reservados.</span>
          <span>Hecho con cariño en {BUSINESS.city}, {BUSINESS.province}</span>
        </div>
      </div>
    </footer>
  );
}

export function SiteLayout({ children, bare }: { children: React.ReactNode; bare?: boolean }) {
  return (
    <div className={cn("min-h-screen flex flex-col", bare && "bg-background")}>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
