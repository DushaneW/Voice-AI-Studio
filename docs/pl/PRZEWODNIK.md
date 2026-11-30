# Przewodnik po NEXUS

[English](../USER_GUIDE.md) · [FAQ](FAQ.md) · [Rozwiązywanie problemów](../TROUBLESHOOTING.md)

NEXUS działa w całości na Twoim komputerze. Projekty, nagrania, modele
i wygenerowane audio nigdy go nie opuszczają, a aplikacja nie zbiera telemetrii.
Ten przewodnik prowadzi przez typową sesję: od pustego obszaru roboczego do
gotowego pliku.

## 1. Pierwsze uruchomienie

1. W **Modelach** zainstaluj **Whisper Tiny** (transkrypcja, ok. 78 MB)
   i **Kokoro v1.0** (synteza mowy, ok. 120 MB). Pliki są przypięte do wersji
   i sprawdzane po rozmiarze i SHA-256. Pobieranie można wstrzymać i wznowić.
   Opcja **Ustawienia → Zezwalaj na pobieranie modeli** pozwala w każdej chwili
   przejść w tryb całkowicie offline.
2. Opcjonalnie zainstaluj **FFmpeg**. Jest potrzebny do importu MP3, M4A, FLAC,
   OGG i AAC oraz do eksportu w formatach innych niż WAV.
3. Wybierz wygląd w **Ustawienia → Wygląd**: ciemny, jasny, wysoki kontrast albo
   systemowy, jeden z pięciu kolorów akcentu oraz gęstość wygodną lub kompaktową.
   Przycisk księżyca/słońca na pasku tytułu szybko przełącza motyw.

## 2. Projekty

Pulpit **Start** pokazuje liczbę projektów, łączny czas audio, aktywne zadania,
wolne miejsce na dysku, szybkie akcje i ostatnią aktywność.

- **Nowy projekt** (`Ctrl/⌘ N`): pusty albo z szablonu (podcast, audio wielościeżkowe,
  audiobook).
- Karta projektu pokazuje czas trwania, liczbę plików i datę ostatniej pracy.
  Menu **⋯** pozwala zmienić nazwę, zduplikować, sprawdzić, zaplanować naprawę,
  edytować metadane lub przenieść projekt do kosza. Gwiazdka oznacza ulubione.
- **Kopia aktywnego projektu** tworzy archiwum `.nexus` z sumami kontrolnymi,
  a **Przywróć projekt** importuje je jako nowy projekt.
- Usunięte projekty i pliki trafiają najpierw do **Kosza**, skąd można je przywrócić.

## 3. Media i nagrywanie

Otwórz projekt i przejdź do **Mediów**.

- **Importuj audio** kopiuje plik do projektu. Formaty skompresowane są
  zamieniane na WAV (wymaga FFmpeg), a NEXUS zapisuje sumę SHA-256.
- **Nagrywanie z mikrofonu** obsługuje pre-roll i odliczanie. Niezapisane
  nagrania przetrwają awarię i zostaną zaproponowane do odzyskania.
- Po wybraniu pliku widać jego waveform. **Analizuj audio** mierzy szczyt, RMS
  i **głośność zintegrowaną (LUFS)**.
- **Skróć pauzy** tworzy kopię z krótszymi długimi pauzami. Ustawiasz, co jest
  ciszą, od jakiej długości skracać i ile pauzy zostawić. Cięcia są płynne,
  a oryginał nie jest zmieniany.
- **Eksportuj WAV** zapisuje oryginał, a **Eksportuj jako…** otwiera okno
  eksportu (punkt 7).

## 4. Synteza mowy

**Synteza mowy** zamienia tekst na mowę modelem Kokoro.

- **Jeden głos:** do 5000 znaków, wybór głosu i tempa. **Zmieszaj z** dodaje
  drugi głos (5-95%), co daje nową barwę.
- **Dialog:** napisz scenariusz, jedna kwestia na wiersz:

  ```text
  Anna: Witaj w programie!
  Ben: Dzięki za zaproszenie.
  # Wiersze zaczynające się od # są pomijane, a wiersz bez „Imię:”
  # kontynuuje poprzednią kwestię.
  ```

  NEXUS wypisuje postacie i daje każdej inny głos (zmienisz go w **Obsadzie**),
  a między kwestiami wstawia wybraną pauzę. Wynikiem jest jeden plik WAV
  nazwany od pierwszej kwestii.

Gotowe nagranie pojawia się w **Mediach** po zakończeniu zadania.

## 5. Transkrypcja

**Transkrypcja** uruchamia Whisper na wybranym pliku.

- Puste pole języka oznacza automatyczne wykrywanie. Możesz też wpisać kod,
  np. `pl` lub `en`.
- **Przetłumacz na angielski** tworzy angielską transkrypcję mowy w dowolnym
  języku. Transkrypcja zapamiętuje język oryginału.
- **Pomijaj ciszę** pomija długie pauzy dzięki wykrywaniu mowy i ogranicza
  zmyślony tekst w cichych fragmentach.
- Edytor transkrypcji ma wyszukiwanie, etykiety mówców, dzielenie i przesuwanie
  segmentów, cofanie, historię wersji oraz import SRT/VTT. Eksport do TXT, SRT,
  VTT lub JSON.

## 6. Timeline (wiele ścieżek)

**Timeline** układa klipy z plików projektu na maksymalnie 32 ścieżkach.

| Czynność | Jak |
| --- | --- |
| Dodaj klip | Wybierz plik, potem **Dodaj klip** |
| Przesuń klip | Przeciągnij; w górę lub w dół zmienia ścieżkę |
| Przytnij | Przeciągnij lewą lub prawą krawędź |
| Fade in/out | Przeciągnij okrągłe uchwyty w górnych rogach |
| Przesuń o krok | Zaznacz klip, `←`/`→` (z `Shift` większy krok) |
| Zoom | `=` / `-`, `Ctrl` + kółko lub **Dopasuj do okna** |
| Przyciąganie | **Przyciąganie** do siatki, krawędzi klipów, znaczników i playheada |
| Znaczniki | `M` dodaje znacznik w miejscu playheada, `[` / `]` skaczą między nimi |
| Podziel / duplikuj | `S` / `Ctrl/⌘ D` |
| Kopiuj, wytnij, wklej | `Ctrl/⌘ C`, `X`, `V` |
| Cofnij / ponów | `Ctrl/⌘ Z` / `Ctrl/⌘ Shift Z` |

Każda ścieżka ma przyciski **M** (wycisz) i **S** (solo), a na liście ścieżek
głośność i balans stereo. Dokładne wartości klipu (pozycja, przycięcie,
wzmocnienie, fade) wpiszesz na liście klipów pod widokiem.

**Odtwórz timeline** odtwarza miks z miernikiem poziomu (peak hold, czerwony
przy przesterowaniu). **Renderuj audio** zapisuje miks jako nowy WAV w Mediach.
**Normalizacja głośności** (-14, -16, -19 lub -23 LUFS) ustawia docelową
głośność, a szczyty zostają na poziomie -1 dBFS lub niżej.

## 7. Eksport

**Eksportuj jako…** (Media) koduje jeden lub wiele plików.

| Preset | Wynik |
| --- | --- |
| Podcast (stereo) | MP3 128 kbps, 44,1 kHz, -16 LUFS |
| Podcast (mono) | MP3 96 kbps mono, 44,1 kHz, -19 LUFS |
| Wideo / YouTube | AAC (M4A) 192 kbps stereo, 48 kHz, -14 LUFS |
| Audiobook (ACX) | MP3 192 kbps CBR mono, 44,1 kHz, -19 LUFS, szczyty ≤ -3 dBFS |
| Emisja (EBU R128) | WAV 48 kHz, -23 LUFS |
| Archiwum bezstratne | FLAC, bez zmiany poziomu |

**Własne ustawienia** pozwalają wybrać format (MP3, M4A, Ogg, Opus, FLAC, WAV),
przepływność, częstotliwość próbkowania, kanały i głośność. Przy kilku plikach
**Zapisz wszystkie w folderze…** zapisuje je w jednym folderze bez nadpisywania
istniejących. Gotowe eksporty można też zapisać później w **Zadaniach**.

## 8. Zadania

Długie operacje działają w kolejce w tle. **Zadania** pokazują postęp, pozwalają
anulować lub ponowić i prowadzą do wygenerowanych plików. Pobieranie modeli ma
osobny tor, więc nie blokuje pracy z audio.

## 9. Klawiatura

| Skrót | Działanie |
| --- | --- |
| `Ctrl/⌘ K` | Paleta poleceń (pisz, `↑`/`↓`, `Enter`) |
| `Ctrl/⌘ P` | Szukaj w obszarze roboczym |
| `Ctrl/⌘ N` / `Ctrl/⌘ O` | Nowy projekt / projekty |
| `Ctrl/⌘ S` | Zapisz bieżący edytor |
| `Shift ?` | Wszystkie skróty |
| `Spacja` | Odtwórz/zatrzymaj timeline |
| `Tab` (pierwsze naciśnięcie) | Link **Przejdź do treści** |

## 10. Automatyzacja

Wszystko powyższe da się zautomatyzować bez okna aplikacji. Zobacz
[dokumentację CLI](../CLI.md) i [API runtime'u](../API.md) (po angielsku).
