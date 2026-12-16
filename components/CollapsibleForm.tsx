import type { ReactNode } from "react";

type CollapsibleFormProps = {
  id: string;
  label: string;
  closeLabel?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
};

export function CollapsibleForm({
  id,
  label,
  closeLabel = "Zamknij formularz",
  isOpen,
  onToggle,
  children,
}: CollapsibleFormProps) {
  return (
    <section>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={onToggle}
        className="inline-flex items-center gap-3 rounded-full border border-sage/25 bg-white px-5 py-3 text-sm font-medium text-sage-deep shadow-sm transition-colors hover:bg-sage/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
      >
        <span className="flex items-center gap-2">
          {isOpen ? (
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M10 3v14M3 10h14" />
            </svg>
          )}
          <span>{isOpen ? closeLabel : label}</span>
        </span>
        <svg
          aria-hidden="true"
          className={`h-4 w-4 transition-transform duration-300 ${
            isOpen ? "rotate-180" : ""
          }`}
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>

      <div
        id={id}
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">{children}</div>
        </div>
      </div>
    </section>
  );
}
