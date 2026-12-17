import { LegalDocumentLanguage } from "@/components/LegalDocumentLanguage";

export default function TermsPage() {
  return (
    <main className="flex-1 px-4 py-10 sm:px-6">
      <LegalDocumentLanguage>
        <article className="mx-auto max-w-4xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-10">
        <h1 className="font-serif text-3xl text-sage-deep sm:text-4xl">
          Regulamin i Kodeks Społeczności Portalu Ecclesia.app (Zgodny z RODO)
        </h1>
        <p className="mt-5 leading-7 text-sage-deep/80">
          Niniejszy dokument określa zasady korzystania z portalu
          społecznościowo-administracyjnego <strong>Ecclesia.app</strong>, prawa
          i obowiązki użytkowników oraz podmiotów prowadzących kościoły i
          wspólnoty wyznaniowe, standardy kultury wypowiedzi w duchu Ewangelii,
          a także kompleksową politykę ochrony danych osobowych opracowaną na
          podstawie <strong>Rozporządzenia Parlamentu Europejskiego i Rady (UE)
          2016/679</strong> (Ogólne Rozporządzenie o Ochronie Danych – RODO /
          GDPR), uwzględniając sprostowania do rozporządzenia oraz przepisy
          proceduralne Rozporządzenia (UE) 2025/2518.
        </p>

        <div className="mt-10 space-y-10 leading-7 text-sage-deep/80">
          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              1. Ramy Prawne i Podstawowe Pojęcia
            </h2>
            <p className="mt-3">
              W celu zapewnienia pełnej przejrzystości stosunków prawnych i
              technologicznych na platformie Ecclesia.app wprowadza się
              następujące definicje oraz ustalenia prawno-organizacyjne:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Platforma / Serwis</strong>: System SaaS o nazwie{" "}
                <strong>Ecclesia.app</strong>, obejmujący infrastrukturę
                chmurową, aplikację webową oraz interfejsy mobilne przeznaczone
                do komunikacji i zarządzania wspólnotami kościelnymi.
              </li>
              <li>
                <strong>Dostawca Platformy (Podmiot Przetwarzający / Data
                Processor)</strong>: Podmiot dostarczający infrastrukturę
                techniczną i oprogramowanie SaaS Ecclesia.app, przetwarzający
                dane osobowe w imieniu Administratorów Danych na podstawie
                umowy powierzenia przetwarzania danych (Art. 28 RODO).
              </li>
              <li>
                <strong>Kościół / Wspólnota (Administrator Danych Osobowych /
                Data Controller)</strong>: Osoba prawna lub kościelna jednostka
                organizacyjna (parafia, zbór, fundacja religijna), która
                zakłada konto zboru w Serwisie i decyduje o celach i sposobach
                przetwarzania danych osobowych swoich członków i sympatyków
                (Art. 4 pkt 7 RODO).
              </li>
              <li>
                <strong>Użytkownik</strong>: Osoba fizyczna korzystająca z
                Serwisu w charakterze gościa niezalogowanego, zweryfikowanego
                członka wspólnoty, sympatyka, lidera, pastora lub
                administratora.
              </li>
              <li>
                <strong>Dane Wrażliwe (Szczególne Kategorie Danych)</strong>:
                Dane osobowe ujawniające przekonania religijne lub
                światopoglądowe oraz przynależność do kościoła lub związku
                wyznaniowego w rozumieniu Art. 9 ust. 1 RODO.
              </li>
              <li>
                <strong>Strażnik AI (AI Guard)</strong>: Zautomatyzowany moduł
                analizy językowej i semantycznej, stanowiący system wspomagania
                moderacji treści, działający w oparciu o zasadę nadzoru
                ludzkiego (<em>Human-in-the-Loop</em>).
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              2. Podział Ról Prawnych i Struktura Uprawnień (RBAC)
            </h2>
            <p className="mt-3">
              Zgodnie z motywem 79 oraz Art. 24 i 28 RODO platforma realizuje
              ścisłą separację uprawnień i odpowiedzialności prawnej poprzez
              Role-Based Access Control (RBAC).
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sage/25 text-sage-deep">
                    <th className="p-3">Rola w Systemie</th>
                    <th className="p-3">Zakres Dostępu do Treści</th>
                    <th className="p-3">Uprawnienia Przetwarzania Danych</th>
                    <th className="p-3">Odpowiedzialność Prawna</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Użytkownik Niezalogowany (Gość)</td>
                    <td className="p-3">
                      Publiczny kalendarz miejski, wyszukiwarka biblijna,
                      publiczna ściana modlitwy (tylko odczyt wsparcia),
                      kolorowanie w Strefie Dzieci bez logowania.
                    </td>
                    <td className="p-3">
                      Brak dostępu do danych osobowych członków. Nie wymaga
                      tworzenia profilu.
                    </td>
                    <td className="p-3">
                      Odpowiedzialność za własne zapytania w strefie otwartej.
                    </td>
                  </tr>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Użytkownik Zalogowany (Członek / Sympatyk)</td>
                    <td className="p-3">
                      Tworzenie własnych intencji, wysyłanie wsparcia
                      modlitewnego, dostęp do wydarzeń wewnętrznych własnego
                      kościoła, bezpieczny czat prywatny.
                    </td>
                    <td className="p-3">
                      Zarządzanie własnym profilem, wyrażanie i wycofywanie
                      zgód opt-in na widoczność w spisie zboru.
                    </td>
                    <td className="p-3">
                      Zachowanie kultury wypowiedzi zgodnie z Kodeksem
                      Społeczności.
                    </td>
                  </tr>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Lider Kościoła (Leader / Media Leader)</td>
                    <td className="p-3">
                      Panel moderacji intencji modlitewnych zboru, zarządzanie
                      kalendarzem kościelnym, obsługa modułu AI Social Media (do
                      4 stanowisk w kościele).
                    </td>
                    <td className="p-3">
                      Dostęp do danych członków ograniczony wyłącznie do
                      przydzielonego modułu (np. media, wydarzenia).
                    </td>
                    <td className="p-3">
                      Obowiązek zachowania poufności na mocy Art. 28 ust. 3
                      lit. b RODO.
                    </td>
                  </tr>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Pastor / Administrator Kościoła (Church Admin)</td>
                    <td className="p-3">
                      Pełen wgląd w księgę członków zboru, weryfikacja zgłoszeń
                      członkostwa, kwarantanna intencji, zarządzanie rolami
                      zespołu.
                    </td>
                    <td className="p-3">
                      Wykonywanie praw Administratora Danych Osobowych (Data
                      Controller) w stosunku do członków zboru.
                    </td>
                    <td className="p-3">
                      Prawna odpowiedzialność za legalność zbioru danych zboru
                      (Art. 5 ust. 2 RODO).
                    </td>
                  </tr>
                  <tr className="align-top">
                    <td className="p-3">Super-Admin Platformy</td>
                    <td className="p-3">
                      Nadzór nad infrastrukturą SaaS, globalną kolejką alertów
                      hejtu Strażnika AI, weryfikacją autentyczności nowych
                      kościołów.
                    </td>
                    <td className="p-3">
                      Przetwarzanie techniczne w charakterze Podmiotu
                      Przetwarzającego (Data Processor).
                    </td>
                    <td className="p-3">
                      Zapewnienie bezpieczeństwa technicznego systemów (Art. 32
                      RODO).
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              3. Przetwarzanie Szczególnych Kategorii Danych (Art. 9 RODO)
            </h2>
            <p className="mt-3">
              Informacja o przynależności do kościoła lub treści publikowane na
              Ścianie Modlitwy ujawniają przekonania religijne użytkownika,
              stanowiąc szczególne kategorie danych osobowych (Art. 9 ust. 1
              RODO). Przetwarzanie tych danych w Serwisie odbywa się ściśle na
              podstawie następujących przesłanek prawnych:
            </p>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>Wewnętrzna Działalność Kościoła (Art. 9 ust. 2 lit. d
                RODO)</strong>: Przetwarzanie danych członków, byłych członków
                oraz osób utrzymujących stałe kontakty ze wspólnotą odbywa się
                w ramach uprawnionej działalności kościoła lub związku
                wyznaniowego z zachowaniem odpowiednich zabezpieczeń. Dane te
                nie są ujawniane poza dany kościół bez wyraźnej zgody osoby,
                której dotyczą.
              </li>
              <li>
                <strong>Wyraźna Zgoda Użytkownika (Art. 9 ust. 2 lit. a RODO -
                Opt-In)</strong>: Dołączenie do spisie członków kościoła,
                udostępnienie swojego profilu innym członkom wspólnoty oraz
                publikacja imiennej intencji modlitewnej wymagają dobrowolnego,
                świadomego i jednoznacznego kliknięcia zgody opt-in.
              </li>
              <li>
                <strong>Dane Oczywiście Upublicznione (Art. 9 ust. 2 lit. e
                RODO)</strong>: Wpisy publikowane przez użytkowników na
                publicznej Ścianie Modlitwy jako jawne i przeznaczone dla ogółu
                odwiedzających są uznawane za dane w sposób oczywisty
                upublicznione przez samą osobę wnioskującą.
              </li>
              <li>
                <strong>Autonomia Prawa Kościelnego (Art. 91 RODO)</strong>: W
                przypadku kościołów i związków wyznaniowych posiadających
                własne wewnętrzne regulacje ochrony danych (np. kościelne organy
                nadzorcze), zasady te są stosowane w harmonii z RODO na mocy
                Art. 91 ust. 1 RODO.
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              4. Kodeks Społeczności i Standardy Wypowiedzi
            </h2>
            <p className="mt-3">
              Portal Ecclesia.app jest przestrzenią budowania relacji,
              wzajemnego szacunku oraz duchowego wsparcia. Wszyscy użytkownicy
              zobowiązani są do przestrzegania zasad Kodeksu Społeczności:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Duch Ewangelii i Życzliwość</strong>: Wypowiedzi,
                komentarze i wiadomości powinny cechować się szacunkiem,
                łagodnością i prawdą.
              </li>
              <li>
                <strong>Zakaz Mowy Nienawiści i Obelg</strong>: Niedozwolone
                jest stosowanie wulgaryzmów, słów obelżywych, nienawistnych
                wypowiedzi oraz ataków na godność innych osób (motywy 71 i 75
                RODO).
              </li>
              <li>
                <strong>Zakaz Pasywnej Agresji i Osądzania</strong>: Intencje
                modlitewne nie mogą służyć jako narzędzie publicznej krytyki,
                ukrytego osądzania lub ośmieszania osób trzecich (np. intencje o
                charakterze <em>&quot;Modlę się, aby mój sąsiad przestał być
                chciwy&quot;</em> są niedozwolone).
              </li>
              <li>
                <strong>Neutralność Polityczna</strong>: Zabrania się
                wykorzystywania portalu do prowadzenia agitacji politycznej,
                wywoływania sporów światopoglądowych oraz szerzenia ideologii
                niezgodnych z duchem chrześcijańskim.
              </li>
              <li>
                <strong>Ochrona Prywatności Osoby Trzeciej</strong>: Zabrania
                się zamieszczania imion, nazwisk, danych kontaktowych czy
                szczegółów zdrowotnych osób trzecich bez ich wyraźnej pisemnej
                zgody.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              5. Nadzór Strażnika AI oraz Gwarancje Prawne (Art. 22 RODO)
            </h2>
            <p className="mt-3">
              Platforma Ecclesia.app wykorzystuje algorytmy sztucznej
              inteligencji (Strażnik AI) do bieżącej analizy tworzonych treści
              i wiadomości pod kątem bezpieczeństwa społeczności.
            </p>
            <h3 className="mt-5 text-lg font-semibold text-sage-deep">
              Procedura Działania i Przepływ Moderacji
            </h3>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>Sugestor w Czasie Rzeczywistym (Real-time
                Feedback)</strong>: Gdy wpisywana intencja lub wiadomość
                zawiera sformułowania krytyczne lub naruszające ramy
                kulturalne, Strażnik AI wyświetla autorską prośbę o
                przeredagowanie tekstu. Użytkownik otrzymuje propozycję
                poprawionego tekstu i decyduje o jego akceptacji.
              </li>
              <li>
                <strong>Kwarantanna Moderacyjna (Automatyczne Wstrzymanie)</strong>:
                W przypadku wykrycia agresywnych sformułowań wpis nie zostaje
                skasowany automatycznie, lecz trafia do kolejki kwarantanny
                moderacyjnej pastora lub lidera kościoła.
              </li>
              <li>
                <strong>
                  Zasada Nadzoru Ludzkiego (<em>Human-in-the-Loop</em> - Art.
                  22 ust. 3 RODO)
                </strong>: Zgodnie z Art. 22 ust. 1 i 3 RODO żaden użytkownik
                nie podlega ostatecznej decyzji wywołującej skutki prawne lub
                znacząco wpływającej na jego status wyłącznie w oparciu o
                zautomatyzowane przetwarzanie AI.
                <ul className="mt-2 list-disc space-y-2 pl-6">
                  <li>
                    Strażnik AI pełni rolę doradczą i pomocniczą.
                  </li>
                  <li>
                    Ostateczna decyzja o trwałym odrzuceniu intencji, nałożeniu
                    blokady lub usunięciu konta użytkownika należy{" "}
                    <strong>wyłącznie do człowieka</strong> (pastora,
                    administratora zboru lub super-admina).
                  </li>
                  <li>
                    Użytkownik ma prawo do wyrażenia własnego stanowiska i
                    zakwestionowania decyzji moderacyjnej.
                  </li>
                </ul>
              </li>
              <li>
                <strong>Zakaz Profilowania Dzieci (Motyw 71 RODO)</strong>:
                Zautomatyzowane podejmowanie decyzji i profilowanie przez
                Strażnika AI w żadnym wypadku nie dotyczy dzieci ani materiałów
                w Strefie Dzieci.
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              6. Zabezpieczenia w Komunikatorze i Ochrona przed Nękaniem
            </h2>
            <p className="mt-3">
              Bezpośredni czat w portalu Ecclesia.app służy wyłącznie budowaniu
              bezpiecznych relacji wsparcia i pomocy.
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Przycisk Natychmiastowej Blokady (1-Click Block)</strong>:
                Każdy użytkownik posiada możliwość natychmiastowego
                zablokowania dowolnego nadawcy w oknie czatu. Po kliknięciu
                blokady baza danych (z wykorzystaniem reguł Row Level Security)
                uniemożliwia dalsze przesyłanie wiadomości od tej osoby.
              </li>
              <li>
                <strong>Wykrywanie Wzorców Nękania i Podrywu</strong>: Strażnik
                AI poddaje anonimowej analizie statystycznej wzorce aktywności
                nadawców. W przypadku wykrycia masowego wysyłania niechcianych
                wiadomości osobistych (np. próby podrywu do wielu autorek
                intencji modlitewnych), system generuje ostrzeżenie oraz
                powiadamia administratora zboru o ryzyku nękania.
              </li>
              <li>
                <strong>Przycisk Zgłoszenia do Moderacji</strong>: Odbiorca
                wiadomości ma prawo w dowolnym momencie przekazać wątek do
                weryfikacji przez pastora lub administratora.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              7. Ochrona Małoletnich i Strefa Dzieci (Art. 8 RODO)
            </h2>
            <p className="mt-3">
              Dla rodzin i najmłodszych użytkowników portal udostępnia
              wydzieloną <strong>Strefę Dzieci</strong> (kolorowanki biblijne do
              druku PDF, interaktywne płótna do kolorowania na ekranie, gry
              pamięciowe).
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Model Domyślnej Ochrony Prywatności (Zero-Data /
                Privacy by Design - Art. 25 RODO)</strong>: Korzystanie ze
                Strefy Dzieci w zakresie pobierania materiałów edukacyjnych oraz
                interaktywnych kolorowanek odbywa się w modelu
                bezrejestracyjnym; dzieci nie mają własnych kont i mogą
                kolorować bez logowania. Profile dzieci i zapisane prace
                zarządza wyłącznie rodzic lub opiekun w ramach swojego konta.
              </li>
              <li>
                <strong>Publiczna galeria prac:</strong> Publikacja jest
                dostępna wyłącznie zalogowanemu rodzicowi lub opiekunowi po
                zaznaczeniu odrębnej zgody. Imię i wiek dziecka są opcjonalne,
                ale po podaniu będą widoczne publicznie razem z pracą. Nie
                należy podawać nazwiska ani innych danych pozwalających
                zidentyfikować dziecko. W celu wycofania zgody lub żądania
                usunięcia publikacji opiekun może skontaktować się pod adresem
                iod@ecclesia.app.
              </li>
              <li>
                <strong>Zakaz Treści Komercyjnych i Profilowania</strong>: W
                Strefie Dzieci kategorycznie zabrania się wyświetlania reklam,
                stosowania ciasteczek śledzących oraz profilowania
                behawioralnego (Motyw 38 RODO).
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              8. Prawa Osoby, Której Dane Dotyczą oraz Środki Techniczne (Art.
              12-21, 32 RODO)
            </h2>
            <p className="mt-3">
              Każdemu użytkownikowi portalu Ecclesia.app przysługują pełne prawa
              gwarantowane przepisami RODO:
            </p>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>Prawo do Wycofania Zgody (Art. 7 ust. 3 RODO)</strong>:
                Użytkownik może w dowolnym momencie wycofać zgodę na
                przetwarzanie danych (np. opuścić spis członków kościoła).
                Wycofanie zgody jest równie łatwe jak jej wyrażenie i nie
                wpływa na zgodność z prawem przetwarzania dokonanego przed
                wycofaniem.
              </li>
              <li>
                <strong>Katalog Praw Podstawowych</strong>: Użytkownik ma prawo
                do dostępu do swoich danych (Art. 15), ich sprostowania (Art.
                16), usunięcia (&quot;prawo do bycia zapomnianym&quot; - Art.
                17), ograniczenia przetwarzania (Art. 18), przenoszenia danych
                w formacie nadającym się do odczytu maszynowego (Art. 20) oraz
                wniesienia sprzeciwu (Art. 21).
              </li>
              <li>
                <strong>Środki Techniczne i Organizacyjne (Art. 32 RODO)</strong>:
                <ul className="mt-2 list-disc space-y-2 pl-6">
                  <li>
                    <strong>Szyfrowanie</strong>: Wszelkie połączenia sieciowe
                    są szyfrowane przy użyciu protokołu TLS 1.3, a dane w bazie
                    zabezpieczone algorytmem AES-256.
                  </li>
                  <li>
                    <strong>Row Level Security (RLS)</strong>: Baza danych
                    PostgreSQL w Supabase egzekwuje separację danych na
                    poziomie pojedynczych wierszy i tabel.
                  </li>
                  <li>
                    <strong>Bezpieczeństwo Funkcji Bazy</strong>: Wszystkie
                    procedury składowane posiadają rygorystyczny parametr{" "}
                    <code>SET search_path = &apos;&apos;</code> zapobiegający
                    atakom SQL Search Path Hijacking.
                  </li>
                  <li>
                    <strong>Kopia Zapasowa i Odporność</strong>: Dane są objęte
                    automatycznym systemem ciągłych kopii zapasowych
                    (Point-in-Time Recovery).
                  </li>
                </ul>
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              9. Postanowienia Końcowe i Kontakt
            </h2>
            <p className="mt-3">
              Regulamin wchodzi w życie z dniem opublikowania na stronie
              internetowej Ecclesia.app.
            </p>
            <p className="mt-3">
              W sprawach związanych z ochroną danych osobowych, realizacją praw
              RODO oraz zgłaszaniem naruszeń użytkownicy i Administratorzy
              Danych mogą kontaktować się z wyznaczonym Inspektorem Ochrony
              Danych pod adresem e-mail:{" "}
              <a
                href="mailto:iod@ecclesia.app"
                className="font-medium text-sage-deep underline underline-offset-2"
              >
                iod@ecclesia.app
              </a>{" "}
              lub bezpośrednio z Kancelarią Kościoła macierzystego.
            </p>
            <p className="mt-3">
              Każdy użytkownik ma również prawo wniesienia skargi do organu
              nadzorczego – Prezesa Urzędu Ochrony Danych Osobowych (UODO) lub
              właściwego Kościelnego Organu Ochrony Danych (zgodnie z
              ułatwioną procedurą elektroniczną z Rozporządzenia UE 2025/2518).
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              10. Prawo Właściwe, Jurysdykcja i Wersja Językowa
            </h2>
            <p className="mt-3">
              <strong>Prawo właściwe:</strong> Wszelkie relacje prawne
              wynikające z korzystania z serwisu podlegają prawu Rzeczypospolitej
              Polskiej oraz przepisom Unii Europejskiej (RODO).
            </p>
            <p className="mt-3">
              <strong>Jurysdykcja:</strong> Ewentualne spory rozstrzygane będą
              przez polskie sądy powszechne właściwe dla siedziby Administratora
              Danych.
            </p>
            <p className="mt-3">
              <strong>Nadrzędność języka polskiego:</strong> Oficjalną i
              wiążącą prawnie wersją Regulaminu i Polityki Prywatności jest
              wersja w języku polskim. Wszelkie tłumaczenia na inne języki mają
              charakter wyłącznie pomocniczy i informacyjny.
            </p>
          </section>
        </div>
        </article>
      </LegalDocumentLanguage>
    </main>
  );
}
