export function isPgUniqueViolation(
  error: unknown,
  constraintName?: string,
): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const candidate = error as {
    code?: unknown;
    constraint?: unknown;
    cause?: unknown;
  };

  if (candidate.code === '23505') {
    if (!constraintName) {
      return true;
    }
    return candidate.constraint === constraintName;
  }

  if (candidate.cause && candidate.cause !== error) {
    return isPgUniqueViolation(candidate.cause, constraintName);
  }

  return false;
}
