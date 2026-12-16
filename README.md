# ecclesia.app

Portal społecznościowy i administracyjny dla kościołów oraz wspólnot
chrześcijańskich w Polsce. Aplikacja używa Next.js App Router, TypeScript,
Tailwind CSS i Supabase Auth.

## Uruchomienie lokalne

Wymagany jest Node.js zgodny z używaną wersją Next.js.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Otwórz [http://localhost:3000](http://localhost:3000).

## Konfiguracja Supabase

1. Utwórz projekt w Supabase.
2. Skopiuj `.env.example` do `.env.local`.
3. W panelu projektu skopiuj Project URL oraz publiczny klucz API (publishable
   key lub anon key) do zmiennych:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-api-key
   ```

4. W Supabase włącz logowanie e-mailem i hasłem. Dla lokalnego środowiska ustaw
   adres witryny na `http://localhost:3000` i dodaj
   `http://localhost:3000/auth/callback` do listy dozwolonych Redirect URLs.
   Dodaj analogiczny adres callback dla środowiska produkcyjnego.
5. Uruchom migrację `supabase/migrations/20261215171600_profiles_owner_access.sql`
   w Supabase SQL Editor, aby przyznać dostęp do własnego profilu zalogowanemu
   użytkownikowi. Migracja zakłada, że `profiles.id` odpowiada `auth.users.id`.
6. Uruchom migrację
   `supabase/migrations/20261215174600_churches_read_only_for_authenticated.sql`
   w Supabase SQL Editor, aby zachować odczyt listy kościołów i usunąć możliwość
   ich bezpośredniego dodawania przez użytkowników.
7. Uruchom migrację
   `supabase/migrations/20261215180800_prayer_wall_policies_and_counter.sql`
   w Supabase SQL Editor, aby włączyć publiczny odczyt intencji, publikowanie
   przez zalogowanych użytkowników oraz atomowy licznik modlitw.
8. Uruchom migrację
   `supabase/migrations/20261215181600_rename_prayer_count_rpc_argument.sql`,
   aby dopasować nazwę argumentu funkcji licznika do wywołania aplikacji.
9. Uruchom migrację
   `supabase/migrations/20261215193800_small_groups.sql` w Supabase SQL Editor,
   aby utworzyć tabelę grup, włączyć publiczny odczyt i zezwolić zalogowanym
   użytkownikom na dodawanie grup. Publiczny odczyt obejmuje również dane
   kontaktowe wpisane w ogłoszeniu.
10. Uruchom migrację
    `supabase/migrations/20261215231900_church_memberships_roles_and_approval.sql`
    w Supabase SQL Editor. Migracja przenosi dotychczasowe kościoły domowe do
    członkostw oczekujących na potwierdzenie, ogranicza dostęp przez RLS i
    dodaje funkcje wyboru kościoła głównego oraz zatwierdzania zgłoszeń.
    Uprawnienia pierwszego pastora nadaje zaufany administrator w Supabase,
    ustawiając rolę i status członkostwa na potwierdzony, na przykład:

    ```sql
    update public.church_memberships
    set church_role = 'church_admin', status = 'confirmed'
    where user_id = 'USER_UUID'::uuid
      and church_id = 'CHURCH_UUID'::uuid;
    ```
11. Po migracji członkostw uruchom
    `supabase/migrations/20261215233000_church_team_dashboard.sql`. Dodaje ona
    bezpieczne funkcje zespołu, rezerwowanie stanowisk i obsługę zaproszeń.
    Liderzy i pastorzy muszą mieć `status = 'confirmed'`; dalsze role liderów
    nadaje pastor przez panel zespołu.
12. Skonfiguruj po stronie serwera `SUPABASE_SERVICE_ROLE_KEY` albo
    `SUPABASE_SECRET_KEY`, aby włączać zaproszenia e-mailowe. Nie dodawaj tych
    kluczy do zmiennych `NEXT_PUBLIC_*`.
13. Uruchom migrację
    `supabase/migrations/20261215235000_profile_dates_and_church_anniversaries.sql`
    po migracji zespołu. Dodaje pola dat i zgód w profilu oraz chronioną
    funkcję pobierającą rocznice dla pastorów i liderów.
14. Uruchom migrację
    `supabase/migrations/20261216000000_social_media_generator.sql` po
    migracji zespołu. Tworzy historię postów oraz zabezpiecza dostęp do szkiców
    i ich zatwierdzania dla pastorów i liderów mediów.
15. Uruchom migrację
    `supabase/migrations/20261216010000_social_media_generated_fields.sql`,
    aby dodać pola hashtagów i tekstu grafiki do zapisanych szkiców.
16. Uruchom migrację
    `supabase/migrations/20261216020000_church_events_and_visibility.sql`,
    aby dodać datę zakończenia i widoczność wydarzeń oraz ograniczyć ich
    publikowanie do potwierdzonych liderów/pastorów i administratorów.
17. Uruchom migrację
    `supabase/migrations/20261216030000_events_city.sql`, aby dodać miasto
    wydarzenia i zapisywać je razem z wydarzeniem.
18. Uruchom migrację
    `supabase/migrations/20261216040000_social_media_content_aliases.sql`,
    aby dodać kompatybilne pola treści Facebooka i Instagrama do szkiców.
19. Uruchom migrację
    `supabase/migrations/20261216050000_social_media_event_id.sql`, aby dodać
    kompatybilne pole ID wydarzenia do szkiców postów.
20. Uruchom migrację
    `supabase/migrations/20261216060000_social_media_draft_deletion.sql`,
    aby zezwolić uprawnionym osobom na usuwanie szkiców.
21. Uruchom migrację
    `supabase/migrations/20261216070000_prayer_supports_and_visibility.sql`,
    aby ograniczyć widoczność intencji do publicznych i z potwierdzonych
    kościołów oraz zapisywać indywidualne wsparcia modlitewne.
22. Uruchom migrację
    `supabase/migrations/20261216080000_prayer_support_id_alias.sql`, aby
    zapewnić kompatybilne pola `prayer_id` i `prayer_request_id` dla wsparć.
23. Uruchom migrację
    `supabase/migrations/20261216090000_prayer_support_toggle.sql`, aby
    umożliwić cofanie wsparcia i aktualizować licznik przez triggery bazy.
24. Uruchom migrację
    `supabase/migrations/20261216100000_prayer_expiration_and_status.sql`, aby
    dodać właściciela, status i datę wygaśnięcia intencji oraz zabezpieczyć ich
    aktualizowanie przez właściciela. Migracja ogranicza też bezpośredni odczyt
    identyfikatorów właścicieli i udostępnia bezpieczne funkcje listujące własne
    intencje.
25. Uruchom migrację
    `supabase/migrations/20261216170000_pending_leader_approval.sql`, aby
    administrator mógł zatwierdzać zgłoszenia jako liderów lub je odrzucać.
    Wymaga ona wcześniejszej migracji zespołu oraz zachowuje limit stanowisk.
26. Uruchom migrację
    `supabase/migrations/20261216180000_safe_membership_defaults.sql`, aby
    wymusić bezpieczne wartości przy samodzielnym dołączaniu do kościoła.
27. Zrestartuj serwer deweloperski po zmianie `.env.local`.

Klient przeglądarkowy i serwerowy korzystają z tych samych publicznych danych
konfiguracyjnych. Sesja jest utrzymywana w cookies i odświeżana przez `proxy.ts`.
Nigdy nie umieszczaj klucza `service_role` ani sekretnego klucza Supabase w
zmiennych `NEXT_PUBLIC_*` lub w kodzie przeglądarkowym.

## Weryfikacja

```powershell
npm run lint
npm run build
```
