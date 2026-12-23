export function requireThat(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}

export function field(value, max, label) {
  requireThat(
    typeof value === "string" && value.trim() && value.trim().length <= max,
    `Campo inválido: ${label} (até ${max} caracteres).`,
  );
  return value.trim();
}

export function positiveInt(value, max = 2147483647) {
  const n = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  requireThat(Number.isInteger(n) && n > 0 && n <= max, "Número inválido.");
  return n;
}

// Express 4 não encaminha rejeições de handlers async automaticamente.
export const handle = (fn) => (req, res, next) => fn(req, res, next).catch(next);
