export function getErrorMessage(error: unknown): string | null {
  if (typeof error === "string" && error.trim()) {
    return error.trim();
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  if (typeof error === "object" && error !== null) {
    const details = ["message", "details", "hint", "code"]
      .map((key) => {
        const value = Reflect.get(error, key);
        return typeof value === "string" ? value.trim() : "";
      })
      .filter(Boolean);

    if (details.length > 0) {
      return [...new Set(details)].join(" — ");
    }
  }

  return null;
}
