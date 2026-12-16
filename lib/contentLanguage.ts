export function normalizeContentLanguage(value: unknown): string {
  return typeof value === "string" && value.trim()
    ? value.trim().toLowerCase()
    : "pl";
}

export function isMissingLanguageCodeColumn(error: {
  code?: string;
  message: string;
}): boolean {
  const message = error.message.toLowerCase();

  return (
    message.includes("language_code") &&
    (error.code === "42703" ||
      message.includes("column") ||
      message.includes("schema cache"))
  );
}
