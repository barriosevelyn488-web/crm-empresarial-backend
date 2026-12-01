import { parsePhoneNumberFromString } from 'libphonenumber-js';

export interface PhoneNormalizationResult {
  readonly valid: boolean;
  readonly e164: string | null;
  readonly country: string | null;
  readonly error: string | null;
}

const GT_LOCAL_EIGHT_DIGITS_RE = /^[2-7]\d{7}$/;

/**
 * Normaliza un numero telefonico a formato internacional canonico E.164.
 * Por defecto asume region Guatemala ('GT', +502) cuando ingresan 8 digitos sin prefijo.
 */
export function normalizePhoneGt(rawInput: string | null | undefined): PhoneNormalizationResult {
  if (typeof rawInput !== 'string') {
    return {
      valid: false,
      e164: null,
      country: null,
      error: 'El telefono es obligatorio.',
    };
  }

  const sanitized = rawInput.replace(/\0/g, '').trim();
  if (sanitized.length === 0) {
    return {
      valid: false,
      e164: null,
      country: null,
      error: 'El telefono no puede estar vacio.',
    };
  }

  // Si viene como 502XXXXXXXX sin signo '+', anteponemos '+' para parseo determinista
  const compactDigits = sanitized.replace(/[\s().-]/g, '');
  let candidate = compactDigits;

  if (/^502[2-7]\d{7}$/.test(compactDigits)) {
    candidate = `+${compactDigits}`;
  } else if (GT_LOCAL_EIGHT_DIGITS_RE.test(compactDigits)) {
    candidate = `+502${compactDigits}`;
  }

  const parsed = parsePhoneNumberFromString(candidate, 'GT');
  if (!parsed || !parsed.isValid()) {
    return {
      valid: false,
      e164: null,
      country: null,
      error: `Formato telefonico invalido: "${sanitized}".`,
    };
  }

  // Regla adicional para numeros guatemaltecos: exigir 8 digitos nacionales iniciando en 2..7
  if (parsed.country === 'GT' && !GT_LOCAL_EIGHT_DIGITS_RE.test(parsed.nationalNumber)) {
    return {
      valid: false,
      e164: null,
      country: 'GT',
      error: `Numero de Guatemala invalido (debe tener 8 digitos validos): "${sanitized}".`,
    };
  }

  return {
    valid: true,
    e164: parsed.number,
    country: parsed.country ?? null,
    error: null,
  };
}
