<div align="center">

# NEXUS

**Lokalne studio audio: synteza mowy AI, transkrypcja i miksowanie wielościeżkowe**

[![Licencja: MIT](https://img.shields.io/badge/Licencja-MIT-white.svg)](LICENSE)
[![Platformy](https://img.shields.io/badge/platformy-Windows_%7C_macOS_%7C_Linux-lightgrey.svg)](#instalacja)
[![Prywatność](https://img.shields.io/badge/telemetria-brak_(100%25_lokalnie)-success.svg)](#)

[English](README.md) · [Przewodnik](docs/pl/PRZEWODNIK.md) · [FAQ](docs/pl/FAQ.md)

</div>

---

**NEXUS** to aplikacja desktopowa do pracy z głosem: nagrywania, syntezy mowy,
transkrypcji, montażu na wielu ścieżkach i eksportu gotowych plików. Wszystko
działa lokalnie. Modele **Kokoro** (synteza) i **Whisper** (transkrypcja)
uruchamiają się na Twoim komputerze, bez chmury, konta i telemetrii.
Interfejs jest dostępny po polsku i po angielsku.

## Najważniejsze funkcje

| Obszar | Co potrafi |
| :--- | :--- |
| **Projekty i media** | Projekty z ulubionymi, koszem i kopiami `.nexus`. Import WAV (oraz MP3, M4A, FLAC, OGG, AAC z FFmpeg) z sumą SHA-256. Analiza szczytu, RMS i głośności LUFS. |
| **Nagrywanie** | Nagrania z mikrofonu z pre-rollem, odliczaniem i odzyskiwaniem po awarii. |
| **Synteza mowy** | Kokoro: jeden głos z możliwością mieszania dwóch głosów albo **tryb dialogu**, w którym każda postać ze scenariusza dostaje własny głos. |
| **Transkrypcja** | Whisper w 99 językach z automatycznym wykrywaniem, **tłumaczeniem na angielski** i **pomijaniem ciszy**. Edytor z mówcami, historią i eksportem TXT/SRT/VTT/JSON. |
| **Timeline** | Do 32 ścieżek: przeciąganie, przycinanie, fade, przyciąganie, zoom, znaczniki, M/S, skróty w stylu DAW, miernik poziomu na żywo, render z normalizacją do −14/−16/−19/−23 LUFS. |
| **Narzędzia audio** | **Skracanie pauz** w nagraniach z płynnymi cięciami. |
| **Eksport** | MP3, AAC, Ogg, Opus, FLAC i WAV z presetami (podcast, wideo, audiobook ACX, emisja EBU R128, archiwum) i eksportem wielu plików do folderu. |
| **Wygląd i dostępność** | Motyw ciemny, jasny i wysoki kontrast, 5 kolorów akcentu, tryb kompaktowy, paleta poleceń (`Ctrl/⌘ K`), ściąga skrótów (`Shift ?`), zgodność z WCAG AA. |
| **Automatyzacja** | CLI `nexus` i lokalne API z dokumentacją OpenAPI. |

## Instalacja

Pobierz instalator dla swojego systemu z zakładki [**Releases**](../../releases)
(Windows `.exe`/`.msi`, macOS `.dmg`, Linux `.AppImage`/`.deb`).

Opcjonalnie zainstaluj **FFmpeg**, który jest potrzebny do importu i eksportu
formatów skompresowanych:

```sh
winget install Gyan.FFmpeg   # Windows
brew install ffmpeg          # macOS
sudo apt install ffmpeg      # Ubuntu / Debian
```

Przy pierwszym uruchomieniu zainstaluj modele w zakładce **Modele**. Szczegóły
znajdziesz w [przewodniku](docs/pl/PRZEWODNIK.md).

## Uruchomienie ze źródeł

Wymagania: Python 3.11+, Node.js 22+, Rust (stable) i zależności Tauri dla
Twojego systemu (lista w [README](README.md#building-from-source)).

```sh
python -m venv .venv
. .venv/bin/activate              # Windows: .venv\Scripts\Activate.ps1
python -m pip install -e "./runtime[ai,test]"
cd apps/desktop
npm ci
npm run desktop
```

Sam interfejs, bez Rusta i Pythona, na przykładowych danych:

```sh
cd apps/desktop && npm install && npm run demo
# http://127.0.0.1:1420/?lang=pl
```

## Dokumentacja

- [Przewodnik użytkownika](docs/pl/PRZEWODNIK.md) · [FAQ](docs/pl/FAQ.md)
- Po angielsku: [rozwiązywanie problemów](docs/TROUBLESHOOTING.md),
  [CLI](docs/CLI.md), [API](docs/API.md), [modele AI](docs/MODELS.md),
  [architektura](ARCHITECTURE.md), [bezpieczeństwo](SECURITY.md),
  [budowanie instalatorów](docs/PLATFORM_BUILDS.md),
  [weryfikacja](docs/VERIFICATION.md), [roadmapa](docs/ROADMAP.md)
- [Zmiany](CHANGELOG.md) · [Jak współtworzyć](CONTRIBUTING.md)

## Licencja

Kod NEXUS jest dostępny na licencji [MIT](LICENSE). Modele mają własne licencje:
Kokoro to Apache-2.0, Whisper to MIT.
