import { createClient } from "@/lib/supabase/server";
import { LocalizedPageHeading } from "@/components/LocalizedPageHeading";
import { LocalizedText } from "@/components/LocalizedText";
import Link from "next/link";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";

type ChurchRole = "church_admin" | "church_leader";
type Occasion = "birthday" | "baptism" | "wedding";

type UpcomingAnniversary = {
  member_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  occasion: Occasion;
  occasion_date: string;
  allow_wishes: boolean;
};

type ChurchAnniversaryData = {
  church: { id: string; name: string; city: string | null };
  anniversaries: UpcomingAnniversary[];
  anniversariesUnavailable?: boolean;
};

const occasionDetails: Record<
  Occasion,
  { labelKey: string; subject: string; message: string }
> = {
  birthday: {
    labelKey: "dashboard.birthday",
    subject: "Życzenia urodzinowe",
    message:
      "z okazji urodzin życzymy Ci wiele radości, pokoju i Bożego błogosławieństwa.",
  },
  baptism: {
    labelKey: "dashboard.baptism",
    subject: "Życzenia z okazji rocznicy chrztu",
    message:
      "z okazji rocznicy chrztu wiary życzymy Ci, aby Twoja droga z Bogiem przynosiła pokój i nadzieję.",
  },
  wedding: {
    labelKey: "dashboard.wedding",
    subject: "Życzenia z okazji rocznicy ślubu",
    message:
      "z okazji rocznicy ślubu życzymy Wam miłości, jedności i Bożego błogosławieństwa na każdy dzień.",
  },
};

export default function DashboardPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <LocalizedPageHeading page="dashboard" />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <Suspense fallback={<DashboardLoading />}>
          <DashboardData />
        </Suspense>
      </section>
    </main>
  );
}

async function DashboardData() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (authError) {
    return <DashboardError message={authError.message} />;
  }

  const { data: memberships, error: membershipsError } = await supabase
    .from("church_memberships")
    .select("church_id, church_role, leader_role")
    .eq("user_id", user.id)
    .eq("status", "confirmed")
    .in("church_role", ["church_admin", "church_leader"]);

  if (membershipsError) {
    return <DashboardError message={membershipsError.message} />;
  }

  const managedMemberships = (memberships ?? []) as {
    church_id: string;
    church_role: ChurchRole;
    leader_role: string | null;
  }[];
  const churchIds = [
    ...new Set(managedMemberships.map((membership) => membership.church_id)),
  ];

  if (churchIds.length === 0) {
    redirect("/profile");
  }

  const { data: churches, error: churchesError } = await supabase
    .from("churches")
    .select("id, name, city")
    .in("id", churchIds)
    .order("name");

  if (churchesError) {
    return <DashboardError message={churchesError.message} />;
  }

  const now = new Date();
  const monthEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
  ).toISOString();
  const socialMediaChurchIds = [
    ...new Set(
      managedMemberships
        .filter(
          (membership) =>
            membership.church_role === "church_admin" ||
            (membership.church_role === "church_leader" &&
              membership.leader_role === "media"),
        )
        .map((membership) => membership.church_id),
    ),
  ];

  const [
    eventResult,
    draftPostResult,
    confirmedMembersByChurch,
  ] = await Promise.all([
    (async () => {
      try {
        const [
          { count, error: countError },
          { data, error: eventsError },
        ] = await Promise.all([
          supabase
            .from("events")
            .select("id", { count: "exact", head: true })
            .in("church_id", churchIds)
            .gte("event_date", now.toISOString())
            .lt("event_date", monthEnd),
          supabase
            .from("events")
            .select("id")
            .in("church_id", churchIds)
            .gte("event_date", now.toISOString())
            .limit(1),
        ]);

        if (countError || eventsError) {
          console.error(
            "Nie udało się pobrać wydarzeń pulpitu:",
            countError?.message ?? eventsError?.message,
          );
          return { events: [], count: 0 };
        }

        return { events: data ?? [], count: count ?? 0 };
      } catch (error) {
        console.error("Nie udało się pobrać wydarzeń pulpitu:", error);
        return { events: [], count: 0 };
      }
    })(),
    (async () => {
      if (socialMediaChurchIds.length === 0) {
        return { posts: [], count: 0 };
      }

      try {
        const { data, count, error } = await supabase
          .from("social_media_posts")
          .select("id", { count: "exact" })
          .in("church_id", socialMediaChurchIds)
          .eq("status", "draft")
          .limit(1);

        if (error) {
          console.error("Nie udało się pobrać szkiców postów:", error.message);
          return { posts: [], count: 0 };
        }

        return { posts: data ?? [], count: count ?? 0 };
      } catch (error) {
        console.error("Nie udało się pobrać szkiców postów:", error);
        return { posts: [], count: 0 };
      }
    })(),
    Promise.all(
      churchIds.map(async (churchId) => {
        try {
          const { data, error } = await supabase.rpc(
            "get_church_team_roster",
            { target_church_id: churchId },
          );

          if (!error) {
            return { count: data?.length ?? 0 };
          }

          console.error(
            `Nie udało się pobrać zespołu dla kościoła ${churchId}:`,
            error.message,
          );
        } catch (error) {
          console.error(
            `Nie udało się pobrać zespołu dla kościoła ${churchId}:`,
            error,
          );
        }

        try {
          const { data, error } = await supabase
            .from("church_memberships")
            .select("*, profiles(first_name, last_name)")
            .eq("church_id", churchId)
            .eq("status", "confirmed");

          if (error) {
            console.error(
              `Nie udało się pobrać zapasowych danych zespołu dla kościoła ${churchId}:`,
              error.message,
            );
            return { count: 0 };
          }

          return { count: data?.length ?? 0 };
        } catch (error) {
          console.error(
            `Nie udało się pobrać zapasowych danych zespołu dla kościoła ${churchId}:`,
            error,
          );
          return { count: 0 };
        }
      }),
    ),
  ]);

  const { events } = eventResult;
  const { posts } = draftPostResult;
  const confirmedMemberCount = confirmedMembersByChurch.reduce(
    (total, result) => total + result.count,
    0,
  );

  const churchResults: ChurchAnniversaryData[] = await Promise.all(
    (churches ?? []).map(async (church) => {
      try {
        const { data, error } = await supabase.rpc(
          "get_upcoming_church_anniversaries",
          { target_church_id: church.id },
        );

        if (error) {
          console.error(
            `Nie udało się pobrać rocznic dla kościoła ${church.id}:`,
            error.message,
          );
          return {
            church,
            anniversaries: [],
            anniversariesUnavailable: true,
          };
        }

        return {
          church,
          anniversaries: (data ?? []) as UpcomingAnniversary[],
        };
      } catch (error) {
        console.error(
          `Nie udało się pobrać rocznic dla kościoła ${church.id}:`,
          error,
        );
        return { church, anniversaries: [], anniversariesUnavailable: true };
      }
    }),
  );

  return (
    <div className="space-y-8">
      <section aria-label="Statystyki kościoła">
        <h2 className="font-serif text-2xl text-sage-deep sm:text-3xl">
          <LocalizedText translationKey="dashboard.overview" />
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label={<LocalizedText translationKey="dashboard.confirmedMembers" />}
            value={confirmedMemberCount ?? 0}
          />
          <StatCard
            label={<LocalizedText translationKey="dashboard.upcomingEvents" />}
            value={eventResult.count}
          />
          <StatCard
            label={<LocalizedText translationKey="dashboard.draftPosts" />}
            value={
              socialMediaChurchIds.length > 0
                ? draftPostResult.count
                : "—"
            }
            detail={
              socialMediaChurchIds.length === 0
                ? <LocalizedText translationKey="dashboard.mediaLeaderOnly" />
                : undefined
            }
          />
        </div>
      </section>

      <section aria-label="Szybkie akcje dla pastora">
        <h2 className="font-serif text-2xl text-sage-deep sm:text-3xl">
          <LocalizedText translationKey="dashboard.quickActions" />
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <QuickAction href="/calendar"><LocalizedText translationKey="dashboard.addEvent" /></QuickAction>
          <QuickAction href="/social-media"><LocalizedText translationKey="dashboard.generatePosts" /></QuickAction>
          <QuickAction href="/dashboard/team"><LocalizedText translationKey="dashboard.manageTeam" /></QuickAction>
        </div>
      </section>

      {events.length === 0 ? (
        <EmptyState
          icon="📅"
          message={<LocalizedText translationKey="dashboard.noEvents" />}
          action={<LocalizedText translationKey="dashboard.addFirstEvent" />}
          href="/calendar"
        />
      ) : null}
      {socialMediaChurchIds.length > 0 && posts.length === 0 ? (
        <EmptyState
          icon="🤖"
          message={<LocalizedText translationKey="dashboard.noDrafts" />}
          action={<LocalizedText translationKey="dashboard.generatePosts" />}
          href="/social-media"
        />
      ) : null}

      <h2 className="font-serif text-2xl text-sage-deep sm:text-3xl">
        <LocalizedText translationKey="dashboard.anniversaries" />
      </h2>
      {churchResults.map((result) => (
          <section
            key={result.church.id}
            className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-7"
          >
            <div className="border-b border-sage/15 pb-4">
              <p className="text-sm font-medium tracking-wide text-sage uppercase">
                {result.church.city || <LocalizedText translationKey="dashboard.community" />}
              </p>
              <h3 className="mt-1 font-serif text-2xl text-sage-deep">
                {result.church.name}
              </h3>
            </div>

            {result.anniversaries.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-sage-deep/70">
                {result.anniversariesUnavailable
                  ? <LocalizedText translationKey="dashboard.anniversaryUnavailable" />
                  : <LocalizedText translationKey="dashboard.noAnniversaries" />}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {result.anniversaries.map((anniversary, index) => (
                  <AnniversaryCard
                    key={`${anniversary.member_id}-${anniversary.occasion}-${anniversary.occasion_date}-${index}`}
                    anniversary={anniversary}
                  />
                ))}
              </ul>
            )}
          </section>
        ))}
      <p className="text-xs leading-5 text-sage-deep/60">
        <LocalizedText translationKey="dashboard.privacyNote" />
      </p>
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: React.ReactNode;
  value: number | string;
  detail?: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm">
      <p className="text-sm leading-6 text-sage-deep/70">{label}</p>
      <p className="mt-2 font-serif text-3xl text-sage-deep">{value}</p>
      {detail ? (
        <p className="mt-2 text-xs leading-5 text-sage-deep/60">{detail}</p>
      ) : null}
    </div>
  );
}

function QuickAction({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center justify-center rounded-full border border-sage/20 bg-white px-5 py-2.5 text-sm font-medium text-sage-deep transition-colors hover:border-sage hover:bg-sage/10"
    >
      {children}
    </Link>
  );
}

function EmptyState({
  icon,
  message,
  action,
  href,
}: {
  icon: string;
  message: React.ReactNode;
  action: React.ReactNode;
  href: string;
}) {
  return (
    <section className="rounded-3xl border border-sage/15 bg-card p-5 shadow-sm sm:p-7">
      <span aria-hidden="true" className="text-3xl">
        {icon}
      </span>
      <p className="mt-3 max-w-3xl leading-7 text-sage-deep/80">{message}</p>
      <Link
        href={href}
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-sage-deep px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-sage"
      >
        {action}
      </Link>
    </section>
  );
}

function AnniversaryCard({
  anniversary,
}: {
  anniversary: UpcomingAnniversary;
}) {
  const details = occasionDetails[anniversary.occasion];
  const memberName = [anniversary.first_name, anniversary.last_name]
    .filter(Boolean)
    .join(" ");
  const date = new Date(`${anniversary.occasion_date}T12:00:00Z`);
  const formattedDate = new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    dateStyle: "full",
  }).format(date);
  const firstName = anniversary.first_name?.trim() || "Przyjacielu";
  const greeting =
    anniversary.occasion === "wedding"
      ? `Drodzy ${memberName || "Przyjaciele"}`
      : `Cześć ${firstName}`;
  const body = `${greeting},\n\n${details.message}\n\nSerdecznie,\nTwoja wspólnota`;
  const mailto = anniversary.email
    ? `mailto:${encodeURIComponent(anniversary.email).replace("%40", "@")}?subject=${encodeURIComponent(details.subject)}&body=${encodeURIComponent(body)}`
    : null;

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-sage/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage-deep">
            <LocalizedText translationKey={details.labelKey} />
          </span>
          <time
            dateTime={anniversary.occasion_date}
            className="text-sm text-sage-deep/70"
          >
            {formattedDate}
          </time>
        </div>
        <p className="mt-2 font-medium text-sage-deep">
          {memberName || "Członek wspólnoty"}
        </p>
      </div>
      {anniversary.allow_wishes && mailto ? (
        <a
          href={mailto}
          className="inline-flex self-start rounded-full bg-sage-deep px-4 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-sage sm:self-auto"
        >
          <LocalizedText translationKey="dashboard.sendWishes" />
        </a>
      ) : (
        <p className="self-start text-xs text-sage-deep/60 sm:self-auto">
          {anniversary.allow_wishes
            ? <LocalizedText translationKey="dashboard.noEmail" />
            : <LocalizedText translationKey="dashboard.noConsent" />}
        </p>
      )}
    </li>
  );
}

function DashboardError({ message }: { message: string }) {
  return (
    <p
      className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
      role="alert"
    >
      Nie udało się wczytać pulpitu kościoła: {message}
    </p>
  );
}

function DashboardLoading() {
  return (
    <div className="space-y-5" aria-label="Ładowanie pulpitu">
      <div className="h-14 animate-pulse rounded-2xl bg-sage/10" />
      <div className="h-64 animate-pulse rounded-3xl bg-card" />
    </div>
  );
}
