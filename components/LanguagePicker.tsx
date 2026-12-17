"use client";

import { useEffect, useRef, useState } from "react";
import { LanguageFlag } from "@/components/LanguageFlag";
import { getLanguage, languages, type LanguageCode } from "@/lib/languages";

type LanguagePickerProps = {
  id: string;
  label: string;
  value: LanguageCode;
  onChange: (language: LanguageCode) => void;
};

export function LanguagePicker({
  id,
  label,
  value,
  onChange,
}: LanguagePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selectedLanguage = getLanguage(value);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleOutsidePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () =>
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [open]);

  function selectLanguage(language: LanguageCode) {
    onChange(language);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={`${label}: ${selectedLanguage.label}`}
        aria-expanded={open}
        aria-controls={`${id}-options`}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-3 rounded-2xl border border-sage/25 bg-white px-4 py-3 text-left text-sage-deep outline-none ring-sage/40 focus:ring-2"
      >
        <LanguageFlag code={selectedLanguage.code} />
        <span className="flex-1">
          <span className="font-semibold">
            {selectedLanguage.displayCode ?? selectedLanguage.code}
          </span>
          <span className="mx-2 text-sage-deep/50">—</span>
          {selectedLanguage.label}
        </span>
        <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>

      {open ? (
        <div
          id={`${id}-options`}
          role="group"
          aria-label={label}
          className="absolute left-0 right-0 top-full z-30 mt-2 grid max-h-72 grid-cols-2 gap-1 overflow-y-auto rounded-2xl border border-sage/20 bg-cream p-2 shadow-lg"
        >
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              aria-pressed={value === language.code}
              onClick={() => selectLanguage(language.code)}
              className={`flex min-w-0 items-center gap-2 rounded-xl px-2 py-2 text-left text-sm transition-colors ${
                value === language.code
                  ? "bg-blue-50 font-semibold text-sage-deep"
                  : "text-sage-deep/80 hover:bg-white"
              }`}
            >
              <LanguageFlag code={language.code} />
              <span className="font-semibold">
                {language.displayCode ?? language.code}
              </span>
              <span className="truncate">{language.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
