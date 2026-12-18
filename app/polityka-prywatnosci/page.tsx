import { LegalDocumentLanguage } from "@/components/LegalDocumentLanguage";

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 px-4 py-10 sm:px-6">
      <LegalDocumentLanguage>
        <article className="mx-auto max-w-4xl rounded-3xl border border-sage/15 bg-card p-6 shadow-sm sm:p-10">
        <h1 className="font-serif text-3xl text-sage-deep sm:text-4xl">
          Polityka Prywatności i Ochrony Danych Osobowych Serwisu Ecclesia.app
        </h1>
        <p className="mt-5 leading-7 text-sage-deep/80">
          Niniejszy dokument stanowi realizację obowiązku informacyjnego
          wynikającego z art. 13 i art. 14 Rozporządzenia Parlamentu
          Europejskiego i Rady (UE) 2016/679 z dnia 27 kwietnia 2016 r. w
          sprawie ochrony osób fizycznych w związku z przetwarzaniem danych
          osobowych i w sprawie swobodnego przepływu takich danych oraz
          uchylenia dyrektywy 95/46/WE (ogólne rozporządzenie o ochronie danych
          – dalej „RODO”).
        </p>
        <p className="mt-3 leading-7 text-sage-deep/80">
          Polityka Prywatności określa zasady gromadzenia, przetwarzania,
          przechowywania i ochrony danych osobowych użytkowników korzystających
          z serwisu i aplikacji mobilnej Ecclesia.app.
        </p>

        <div className="mt-10 space-y-10 leading-7 text-sage-deep/80">
          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              1. Postanowienia Ogólne i Podział Ról Prawnych (ADO vs Podmiot
              Przetwarzający)
            </h2>
            <p className="mt-3">
              W ramach funkcjonowania platformy Ecclesia.app występuje
              precyzyjny podział ról prawnych w zakresie przetwarzania danych
              osobowych:
            </p>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>
                  Kościół / Wspólnota Religijna jako Administrator Danych
                  Osobowych (ADO):
                </strong>
                <ul className="mt-2 list-disc space-y-2 pl-6">
                  <li>
                    Odpowiednia parafia, zbór lub wyznaniowa jednostka
                    organizacyjna, z którą Użytkownik nawiązuje relację
                    członkowską lub duszpasterską za pośrednictwem serwisu,
                    pełni rolę Administratora Danych Osobowych w rozumieniu art.
                    4 pkt 7 RODO.
                  </li>
                  <li>
                    Administrator decyduje o celach i sposobach przetwarzania
                    danych członkowskich, zgłoszeń liderów, rejestrów zborowych
                    oraz indywidualnych notatek duszpasterskich.
                  </li>
                </ul>
              </li>
              <li>
                <strong>
                  Platforma Ecclesia.app jako Podmiot Przetwarzający (Data
                  Processor):
                </strong>
                <ul className="mt-2 list-disc space-y-2 pl-6">
                  <li>
                    Dostawca infrastruktury technologicznej serwisu
                    Ecclesia.app działa jako podmiot przetwarzający dane
                    osobowe w imieniu i na rzecz Administratora na podstawie
                    zawartej umowy powierzenia przetwarzania danych (Data
                    Processing Agreement – DPA), zgodnie z art. 28 RODO.
                  </li>
                  <li>
                    Dostawca odpowiada za zapewnienie bezpieczeństwa
                    technologicznego, dostarczanie narzędzi programistycznych
                    oraz utrzymanie infrastruktury chmurowej.
                  </li>
                </ul>
              </li>
              <li>
                <strong>Przetwarzanie Niezależne Dostawcy:</strong>
                <ul className="mt-2 list-disc space-y-2 pl-6">
                  <li>
                    W zakresie obsługi kont indywidualnych niezalogowanych
                    odwiedzających, globalnej rejestracji użytkowników oraz
                    utrzymania systemów bezpieczeństwa serwisu, Dostawca
                    Ecclesia.app występuje jako samodzielny Administrator
                    Danych.
                  </li>
                </ul>
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              2. Kategorie Przetwarzanych Danych (W tym Dane Szczególnej
              Kategorii - Art. 9 RODO)
            </h2>
            <p className="mt-3">
              Serwis Ecclesia.app przetwarza następujące zakresy danych
              osobowych:
            </p>
            <h3 className="mt-5 text-lg font-semibold text-sage-deep">
              A. Dane Zwykłe (Art. 6 RODO)
            </h3>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Dane identyfikacyjne:</strong> Imię, nazwisko, nazwa
                użytkownika, miejscowość, adres e-mail, numer telefonu
                (opcjonalnie).
              </li>
              <li>
                <strong>Obsługa zgłoszeń do wspólnot:</strong> Imię i nazwisko
                pomagają uprawnionym liderom rozpoznać zgłoszenie jako członka
                lub sympatyka wspólnoty. Nie weryfikujemy tych danych na
                podstawie dokumentów tożsamości.
              </li>
              <li>
                <strong>Dane techniczne i sesyjne:</strong> Adres IP, dane
                przeglądarki, system operacyjny, unikalne identyfikatory
                urządzeń, tokeny sesyjne oraz znaczniki czasu akceptacji
                Regulaminu i Polityki Prywatności (accepted_terms_at).
              </li>
              <li>
                <strong>Dane aktywności publicznej:</strong> Wpisy w
                ogłoszeniach, udział w wydarzeniach otwartych kalendarza
                miejskiego, przesłane grafiki profilowe.
              </li>
              <li>
                <strong>Strefa Dzieci:</strong> Profile dzieci i nieopublikowane
                prace są powiązane z kontem rodzica. Po odrębnej, dobrowolnej
                zgodzie opiekuna publiczna galeria może zawierać obraz pracy
                oraz opcjonalne imię i wiek dziecka; zapisywany jest również
                znacznik czasu i identyfikator konta udzielającego zgody.
              </li>
            </ul>
            <h3 className="mt-5 text-lg font-semibold text-sage-deep">
              B. Dane Szczególnej Kategorii – Przekonania Religijne (Art. 9
              RODO)
            </h3>
            <p className="mt-3">
              Zgodnie z art. 9 ust. 1 RODO przetwarzanie danych ujawniających
              przekonania religijne lub światopoglądowe jest co do zasady
              zabronione, chyba że spełniony jest jeden z wyjątków
              przewidzianych w art. 9 ust. 2 RODO. W serwisie Ecclesia.app
              przetwarzane są następujące dane szczególnej kategorii:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>Przynależność do konkretnej wspólnoty kościelnej lub wyznaniowej.</li>
              <li>
                Treść intencji modlitewnych zgłaszanych i publikowanych na
                Ścianie Modlitwy (imiennie lub anonimowo), a także decyzje
                moderacyjne z powodem i ewentualną uwagą. Powód i uwaga nie są
                publiczne; są dostępne autorowi powiązanego konta oraz
                uprawnionej administracji.
              </li>
              <li>
                Treść prywatnych wiadomości przesyłanych w komunikatorze w
                kontekście wsparcia duchowego.
              </li>
              <li>
                Wnioski o przyznanie odznaki zweryfikowanego członka zboru oraz
                role liderów w strukturze kościoła.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              3. Podstawy Prawne i Cele Przetwarzania Danych
            </h2>
            <p className="mt-3">
              Przetwarzanie danych osobowych w serwisie odbywa się na podstawie
              legalnych przesłanek RODO:
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sage/25 text-sage-deep">
                    <th className="p-3">Cel Przetwarzania</th>
                    <th className="p-3">Zakres Danych</th>
                    <th className="p-3">Podstawa Prawna z RODO</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Rejestracja konta i świadczenie usług serwisu</td>
                    <td className="p-3">Dane identyfikacyjne, e-mail, dane sesyjne</td>
                    <td className="p-3">
                      Art. 6 ust. 1 lit. b RODO (wykonanie umowy o świadczenie
                      usług cyfrowych)
                    </td>
                  </tr>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Publikacja pracy w galerii dzieci</td>
                    <td className="p-3">
                      Obraz pracy, opcjonalne imię i wiek dziecka, znacznik
                      zgody rodzica lub opiekuna
                    </td>
                    <td className="p-3">
                      Art. 6 ust. 1 lit. a RODO — odrębna, dobrowolna zgoda
                      rodzica lub opiekuna prawnego
                    </td>
                  </tr>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Przetwarzanie danych o przekonaniach religijnych</td>
                    <td className="p-3">
                      Przynależność do kościoła, intencje modlitewne oraz
                      treść wiadomości po odrębnym włączeniu komunikatora
                    </td>
                    <td className="p-3">
                      Art. 9 ust. 2 lit. a RODO (wyraźna, dobrowolna zgoda
                      użytkownika; komunikator wymaga osobnego opt-in) oraz
                      Art. 9 ust. 2 lit. d RODO
                      (działalność kościelna/wyznaniowa)
                    </td>
                  </tr>
                  <tr className="border-b border-sage/15 align-top">
                    <td className="p-3">Obsługa zgłoszeń i bezpieczeństwo komunikacji</td>
                    <td className="p-3">
                      Wybrana wiadomość przekazana w zgłoszeniu, jego powód,
                      opcjonalne wyjaśnienie i rejestr dostępu
                    </td>
                    <td className="p-3">
                      Art. 6 ust. 1 lit. f RODO (prawnie uzasadniony interes –
                      ochrona użytkowników przed mową nienawiści i nękaniem)
                    </td>
                  </tr>
                  <tr className="align-top">
                    <td className="p-3">Rozliczalność i ochrona przed roszczeniami</td>
                    <td className="p-3">Znaczniki akceptacji zgód, logi audytowe</td>
                    <td className="p-3">
                      Art. 6 ust. 1 lit. c RODO (obowiązek prawny) oraz Art. 5
                      ust. 2 RODO (zasada rozliczalności)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              4. Komunikator i ręczna obsługa zgłoszeń
            </h2>
            <p className="mt-3">
              Komunikator jest dobrowolny i uruchamia się go osobno. Użytkownik
              może wycofać tę zgodę przez wyłączenie komunikatora. Nowe
              rozmowy rozpoczynają się od zaproszenia związanego z konkretnym
              wpisem i wymagają akceptacji odbiorcy. Treści wiadomości nie są
              analizowane przez AI ani używane do automatycznego profilowania.
            </p>
            <p className="mt-3">
              Na potrzeby zaufanych kontaktów przechowujemy identyfikatory obu
              uczestników, osobę zapraszającą, status zaproszenia lub zaufania
              oraz daty utworzenia i zmiany. Relację widzą jej uczestnicy; każdy
              może ją usunąć, a blokada usuwa ją automatycznie. Status nie
              zmienia zasad zgłoszeń i nie zapewnia szyfrowania end-to-end.
            </p>
            <ul className="mt-3 list-disc space-y-3 pl-6">
              <li>
                Zgłoszenie przekazuje wybraną wiadomość, powód i opcjonalne
                wyjaśnienie uprawnionemu administratorowi platformy. Dostęp do
                zgłoszeń jest rejestrowany; cała historia rozmowy nie jest
                dołączana automatycznie.
              </li>
              <li>
                Administrator rozpatruje zgłoszenie ręcznie i może je zamknąć
                bez działania albo czasowo wstrzymać wysyłanie wiadomości z
                konta na okres od 1 do 72 godzin. System nie stosuje
                automatycznych zawieszeń ani trwałych blokad kont.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              5. Ochrona Małoletnich i Strefa Dzieci (Art. 8 RODO)
            </h2>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>Granica Wiekowa:</strong> Serwis Ecclesia.app kieruje
                funkcje samodzielnego konta do osób, które ukończyły 16 lat
                (zgodnie z art. 8 ust. 1 RODO).
              </li>
              <li>
                <strong>Zgoda Rodzicielska:</strong> Osoby poniżej 16 roku życia
                mogą korzystać z serwisu wyłącznie za wyraźną zgodą rodzica lub
                opiekuna prawnego.
              </li>
              <li>
                <strong>Strefa Dzieci i galeria:</strong> Dzieci mogą kolorować
                bez logowania i nie mają własnych kont. Profile oraz prace
                nieopublikowane są dostępne wyłącznie w koncie rodzica lub
                opiekuna. Publikacja pracy wymaga zalogowania i odrębnej zgody;
                opcjonalne imię i wiek zostają wtedy pokazane publicznie razem
                z pracą. Nie należy podawać nazwiska ani innych danych
                pozwalających zidentyfikować dziecko. Opiekun może wycofać
                zgodę i zażądać usunięcia publikacji, kontaktując się pod
                adresem iod@ecclesia.app. Serwis nie stosuje w tej sekcji
                profilowania behawioralnego ani śledzących plików cookies.
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              6. Prawa Użytkownika i Procedura ich Realizacji
            </h2>
            <p className="mt-3">
              Zgodnie z Rozdziałem III RODO każdemu Użytkownikowi przysługują
              następujące prawa:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Prawo dostępu do danych (Art. 15 RODO):</strong> Prawo
                do uzyskania potwierdzenia, czy dane są przetwarzane, oraz do
                otrzymania ich kopii.
              </li>
              <li>
                <strong>Prawo do sprostowania danych (Art. 16 RODO):</strong>{" "}
                Prawo do niezwłocznego sprostowania nieprawidłowych lub
                niekompletnych danych.
              </li>
              <li>
                <strong>
                  Prawo do usunięcia danych / „Prawo do bycia zapomnianym” (Art.
                  17 RODO):
                </strong>{" "}
                Prawo do żądania niezwłocznego usunięcia danych osobowych z
                bazy serwisu. Usunięcie konta powoduje trwale unieszkodliwienie
                profilu oraz anonimizację wpisów publicznych.
              </li>
              <li>
                <strong>Prawo do ograniczenia przetwarzania (Art. 18 RODO):</strong>{" "}
                Prawo do zamrożenia przetwarzania danych w określonych
                sytuacjach.
              </li>
              <li>
                <strong>Prawo do przenoszenia danych (Art. 20 RODO):</strong>{" "}
                Prawo do otrzymania swoich danych w ustrukturyzowanym,
                powszechnie używanym formacie nadającym się do odczytu
                maszynowego (np. JSON/CSV).
              </li>
              <li>
                <strong>Prawo do wycofania zgody (Art. 7 ust. 3 RODO):</strong>{" "}
                Użytkownik może w dowolnym momencie wycofać zgodę, w tym zgodę
                na publikację pracy dziecka i podpisu, kontaktując się pod
                adresem iod@ecclesia.app. Nie wpływa to na zgodność z prawem
                przetwarzania przed wycofaniem zgody.
              </li>
            </ul>
            <p className="mt-3">
              W celu realizacji swoich praw Użytkownik może skorzystać z
              ustawień profilu w aplikacji lub skontaktować się z Inspektorem
              Ochrony Danych pod adresem e-mail:{" "}
              <a
                href="mailto:iod@ecclesia.app"
                className="font-medium text-sage-deep underline underline-offset-2"
              >
                iod@ecclesia.app
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              7. Odbiorcy Danych, Subprocesorzy i Przekazywanie Danych poza EOG
            </h2>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>Bezpieczni Subprocesorzy Technologiczni:</strong>
                <ul className="mt-2 list-disc space-y-2 pl-6">
                  <li>
                    <strong>Supabase Inc.:</strong> Przechowywanie relacyjnej
                    bazy danych PostgreSQL, autoryzacja Auth oraz szyfrowane
                    kontenery plików. Dane przechowywane są w centrach danych
                    zlokalizowanych na terytorium Unii Europejskiej.
                  </li>
                  <li>
                    <strong>Vercel Inc.:</strong> Hosting aplikacji frontendowej
                    Next.js oraz bezpieczne przetwarzanie brzegowe (Edge
                    Functions).
                  </li>
                  <li>
                    <strong>Dostawcy modeli AI:</strong> Przetwarzanie
                    zapytaniowe w celach moderacji i generowania opisy treści
                    (wyłącznie bez danych identyfikacyjnych użytkownika).
                  </li>
                </ul>
              </li>
              <li>
                <strong>Transfery Międzynarodowe:</strong> Wszyscy
                subprocesorzy technologiczni gwarantują odpowiedni poziom
                ochrony danych osobowych poprzez stosowanie Standardowych
                Klauzul Umownych (SCC) zatwierdzonych przez Komisję Europejską
                oraz certyfikację w ramach unijno-amerykańskich ram ochrony
                prywatności (EU-U.S. Data Privacy Framework).
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              8. Środki Bezpieczeństwa Technicznego i Organizacyjnego
            </h2>
            <p className="mt-3">
              Platforma Ecclesia.app wdraża zaawansowane środki ochrony danych
              zgodnie z art. 32 RODO:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                <strong>Row Level Security (RLS):</strong> Izolacja danych na
                poziomie bazy PostgreSQL zaryglowana regułami dostępu (kościoły
                mają dostęp wyłącznie do danych własnych członków).
              </li>
              <li>
                <strong>Szyfrowanie:</strong> Szyfrowanie danych w transmisji
                przy użyciu protokołu TLS 1.3 oraz szyfrowanie danych w
                spoczynku (AES-256).
              </li>
              <li>
                <strong>Ochrona Przed SQL Injection:</strong> Procedury
                skladowane RPC ze ścisłą ścieżką wyszukiwania (
                <code>SET search_path = &apos;&apos;</code>).
              </li>
              <li>
                <strong>Kontrola Dostępu (RBAC):</strong> Granularne uprawnienia
                dla pastora, lidera, członka i gościa.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              9. Okres Przechowywania Danych (Retencja)
            </h2>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>Dane Konta:</strong> Przechowywane przez okres posiadania
                aktywnego konta w serwisie.
              </li>
              <li>
                <strong>Usunięcie konta:</strong> Po zgłoszeniu
                usunięcia konta z poziomu profilu konto oraz dane prywatne są
                usuwane z bazy produkcyjnej niezwłocznie. Zatwierdzone publiczne
                modlitwy, ogłoszenia i aktywne oferty pomocy mogą pozostać po
                usunięciu danych autora i kontaktu. Dane osobowe wpisane
                samodzielnie w treści tych materiałów nie są automatycznie
                redagowane. W istniejących grupach domowych autor nie jest
                zapisany, dlatego ich usunięcie wymaga zgłoszenia
                administratorowi.
              </li>
              <li>
                <strong>Kopie Zapasowe (Backupy):</strong> Dane z kopii
                zapasowych ulegają automatycznemu nadpisaniu zgodnie z cyklem
                retencji backupów (do 30 dni).
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              10. Pliki Cookies, Tokeny Sesyjne i Pamięć Lokalna
            </h2>
            <ol className="mt-3 list-decimal space-y-3 pl-6">
              <li>
                <strong>Wymagane Techniczne Tokeny Sesyjne:</strong> Serwis
                stosuje mechanizm Local Storage oraz bezpieczne ciasteczka
                sesyjne (HTTP-Only Cookies) wyłącznie w celu utrzymania
                aktywnej sesji logowania w Supabase Auth.
              </li>
              <li>
                <strong>Brak Śledzenia Reklamowego:</strong> Serwis nie stosuje
                własnych reklamowych plików cookies, pikseli śledzących ani
                profilowania marketingowego.
              </li>
              <li>
                <strong>Odtwarzacz YouTube uruchamiany na żądanie:</strong>{" "}
                Odtwarzacz nie łączy się z YouTube, dopóki Użytkownik nie
                kliknie przycisku losowania utworu. Po uruchomieniu treści
                YouTube (Google) może przetwarzać dane techniczne Użytkownika
                zgodnie ze swoją{" "}
                <a
                  href="https://policies.google.com/privacy?hl=pl"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-sage-deep underline underline-offset-2"
                >
                  Polityką prywatności
                </a>
                .
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              11. Kontakt i Skargi do Organu Nadzorczego (UODO)
            </h2>
            <p className="mt-3">
              W sprawach związanych z ochroną danych osobowych Użytkownik może
              skontaktować się z nami pod adresem:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                E-mail:{" "}
                <a
                  href="mailto:iod@ecclesia.app"
                  className="font-medium text-sage-deep underline underline-offset-2"
                >
                  iod@ecclesia.app
                </a>{" "}
                lub{" "}
                <a
                  href="mailto:pomoc@ecclesia.app"
                  className="font-medium text-sage-deep underline underline-offset-2"
                >
                  pomoc@ecclesia.app
                </a>
              </li>
            </ul>
            <p className="mt-3">
              Każdemu Użytkownikowi przysługuje również prawo wniesienia skargi
              do organu nadzorczego zajmującego się ochroną danych osobowych:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>Prezes Urzędu Ochrony Danych Osobowych (PUODO)</li>
              <li>ul. Stawki 2, 00-193 Warszawa</li>
              <li>
                Strona internetowa:{" "}
                <a
                  href="https://uodo.gov.pl"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-sage-deep underline underline-offset-2"
                >
                  https://uodo.gov.pl
                </a>
              </li>
            </ul>
          </section>
          <section>
            <h2 className="font-serif text-2xl text-sage-deep">
              12. Prawo Właściwe, Jurysdykcja i Wersja Językowa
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
