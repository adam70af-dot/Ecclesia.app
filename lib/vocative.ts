const irregularVocatives: Record<string, string> = {
  maja: "maju",
  ola: "olu",
  hela: "helu",
  ela: "elu",
  ula: "ulu",
  zosia: "zosiu",
};

function capitalize(value: string) {
  return value.charAt(0).toLocaleUpperCase("pl-PL") + value.slice(1);
}

export function getVocativeName(firstName?: string | null): string {
  const originalName = firstName?.trim();

  if (!originalName) {
    return "Przyjacielu";
  }

  const name = originalName.toLocaleLowerCase("pl-PL");
  const irregular = irregularVocatives[name];

  if (irregular) {
    return capitalize(irregular);
  }

  if (name.endsWith("ek")) {
    return capitalize(`${name.slice(0, -2)}ku`);
  }

  if (name.endsWith("sz")) {
    return capitalize(`${name.slice(0, -2)}szu`);
  }

  if (name.endsWith("eł")) {
    return capitalize(`${name.slice(0, -2)}le`);
  }

  if (name.endsWith("ał")) {
    return capitalize(`${name.slice(0, -2)}ale`);
  }

  if (name.endsWith("ł")) {
    return capitalize(`${name.slice(0, -1)}le`);
  }

  if (name.endsWith("r")) {
    return capitalize(`${name}ze`);
  }

  if (name.endsWith("m") || name.endsWith("n") || name.endsWith("f")) {
    return capitalize(`${name}ie`);
  }

  if (name.endsWith("d")) {
    return capitalize(`${name}zie`);
  }

  if (name.endsWith("ia")) {
    if (name.endsWith("nia") || name.endsWith("sia")) {
      return capitalize(`${name.slice(0, -1)}u`);
    }

    return capitalize(`${name.slice(0, -2)}io`);
  }

  if (name.endsWith("a")) {
    return capitalize(`${name.slice(0, -1)}o`);
  }

  return originalName;
}
