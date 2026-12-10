import { parsePhoneNumberFromString } from "libphonenumber-js/min";

/**
 * Normalise a phone number to E.164. Numbers without a country code are treated as Indian (+91).
 * Returns null when the number is not plausible.
 */
export function normalizePhone(raw: string, defaultCountry: "IN" = "IN"): string | null {
  const cleaned = raw.trim().replace(/[^\d+]/g, "");
  if (cleaned.length < 6 || cleaned.length > 17) return null;
  // "0091..." international prefix and Indian trunk "0" prefix.
  const candidate = cleaned.startsWith("00") ? `+${cleaned.slice(2)}` : cleaned;
  const parsed = parsePhoneNumberFromString(candidate, defaultCountry);
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number; // E.164
}
