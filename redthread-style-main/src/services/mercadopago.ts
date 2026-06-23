/**
 * Servicio de integración con Mercado Pago (Checkout Pro).
 *
 * ⚠️ ADVERTENCIA DE SEGURIDAD
 * Este módulo lee el Access Token desde `import.meta.env.VITE_MERCADO_PAGO_ACCESS_TOKEN`.
 * Cualquier variable con prefijo `VITE_` se incluye en el bundle del cliente y es
 * VISIBLE PÚBLICAMENTE. El Access Token es una credencial privada; lo correcto es
 * moverlo a una server function / secret del backend en cuanto sea posible.
 */

const MP_API_BASE = "https://api.mercadopago.com";

export type MPItem = {
  id?: string;
  title: string;
  description?: string;
  picture_url?: string;
  category_id?: string;
  quantity: number;
  currency_id?: "ARS" | "USD" | "BRL" | "CLP" | "COP" | "MXN" | "PEN" | "UYU";
  unit_price: number;
};

export type MPPayer = {
  name?: string;
  surname?: string;
  email?: string;
  phone?: { area_code?: string; number?: string };
  address?: {
    zip_code?: string;
    street_name?: string;
    street_number?: number;
  };
};

export type MPBackUrls = {
  success?: string;
  pending?: string;
  failure?: string;
};

export type MPPreferenceInput = {
  items: MPItem[];
  payer?: MPPayer;
  back_urls?: MPBackUrls;
  auto_return?: "approved" | "all";
  external_reference?: string;
  notification_url?: string;
  statement_descriptor?: string;
  shipments?: {
    cost?: number;
    mode?: "not_specified" | "custom";
    receiver_address?: {
      zip_code?: string;
      street_name?: string;
      street_number?: number;
      city_name?: string;
      state_name?: string;
      country_name?: string;
    };
  };
};

export type MPPreferenceResponse = {
  id: string;
  init_point: string;
  sandbox_init_point: string;
  client_id?: string;
  collector_id?: number;
  date_created?: string;
  items?: MPItem[];
};

export function getAccessToken(): string {
  const token = import.meta.env.VITE_MERCADO_PAGO_ACCESS_TOKEN as
    | string
    | undefined;
  if (!token) {
    throw new Error(
      "Falta VITE_MERCADO_PAGO_ACCESS_TOKEN. Definila en tu .env (ver .env.example).",
    );
  }
  return token;
}

export function isMercadoPagoConfigured(): boolean {
  try {
    return Boolean(getAccessToken());
  } catch {
    return false;
  }
}

/** Determina si el token es de producción o sandbox por su prefijo. */
export function isLiveToken(token = getAccessToken()): boolean {
  return token.startsWith("APP_USR-");
}

/**
 * Crea una preferencia de Checkout Pro y devuelve la URL para redirigir al pagador.
 */
export async function createPreference(
  input: MPPreferenceInput,
): Promise<MPPreferenceResponse> {
  const token = getAccessToken();

  const res = await fetch(`${MP_API_BASE}/checkout/preferences`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Mercado Pago respondió ${res.status}: ${errText || res.statusText}`,
    );
  }

  return (await res.json()) as MPPreferenceResponse;
}

/** Devuelve la URL apropiada (live o sandbox) según el token configurado. */
export function pickCheckoutUrl(pref: MPPreferenceResponse): string {
  return isLiveToken() ? pref.init_point : pref.sandbox_init_point;
}
