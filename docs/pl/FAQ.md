# Najczęstsze pytania

[English](../FAQ.md)

### Czy NEXUS wysyła gdzieś moje nagrania?

Nie. Nagrywanie, analiza, synteza, transkrypcja, miksowanie i eksport działają
na Twoim komputerze. Jedyny ruch sieciowy to pobieranie modeli, które sam
zainstalujesz, z przypiętych adresów w katalogu modeli. Pobieranie można
wyłączyć w **Ustawieniach**. Nie ma telemetrii ani konta.

### W jakich językach działa transkrypcja i synteza?

Whisper Tiny rozpoznaje 99 języków, w tym polski, i potrafi przetłumaczyć każdy
z nich na angielski. Kokoro mówi po angielsku (USA i Wielka Brytania),
francusku, hiszpańsku, włosku, portugalsku (Brazylia), w hindi, po japońsku
i chińsku. Polskiej syntezy mowy w obecnym zestawie głosów nie ma. Szczegóły:
[modele AI](../MODELS.md).

### Czy potrzebuję karty graficznej?

Nie. Wszystko działa na procesorze. Whisper może użyć karty NVIDIA (CUDA), jeśli
zostanie wykryta, co przyspiesza długie transkrypcje.

### Po co jest FFmpeg?

NEXUS przechowuje dźwięk jako nieskompresowany WAV. FFmpeg służy tylko do
konwersji MP3, M4A, FLAC, OGG i AAC przy imporcie oraz do kodowania MP3, AAC,
Ogg, Opus i FLAC przy eksporcie. Bez niego import i eksport WAV nadal działają.

### Jaką głośność wybrać przy eksporcie?

Skorzystaj z presetów: **−16 LUFS** dla podcastów, **−14 LUFS** dla YouTube
i serwisów streamingowych, **−19 LUFS** dla mowy w mono i audiobooków ACX,
**−23 LUFS** dla emisji (EBU R128). NEXUS mierzy głośność metodą ITU-R BS.1770
i trzyma szczyty poniżej −1 dBFS (−3 dBFS dla ACX).

### Czy mogę używać wygenerowanych głosów komercyjnie?

Sam NEXUS jest na licencji MIT. Model Kokoro ma licencję Apache-2.0, a Whisper
MIT, ale sprawdź licencję każdego modelu i zasady platformy, na której
publikujesz. Nie używaj syntetycznych głosów do podszywania się pod prawdziwe
osoby.

### Gdzie są moje pliki?

Wszystko jest w folderze roboczym aplikacji: projekty, pliki WAV, modele, cache
i logi. **Ustawienia → Zajętość miejsca** pokazuje, ile miejsca zajmuje każda część,
i pozwala wyczyścić cache waveformów. Do przeniesienia projektu na inny
komputer użyj **Kopii aktywnego projektu**.

### Czy da się automatyzować NEXUS?

Tak. Zamknij aplikację i użyj CLI `nexus` na tym samym folderze roboczym:
import, analiza, synteza, transkrypcja, skracanie pauz, eksport z presetami
i workflowy. Zobacz [dokumentację CLI](../CLI.md).

### Jak wypróbować interfejs bez instalacji?

Z kopii źródeł: `cd apps/desktop && npm install && npm run demo`, potem otwórz
`http://127.0.0.1:1420`. Tryb demo używa przykładowych danych i nie wymaga
ani Rusta, ani Pythona. Dodaj `?lang=pl`, żeby od razu zobaczyć polską wersję.

### Coś nie działa. Co teraz?

Zajrzyj do [rozwiązywania problemów](../TROUBLESHOOTING.md) (po angielsku),
gdzie są kody błędów i rozwiązania, albo zgłoś problem z dołączonym raportem
diagnostycznym.
