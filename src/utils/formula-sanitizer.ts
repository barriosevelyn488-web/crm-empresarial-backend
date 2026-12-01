const DANGEROUS_FORMULA_PREFIXES = new Set<string>(['=', '+', '-', '@', '\t', '\r']);

export interface SanitizedCellResult {
  readonly value: string;
  readonly wasNeutralized: boolean;
}

/**
 * Escudo Anti-CSV / Excel Formula Injection (OWASP A03).
 * Elimina bytes nulos (\x00), recorta espacios externos y neutraliza cualquier texto
 * que inicie con caracteres ejecutables en hojas de calculo (=, +, -, @, \t, \r).
 */
export function neutralizeFormulaInjection(rawCell: string | null | undefined): SanitizedCellResult {
  if (typeof rawCell !== 'string') {
    return { value: '', wasNeutralized: false };
  }

  const withoutNullBytes = rawCell.replace(/\0/g, '');
  if (withoutNullBytes.length === 0) {
    return { value: '', wasNeutralized: false };
  }

  const firstChar = withoutNullBytes.charAt(0);
  const trimmed = withoutNullBytes.trim();
  const firstTrimmedChar = trimmed.charAt(0);

  if (DANGEROUS_FORMULA_PREFIXES.has(firstChar) || DANGEROUS_FORMULA_PREFIXES.has(firstTrimmedChar)) {
    const cleanPayload = trimmed.replace(/^[\t\r]+/, '');
    return {
      value: `'${cleanPayload}`,
      wasNeutralized: true,
    };
  }

  return {
    value: trimmed,
    wasNeutralized: false,
  };
}
