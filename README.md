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

## Workflow Supabase CLI

CLI jest zainstalowane lokalnie jako zależność deweloperska. Jednorazowo
zaloguj się w swoim terminalu (token wpisuj wyłącznie w lokalnym promptcie,
nigdy w czacie), a następnie połącz projekt:

```powershell
npx supabase login
npm run db:link
```

Nowe zmiany schematu twórz jako migracje, przeglądaj plan przed wdrożeniem,
a po wdrożeniu odświeżaj typy:

```powershell
npm run db:migration:new -- add_feature_name
npm run db:migration:list
npm run db:push:dry-run
npm run db:deploy
```

`db:deploy` uruchamia interaktywne `db push`, a po jego powodzeniu generuje
`lib/database.types.ts` z połączonej bazy. Wygenerowany plik należy dodać do
commita. Workflow GitHub Actions `Supabase migrations` działa wyłącznie po
ręcznym uruchomieniu: domyślnie listuje i pokazuje plan, a migracje wdraża
dopiero po zaznaczeniu `Apply the reviewed pending migrations`. Generuje też
typy jako artefakt do pobrania. W ustawieniach repozytorium dodaj sekrety
`SUPABASE_ACCESS_TOKEN` i `SUPABASE_DB_PASSWORD`; nie umieszczaj ich w plikach
repozytorium ani w czacie.

**Punkt odniesienia produkcji (2026-12-17):** 29 istniejących migracji SQL
zostało oznaczonych w historii CLI jako zastosowane, po potwierdzeniu ich
ręcznego wykonania w Supabase. Operacja `migration repair` zmieniła wyłącznie
historię — nie uruchomiła ponownie SQL. `db:push:dry-run` potwierdził, że
produkcja jest aktualna. Dla innego lub nowego projektu nie powtarzaj tego
oznaczenia w ciemno: najpierw porównaj `db:migration:list` z rzeczywistym
stanem bazy.

## Moderacja intencji publicznych

Intencje bez przypisanego kościoła oczekują na decyzję administratora
platformy. Odrzucenie wymaga wyboru powodu i może zawierać uwagę do 500 znaków.
Zalogowany autor zobaczy decyzję w „Moich intencjach” i może dodać nową
intencję. Autor bez konta nie ma dostępu do decyzji. Powód i uwaga nie są
publiczne; przy usunięciu intencji usuwana jest również jej decyzja.

## Zaufane kontakty

Uczestnicy aktywnej rozmowy mogą ustanowić wzajemne zaufanie przez zaproszenie
i akceptację. Relacja dotyczy pary użytkowników we wszystkich ich rozmowach;
można ją cofnąć, a blokada ją usuwa. W interfejsie zaufanych kontaktów przycisk
zgłaszania jest ukryty, ale serwer nadal przyjmuje zgłoszenia, a wcześniejsze
oczekujące zgłoszenia pozostają dostępne do moderacji. Po cofnięciu zaufania
można zgłaszać także wcześniejsze wiadomości. Relacja nie zmienia zasad nowych
rozmów ani nie zapewnia szyfrowania end-to-end. Emotikony tekstowe są zamieniane
na emoji tylko przy wyświetlaniu; zapisana treść pozostaje niezmieniona.

## Automatyczna aktualizacja otwartych stron

Komunikator korzysta z Supabase Realtime oraz odświeżania zapasowego. Intencje,
członkostwa, zgłoszenia, panel zespołu, pomoc, grupy, dane generatora, kalendarz i galerie
odświeżają się okresowo podczas wyświetlania strony. Zazwyczaj trwa to 10–30
sekund i po powrocie do karty
przeglądarki. Dane są pobierane z tymi samymi uprawnieniami co wcześniej.
Panel zgłoszeń pobiera treść ponownie tylko po zmianie kolejki, zachowując
rejestr dostępu. Nie są to systemowe powiadomienia push i nie działają przy
zamkniętej stronie. Niedokończona kolorowanka nie jest automatycznie zastępowana
nową wersją szablonu. Główny pulpit kościoła nadal wymaga ręcznego odświeżenia.

## Imię i nazwisko w profilu

Po zapisaniu obu pól użytkownik nie może samodzielnie ich zmienić; blokadę
egzekwuje także baza danych. Niekompletne profile można uzupełnić. Korektę może
wykonać administrator przez uprzywilejowany dostęp do bazy po weryfikacji
zgłoszenia. Przed publicznym uruchomieniem należy udostępnić działający kanał
kontaktu z administracją.

## Archiwum muzyki

Strona główna osadza oficjalny odtwarzacz YouTube dla publicznej playlisty
przesłanych filmów kanału Archiwum Polskiej Muzyki Chrześcijańskiej. Player
ładuje się dopiero po kliknięciu przez użytkownika; nie wymaga klucza YouTube
Data API ani ręcznego synchronizowania listy utworów. Przy zmianie kanału
zaktualizuj identyfikator playlisty i link do archiwum w
`components/ChristianMusicArchivePlayer.tsx`. Polityka prywatności opisuje
połączenie z YouTube po uruchomieniu playera.

## Strefa Dzieci

Podstawowy schemat Strefy Dzieci jest zarządzany przez migrację
`supabase/migrations/20261217091944_add_kids_zone_schema.sql`, a publiczną galerię
rozszerza `supabase/migrations/20261217110000_public_kids_artwork_gallery.sql`.
Wdrażaj je i odświeżaj typy zgodnie z workflow Supabase CLI opisanym wyżej. Profile dzieci
są podprofilami konta rodzica, a nie osobnymi kontami logowania. RLS ogranicza
dostęp do profili i prywatnych prac do właściciela konta, a aktywne szablony są
publiczne, aby dzieci mogły kolorować bez logowania. Publiczna galeria jest
dostępna pod `/kids-gallery`; prace trafiają do niej wyłącznie po zalogowaniu i
wyraźnej zgodzie rodzica lub opiekuna. Publiczny odczyt ujawnia tylko obraz,
tytuł oraz opcjonalne imię i wiek zatwierdzone do publikacji. Przykładowe prace
testowe są widoczne wyłącznie w trybie deweloperskim. Goście mogą pobierać
kolorowanki z edytora jako PNG. Publiczna strona jest dostępna pod adresem
`/kid-zone`; zarządzanie profilami, zapis prac na koncie i widoczny przycisk
pobrania PDF wymagają logowania. Zapis pracy w galerii wymaga wybranego profilu
dziecka. Ponieważ pliki SVG muszą być
dostarczone do przeglądarki do kolorowania, adresy plików w `public/` są
publiczne — ukrycie przycisku pobierania nie blokuje dostępu do pliku przez
bezpośredni adres. Umieszczaj pliki SVG/PNG/PDF w `public/kids/coloring/`;
formaty szablonów to SVG i PNG, a ścieżkę PDF zapisuj w
`coloring_pages.print_file_path`.
Wpisy mają `release_date` ustawione na poniedziałek; polityka RLS udostępnia
je automatycznie od tej daty według strefy `Europe/Warsaw`. Przygotowana
zawartość obejmuje tygodnie od 14 i 21 grudnia 2026 r. Każda z dwóch historii
w danym tygodniu ma poziom łatwy i trudny oraz własną paletę `suggested_colors`.
Edytor pokazuje stałe 12 kolorów podstawowych oraz 12 kolorów specjalnych
dopasowanych do historii; narzędzie gumki przywraca oryginalny rysunek pod
pociągnięciem, nie usuwając wydrukowanych konturów.
Kolejne tygodnie wymagają wcześniejszego dodania nowych ilustracji i wpisów do
kolejki — aplikacja nie generuje samodzielnie nowych obrazów przez zewnętrzne
API. Każda nowa kolorowanka biblijna powinna mieć zamknięte kontury
kolorowalnych pól, połączone końce łuków oraz wyraźną linię oddzielającą
niebo od wody. Linia stopki powinna łączyć się z ramką. Stopka zawiera
„Wygenerowane przez AI” po lewej i „ecclesia.app” po prawej; wersje PNG i PDF
muszą mieć ten sam układ. Przed publikacją sprawdź wypełnianie kliknięciem
reprezentatywnych pól.

## Konfiguracja Supabase

Poniższe kroki SQL Editor opisują wcześniejszą, ręczną konfigurację. Jeśli
migracja była już wykonana na tym projekcie, nie uruchamiaj jej ponownie;
najpierw porównaj ją ze zdalną historią CLI opisaną wyżej.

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
27. Uruchom migrację
    `supabase/migrations/20261217000000_profile_terms_acceptance.sql`, aby
    dodać do profilu pola daty akceptacji regulaminu i jego wersji.
28. Zrestartuj serwer deweloperski po zmianie `.env.local`.

Klient przeglądarkowy i serwerowy korzystają z tych samych publicznych danych
konfiguracyjnych. Sesja jest utrzymywana w cookies i odświeżana przez `proxy.ts`.
Nigdy nie umieszczaj klucza `service_role` ani sekretnego klucza Supabase w
zmiennych `NEXT_PUBLIC_*` lub w kodzie przeglądarkowym.

## Weryfikacja

```powershell
npm run lint
npm run build
```
