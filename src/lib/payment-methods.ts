/**
 * The payment methods the site may offer, and which of them are actually wired.
 *
 * Nothing here charges anyone. A method appears as selectable only when the
 * provider's credentials for that method exist in the environment; until then it
 * is listed with the reason it is unavailable, so a customer never meets a button
 * that cannot work and the owner never sees an option he has not enabled.
 *
 * Paymob issues one integration id per payment method, so each method below maps
 * to its own id: a card id cannot collect a wallet payment.
 */
export type PaymentMethodCode =
  | "CASH"
  | "CARD"
  | "INSTAPAY"
  | "VODAFONE_CASH"
  | "ORANGE_CASH"
  | "ETISALAT_CASH"
  | "WE_PAY";

export type PaymentMethod = {
  code: PaymentMethodCode;
  label: string;
  /** True when the credentials for this method exist. */
  enabled: boolean;
  /** Why it is unavailable, when it is. */
  reason?: string;
};

function env(name: string): string {
  return (process.env[name] || "").trim();
}

/** The Paymob integration id for one method, when it has been set. */
export function integrationIdFor(code: PaymentMethodCode): string {
  const map: Record<PaymentMethodCode, string> = {
    CASH: "",
    CARD: env("PAYMOB_INTEGRATION_CARD"),
    INSTAPAY: env("PAYMOB_INTEGRATION_INSTAPAY"),
    VODAFONE_CASH: env("PAYMOB_INTEGRATION_VODAFONE_CASH"),
    ORANGE_CASH: env("PAYMOB_INTEGRATION_ORANGE_CASH"),
    ETISALAT_CASH: env("PAYMOB_INTEGRATION_ETISALAT_CASH"),
    WE_PAY: env("PAYMOB_INTEGRATION_WE_PAY"),
  };
  return map[code];
}

/** True when the account keys exist at all: without them no online method works. */
export function onlinePaymentsConfigured(): boolean {
  return Boolean(env("PAYMOB_SECRET_KEY") || env("PAYMOB_API_KEY"));
}

const METHODS: { code: PaymentMethodCode; label: string }[] = [
  { code: "CASH", label: "Cash on delivery" },
  { code: "CARD", label: "Card (Visa, Mastercard, Meeza)" },
  { code: "INSTAPAY", label: "InstaPay" },
  { code: "VODAFONE_CASH", label: "Vodafone Cash" },
  { code: "ORANGE_CASH", label: "Orange Cash" },
  { code: "ETISALAT_CASH", label: "Etisalat Cash" },
  { code: "WE_PAY", label: "WE Pay" },
];

/**
 * Every method, with whether it can be chosen right now.
 *
 * Cash on delivery always works. An online method needs the account keys and its
 * own integration id; without both it says so instead of failing at the end.
 */
export function paymentMethods(): PaymentMethod[] {
  const keys = onlinePaymentsConfigured();
  return METHODS.map((method) => {
    if (method.code === "CASH") return { ...method, enabled: true };
    if (!keys) return { ...method, enabled: false, reason: "Online payment is not connected yet." };
    if (!integrationIdFor(method.code)) {
      return { ...method, enabled: false, reason: "This method is not enabled on the payment account yet." };
    }
    return { ...method, enabled: true };
  });
}

/** The method codes a customer is allowed to choose. */
export function selectableMethods(): PaymentMethodCode[] {
  return paymentMethods().filter((method) => method.enabled).map((method) => method.code);
}
