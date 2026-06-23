## Boutique — Tienda de ropa completa

Diseño: paleta **negro / blanco / gris claro / rojo / dorado**, minimalista editorial tipo Zara/Aritzia, tipografía display serif + sans para body.

### Stack

- TanStack Start + Lovable Cloud (auth + DB + storage)
- Pagos: scaffolding listo; integración Stripe real se activa en una segunda iteración (te lo aviso al final con el botón de pagos).

### Nota sobre pagos

Aunque elegiste Stripe, para **productos físicos con inventario y envío** lo ideal es **Shopify**. Stripe procesa pagos pero no gestiona envíos/inventario por sí solo. Construyo la tienda con carrito y checkout simulado; te dejo recomendaciones para activar pagos reales al final.

### Base de datos (Lovable Cloud)

- `profiles` (id, full_name, avatar_url, member_tier)
- `user_roles` (user_id, role: admin/manager/customer) — separada, con `has_role()` SECURITY DEFINER
- `categories` (slug, name, parent_id)
- `products` (id, name, slug, description, price, discount_price, category_id, gender, featured, active)
- `product_variants` (product_id, size, color, stock)
- `product_images` (product_id, url, position)
- `orders` (id, user_id, total, status, channel: online/physical, created_at)
- `order_items` (order_id, variant_id, quantity, unit_price)
- `events` (title, description, image, starts_at, ends_at)
- `subscriptions` (user_id, tier: basic/gold, started_at, active)
- `manager_codes` (code, used, used_by) — códigos especiales para que un usuario se registre como manager

### Páginas públicas

1. `/` — Hero editorial, secciones destacadas, eventos, banner suscripción
2. `/shop` — Grid de productos con buscador, filtros (categoría, género, talla, color, precio, descuento)
3. `/product/$slug` — Detalle: galería, selector talla/color, agregar al carrito
4. `/cart` — Carrito (estado local + sync si está logueado)
5. `/checkout` — Form de envío y resumen (simulado por ahora)
6. `/events` — Listado de eventos/lanzamientos
7. `/membership` — Planes Basic / Gold con beneficios
8. `/auth` — Login + Registro (email/password + Google), tab oculto "Soy manager" con código

### Área autenticada (`/_authenticated/`)

- `/account` — Perfil, pedidos, suscripción

### Panel admin (`/_authenticated/admin/`) — gate por rol

- `/admin` — Dashboard con KPIs (ventas hoy, mes, top productos, stock bajo) usando Recharts
- `/admin/products` — CRUD productos + variantes + imágenes
- `/admin/orders` — Lista pedidos online + registro de venta física manual
- `/admin/inventory` — Control de stock por variante
- `/admin/events` — CRUD eventos
- `/admin/codes` — Generar códigos de manager
- `/admin/analytics` — Gráficos de ventas por canal/categoría/período

### Sistema de diseño

- `src/styles.css`: tokens oklch para negro, blanco, gris, **rojo carmín** (`#c8102e`), **dorado** (`#c9a44c`)
- Tipografía: Playfair Display (display) + Inter (body) vía Google Fonts
- Variantes de Button: `hero`, `gold`, `ghost-line`
- Layout principal con header sticky minimalista + footer editorial

### Auth & seguridad

- Email/password + Google (managed)
- Trigger `on_auth_user_created` → crea profile + rol "customer"
- Registro de manager: usuario ingresa código válido → al confirmar, server fn marca el código usado y agrega rol "manager"
- RLS estricto en todas las tablas; admin/manager bypass vía `has_role()`

### Entregable v1

Todo lo anterior funcional con datos seed (categorías, ~12 productos demo con imágenes generadas, 2 eventos, 1 código manager demo). Carrito persistente. Búsqueda y filtros. Admin operativo. Pagos reales = siguiente paso.

¿Procedo con esto?

pagos con Mercado Pago, tarjetas bancaras, envios a toda argentina y un catalogo donde los manages puedan poner marca por marca y que no quede suelto

&nbsp;