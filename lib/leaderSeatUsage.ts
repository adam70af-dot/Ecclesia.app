type SeatUsage = {
  usedSeats: number;
  maxSeats: number;
};

function parseSeatCount(value: unknown): number {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !/^\d+$/.test(value.trim()))
  ) {
    throw new Error("Nieprawidłowa liczba stanowisk liderów.");
  }

  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error("Nieprawidłowa liczba stanowisk liderów.");
  }

  return count;
}

export function parseLeaderSeatUsage(
  data: unknown,
  configuredMaxSeats: unknown,
): SeatUsage {
  const row: unknown = Array.isArray(data) ? data[0] : data;
  const fields =
    typeof row === "object" && row !== null
      ? (row as Record<string, unknown>)
      : null;

  return {
    usedSeats: parseSeatCount(fields ? fields.used_seats : row),
    maxSeats: parseSeatCount(fields?.max_seats ?? configuredMaxSeats ?? 4),
  };
}

export function getSeatUsagePercentage(usedSeats: number, maxSeats: number) {
  if (!Number.isFinite(usedSeats) || !Number.isFinite(maxSeats) || maxSeats <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(Math.round((usedSeats / maxSeats) * 100), 100));
}
