const DAY_MS = 24 * 60 * 60 * 1000;

export function registrationDeadline(closingDate: string | null | undefined): number | null {
  if (!closingDate) return null;
  const deadline = new Date(closingDate).getTime() + DAY_MS;
  return Number.isFinite(deadline) ? deadline : null;
}

export function isRegistrationClosed(closingDate: string | null | undefined, now = Date.now()): boolean {
  const deadline = registrationDeadline(closingDate);
  return deadline !== null && deadline < now;
}
