import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

type LoginPromptProps = {
  title: string;
  description?: string;
  icon?: string;
};

export function LoginPrompt({
  title,
  description,
  icon = "🔒",
}: LoginPromptProps) {
  const { t } = useLanguage();
  return (
    <aside className="flex flex-col gap-5 rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-7">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sage/10 text-2xl"
        >
          {icon}
        </span>
        <div>
          <h2 className="font-serif text-xl text-sage-deep sm:text-2xl">
            {title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-sage-deep/70">
            {description ?? t("common.loginPrompt")}
          </p>
        </div>
      </div>
      <Link
        href="/login"
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-sage-deep px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-sage"
      >
        {t("common.login")}
      </Link>
    </aside>
  );
}
