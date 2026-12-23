<p align="center"><img src="logo.png" width="128" alt="C64-Packer"></p>

# C64-Packer

**Deutsch** · [English](#english)

C64-Packer packt Programme und Daten für den Commodore 64. Die App läuft unter Windows, Linux und macOS (Apple Silicon und Intel), hat eine einfache Oberfläche auf Deutsch und Englisch und bringt Info und Hilfe mit.

Version 0.3 · Done by IT-DUMMKOPFEN · MIT-Lizenz

## Funktionen

### Programm packen
- Eine `.prg` (oder `.p00`) laden. Die Ladeadresse und die Startart werden automatisch erkannt:
  - `10 SYS 2064` → Sprung nach $0810
  - reines BASIC-Programm → Start mit `RUN`
  - alles andere → Sprung zur Ladeadresse (änderbar)
- Das Ergebnis ist eine selbststartende `.prg`. Auf dem C64 einfach laden, `RUN` eingeben, und das Programm wird entpackt und gestartet.
- Beim Entpacken sind die ROMs abgeschaltet. Deshalb kann der ganze Speicher bis $FFFF benutzt werden, auch unter dem I/O-Bereich.
- Einstellbar: der Wert für `$01` vor dem Start und ein Text unten rechts (max. 20 Zeichen, z. B. `LOADING...`), der beim Entpacken angezeigt wird.
- Effekte beim Entpacken: Rahmen blinkt (an/aus) und Text-Effekt: **blinkt**, **Regenbogen**, **Zufallsfarben** oder **wie Rahmen** (Textfarbe synchron zum Rahmen).

### Daten packen
- Beliebige Datei packen (Grafik, Level, Musik …). Beim Speichern entstehen:
  - `name.bin`: die gepackten Daten
  - `name_entpacker.asm`: der Entpacker als **ACME**-Quelltext
- Oben im `.asm` stellst du ein, wohin entpackt wird:

```asm
ZIEL     = $4000    ; hierhin werden die Daten entpackt
DC_ZP    = $02      ; 11 freie Zeropage-Adressen ab hier
        * = $C000   ; Adresse des Entpackers
```

- Aufruf: `jsr entpacken`. Mit `dc_src`/`dc_dst` und `jsr dc_decrunch` entpackt eine einzige Routine beliebig viele Blöcke.

### Packmodi
| Modus | Format | Entpacker | Geeignet für |
|---|---|---|---|
| **Stark** | Bitstrom mit Gamma-Codes, Wiederholungs-Offset, optimales Parsing | ca. 200 Bytes | beste Packrate |
| **Schnell** | byteweise (Token, Literale, 16-Bit-Offset), optimales Parsing | ca. 190 Bytes | schnelles Nachladen im Spiel |

### Prüfung
Jedes Ergebnis wird in einem eingebauten 6502-Emulator mit dem echten Entpacker ausgeführt und Byte für Byte mit dem Original verglichen. Gespeichert werden kann nur, wenn alles stimmt. Die Entpackzeit wird für einen PAL-C64 angezeigt, dazu eine Speicherkarte von $0000 bis $FFFF.

## Download
Fertige Versionen gibt es unter **Releases**:
- Windows: `.msi` oder `-setup.exe`
- macOS: `…_macOS_Apple-Silicon.dmg` (M1–M4) oder `…_macOS_Intel.dmg`. Die App ist nicht signiert, deshalb einmal `xattr -cr /Applications/C64-Packer.app` im Terminal ausführen.
- Linux: `.AppImage`, `…_Linux_x64_App.tar.gz` (entpacken und `./c64-packer` starten), `.deb` oder `.rpm`

## Selbst bauen
Voraussetzungen: Rust (stable), Node.js 20, unter Linux die Tauri-Abhängigkeiten (`libwebkit2gtk-4.1-dev` usw.).

```sh
npm install
npm run tauri build
cargo test -p c64pack-core --release   # Pack-Kern testen
```

## Aufbau
- `core/`: Pack-Kern in Rust ohne Abhängigkeiten. Er enthält die Packformate, die 6502-Entpacker (ACME-Quelltext), einen kleinen Assembler und den 6502-Emulator.
- `src-tauri/`: die Tauri-App
- `ui/`: die Oberfläche (HTML/CSS/JS)
- `tools/make_icons.py`: erzeugt das Logo und die Icons

---

<a name="english"></a>
# C64-Packer (English)

C64-Packer packs programs and data for the Commodore 64. It runs on Windows, Linux and macOS (Apple Silicon and Intel), with a simple German/English interface, info and help.

Version 0.3 · Done by IT-DUMMKOPFEN · MIT License

## Features
- **Pack program**: turns a `.prg` into a self-starting packed `.prg`. Load it on the C64 and type `RUN`, and it decrunches and starts the program. The start address (SYS line, BASIC `RUN` or load address) is detected automatically. Optional text at the bottom right (max. 20 characters) while decrunching, with a flashing border and a text effect: flashing, rainbow, random colours or like the border. While decrunching, the ROMs are off, so all RAM up to $FFFF can be used.
- **Pack data**: packs any file into `name.bin` plus `name_decrunch.asm`, a decruncher in **ACME** syntax. Set the target address with `ZIEL = $xxxx` at the top of the file, then call `jsr entpacken`. Use `dc_src`/`dc_dst` + `jsr dc_decrunch` to unpack several blocks with one routine.
- **Modes**: *Strong* (bit stream, gamma codes, repeat offset, optimal parsing) for the best ratio. *Fast* (byte oriented, optimal parsing) for quicker decrunching.
- **Verification**: every result runs through the real decruncher in a built-in 6502 emulator and is compared byte for byte. The app also shows the decrunch time (PAL) and a memory map.

## Download
See **Releases**: Windows (`.msi` / `-setup.exe`), macOS Apple Silicon or Intel (`.dmg`, unsigned: run `xattr -cr /Applications/C64-Packer.app` once), Linux (`.AppImage`, `_App.tar.gz`, `.deb`, `.rpm`).

## Build
```sh
npm install
npm run tauri build
cargo test -p c64pack-core --release
```
