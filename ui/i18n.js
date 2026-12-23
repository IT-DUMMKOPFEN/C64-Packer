// Texts in German and English
const I18N = {
  de: {
    help: "Hilfe", info: "Info",
    tab_prg: "Programm packen", tab_data: "Daten packen",
    drop_prg: "C64-Programm (.prg) hierher ziehen",
    drop_data: "Beliebige Datei (Daten) hierher ziehen",
    open: "Datei öffnen …",
    mode: "Packmodus", mode_strong: "Stark", mode_fast: "Schnell",
    mode_strong_hint: "beste Packrate, entpackt etwas langsamer",
    mode_fast_hint: "etwas größer, entpackt deutlich schneller",
    start: "Start nach dem Entpacken", start_jump: "Sprung (JMP)", start_basic: "BASIC RUN",
    start_auto_sys: "automatisch erkannt: SYS {a}",
    start_auto_basic: "automatisch erkannt: BASIC-Programm",
    start_auto_load: "Startadresse = Ladeadresse (bitte prüfen)",
    final01: "Speicher-Konfiguration ($01)", final01_hint: "$37 = normal (BASIC + Kernal an)",
    border_fx: "Rahmen beim Entpacken", off: "aus", border_on: "blinkt",
    text_fx: "Text-Effekt", tfx_none: "keiner", tfx_blink: "blinkt", tfx_rainbow: "Regenbogen", tfx_random: "Zufallsfarben", tfx_sync: "wie Rahmen",
    tfx_sync_hint: "Textfarbe läuft mit dem Rahmen mit (Rahmen blinkt dabei immer)",
    text: "Text unten rechts", text_hint: "wird beim Entpacken angezeigt (optional, max. 20 Zeichen)", text_placeholder: "z. B. LOADING...",
    text_needed: "Für den Text-Effekt bitte einen Text eingeben.", text_bad: "Diese Zeichen gibt es auf dem C64 nicht: {c}",
    target: "Ziel (ZIEL)", target_hint: "hierhin wird entpackt (im .asm änderbar)",
    code_addr: "Adresse Entpacker", zp: "Zeropage ab", zp_hint: "braucht 11 Bytes",
    include: "Daten im .asm einbinden", include_hint: "!binary direkt hinter dem Entpacker",
    source: "Adresse der .bin (QUELLE)",
    skip: "Ladeadresse überspringen", skip_hint: "erste 2 Bytes weglassen (bei .prg)",
    pack: "Packen", save: "Speichern …",
    ready: "Bereit.", packing: "Packe … (optimales Parsing, bitte kurz warten)",
    packed_ok: "Fertig gepackt und im 6502-Emulator geprüft ✓",
    saved: "Gespeichert: {p}", loaded: "Geladen: {n}",
    no_file: "Bitte zuerst eine Datei laden.",
    bad_hex: "Ungültige Adresse: {v}",
    fi_size: "Größe", fi_load: "Ladeadresse", fi_end: "Ende", fi_bytes: "Bytes",
    fi_basic: "BASIC", fi_sys: "SYS",
    st_orig: "Original", st_packed: "Gepackt", st_file: "Ausgabe", st_ratio: "Packrate",
    st_time: "Entpackzeit (PAL)", st_decr: "Entpacker", st_data: "Gepackte Daten liegen bei",
    st_cfg: "$01 beim Entpacken", st_start: "Start", st_verified: "Prüfung", st_ok: "OK – Byte für Byte identisch",
    st_target: "Ziel", st_code: "Entpacker-Code",
    lg_orig: "Programm / Ziel", lg_packed: "gepackte Daten", lg_decr: "Entpacker", lg_file: "Datei beim Laden",
    lg_io: "I/O", lg_rom: "ROM",
    bytes: "Bytes", sec: "s",
    help_html: `
<h2>Hilfe</h2>
<h3>Programm packen</h3>
<p>Ziehe eine C64-Programmdatei (<code>.prg</code>, auch <code>.p00</code>) in das Fenster oder klicke auf <b>Datei öffnen</b>.
C64-Packer erkennt Ladeadresse und Startart automatisch:</p>
<ul>
<li><b>Sprung (JMP)</b>: Steht im Programm nur eine BASIC-Zeile wie <code>10 SYS 2064</code>, wird diese Adresse übernommen. Du kannst sie jederzeit ändern.</li>
<li><b>BASIC RUN</b>: Reine BASIC-Programme (ab $0801) werden nach dem Entpacken mit <code>RUN</code> gestartet.</li>
</ul>
<p>Nach <b>Packen</b> und <b>Speichern</b> entsteht eine neue <code>.prg</code>. Auf dem C64 einfach laden und mit <code>RUN</code> starten:
das Programm wird entpackt und danach automatisch gestartet.</p>
<p><b>Speicher-Konfiguration ($01)</b> ist der Wert, der vor dem Sprung ins Programm gesetzt wird ($37 = normal).
Während des Entpackens sind die ROMs ausgeschaltet, deshalb kann der ganze Speicher bis $FFFF benutzt werden – auch unter dem I/O-Bereich.</p>
<p><b>Text unten rechts</b>: Ein eigener Text (max. 20 Zeichen, z. B. <code>LOADING...</code>) erscheint beim Entpacken unten rechts auf dem Bildschirm.
Erlaubt sind Buchstaben, Ziffern, Leerzeichen und <code>!"#$%&amp;'()*+,-./:;&lt;=&gt;?@[]</code>. Kleinbuchstaben werden groß angezeigt.</p>
<p><b>Rahmen beim Entpacken</b>: <b>blinkt</b> zeigt den bekannten bunten Rahmen.</p>
<p><b>Text-Effekt</b> (braucht einen Text):</p>
<ul>
<li><b>blinkt</b> – der Text schaltet zwischen normal und invers um</li>
<li><b>Regenbogen</b> – ein Farbverlauf läuft durch den Text</li>
<li><b>Zufallsfarben</b> – jeder Buchstabe bekommt immer wieder eine neue Farbe</li>
<li><b>wie Rahmen</b> – die Textfarbe läuft synchron mit den Rahmenfarben (der Rahmen blinkt dabei immer)</li>
</ul>
<p>Alle Effekte funktionieren auch, wenn das Programm $D000–$DFFF belegt. Nach dem Entpacken bekommen Rahmen und Text wieder ihre normale Farbe.
Benutzt das Programm selbst den Bildschirmspeicher ($0400–$07E7), wird der Text weggelassen.</p>

<h3>Daten packen</h3>
<p>Hier packst du beliebige Datenblöcke (Grafik, Level, Musik …). Beim Speichern entstehen zwei Dateien:</p>
<ul>
<li><code>name.bin</code> – die gepackten Daten</li>
<li><code>name_entpacker.asm</code> – der Entpacker als ACME-Quelltext</li>
</ul>
<p>Oben im <code>.asm</code> stehen die Einstellungen: <code>ZIEL</code> (wohin entpackt wird), <code>DC_ZP</code> (11 freie Zeropage-Bytes) und die Adresse des Entpackers.
Du kannst sie dort jederzeit ändern. Aufruf im eigenen Programm:</p>
<pre>        jsr entpacken      ; entpackt nach ZIEL</pre>
<p>Für mehrere Blöcke mit einer Routine:</p>
<pre>        lda #&lt;level2
        sta dc_src
        lda #&gt;level2
        sta dc_src+1
        lda #&lt;$6000
        sta dc_dst
        lda #&gt;$6000
        sta dc_dst+1
        jsr dc_decrunch</pre>
<p>Assemblieren z. B. mit <code>acme -f cbm -o test.prg name_entpacker.asm</code>.
Ist <b>Daten im .asm einbinden</b> aus, liegt die .bin an der Adresse <code>QUELLE</code>, die du selbst lädst.</p>

<h3>Packmodi</h3>
<p><b>Stark</b> sucht die bestmögliche Zerlegung der Daten (optimal parsing) und speichert sie als Bitstrom – beste Packrate.
<b>Schnell</b> arbeitet byteweise: etwas größer, aber deutlich schneller entpackt, gut für Nachladen im Spiel.</p>

<h3>Prüfung</h3>
<p>Jedes Ergebnis wird in einem eingebauten 6502-Emulator mit dem echten Entpacker getestet und Byte für Byte mit dem Original verglichen.
Nur wenn alles stimmt, kann gespeichert werden. Die Entpackzeit wird für einen PAL-C64 berechnet.</p>

<h3>Speicherkarte</h3>
<p>Die Leiste zeigt den C64-Speicher von $0000 bis $FFFF: wo das Programm landet, wo die gepackten Daten liegen und wo der Entpacker arbeitet.</p>`,
    info_html: `
<div class="about">
<img src="logo.png" alt="" class="about-logo">
<h2>C64-Packer <span class="v">0.4</span></h2>
<p>Packt C64-Programme zu selbststartenden PRG-Dateien und Datenblöcke zu .bin-Dateien mit ACME-Entpacker.</p>
<p><b>Done by IT-DUMMKOPFEN</b></p>
<p>Lizenz: MIT<br>Quelltext: github.com/IT-DUMMKOPFEN/C64-Packer</p>
<h3>Verwendete Software</h3>
<p>Tauri (MIT / Apache-2.0), serde (MIT / Apache-2.0).<br>
Packformate, Entpacker, Assembler und 6502-Emulator sind eigene Entwicklungen von C64-Packer.</p>
</div>`
  },
  en: {
    help: "Help", info: "Info",
    tab_prg: "Pack program", tab_data: "Pack data",
    drop_prg: "Drop a C64 program (.prg) here",
    drop_data: "Drop any file (data) here",
    open: "Open file …",
    mode: "Mode", mode_strong: "Strong", mode_fast: "Fast",
    mode_strong_hint: "best ratio, decrunches a bit slower",
    mode_fast_hint: "a bit larger, decrunches much faster",
    start: "Start after decrunching", start_jump: "Jump (JMP)", start_basic: "BASIC RUN",
    start_auto_sys: "detected automatically: SYS {a}",
    start_auto_basic: "detected automatically: BASIC program",
    start_auto_load: "start address = load address (please check)",
    final01: "Memory configuration ($01)", final01_hint: "$37 = normal (BASIC + Kernal on)",
    border_fx: "Border while decrunching", off: "off", border_on: "flashing",
    text_fx: "Text effect", tfx_none: "none", tfx_blink: "flashing", tfx_rainbow: "rainbow", tfx_random: "random colours", tfx_sync: "like border",
    tfx_sync_hint: "text colour follows the border (the border always flashes)",
    text: "Text bottom right", text_hint: "shown while decrunching (optional, max. 20 characters)", text_placeholder: "e.g. LOADING...",
    text_needed: "Please enter a text for the text effect.", text_bad: "These characters do not exist on the C64: {c}",
    target: "Target (ZIEL)", target_hint: "unpacked to this address (can be changed in the .asm)",
    code_addr: "Decruncher address", zp: "Zero page from", zp_hint: "needs 11 bytes",
    include: "Include data in the .asm", include_hint: "!binary right after the decruncher",
    source: "Address of the .bin (QUELLE)",
    skip: "Skip load address", skip_hint: "drop the first 2 bytes (for .prg)",
    pack: "Pack", save: "Save …",
    ready: "Ready.", packing: "Packing … (optimal parsing, please wait)",
    packed_ok: "Packed and verified in the 6502 emulator ✓",
    saved: "Saved: {p}", loaded: "Loaded: {n}",
    no_file: "Please load a file first.",
    bad_hex: "Invalid address: {v}",
    fi_size: "Size", fi_load: "Load address", fi_end: "End", fi_bytes: "bytes",
    fi_basic: "BASIC", fi_sys: "SYS",
    st_orig: "Original", st_packed: "Packed", st_file: "Output", st_ratio: "Ratio",
    st_time: "Decrunch time (PAL)", st_decr: "Decruncher", st_data: "Packed data at",
    st_cfg: "$01 while decrunching", st_start: "Start", st_verified: "Verification", st_ok: "OK – identical byte for byte",
    st_target: "Target", st_code: "Decruncher code",
    lg_orig: "program / target", lg_packed: "packed data", lg_decr: "decruncher", lg_file: "file when loaded",
    lg_io: "I/O", lg_rom: "ROM",
    bytes: "bytes", sec: "s",
    help_html: `
<h2>Help</h2>
<h3>Pack program</h3>
<p>Drop a C64 program file (<code>.prg</code>, also <code>.p00</code>) into the window or click <b>Open file</b>.
C64-Packer detects the load address and how to start the program:</p>
<ul>
<li><b>Jump (JMP)</b>: if the program only has a BASIC line like <code>10 SYS 2064</code>, that address is used. You can change it at any time.</li>
<li><b>BASIC RUN</b>: plain BASIC programs (at $0801) are started with <code>RUN</code> after decrunching.</li>
</ul>
<p>After <b>Pack</b> and <b>Save</b> you get a new <code>.prg</code>. On the C64 just load it and type <code>RUN</code>:
the program is decrunched and then started automatically.</p>
<p><b>Memory configuration ($01)</b> is the value set before jumping into the program ($37 = normal).
The ROMs are switched off while decrunching, so all memory up to $FFFF can be used – even under the I/O area.</p>
<p><b>Text bottom right</b>: your own text (max. 20 characters, e.g. <code>LOADING...</code>) appears at the bottom right of the screen while decrunching.
Allowed are letters, digits, space and <code>!"#$%&amp;'()*+,-./:;&lt;=&gt;?@[]</code>. Lower case is shown as upper case.</p>
<p><b>Border while decrunching</b>: <b>flashing</b> shows the well-known colourful border.</p>
<p><b>Text effect</b> (needs a text):</p>
<ul>
<li><b>flashing</b> – the text switches between normal and reverse</li>
<li><b>rainbow</b> – a colour gradient runs through the text</li>
<li><b>random colours</b> – every character keeps getting a new colour</li>
<li><b>like border</b> – the text colour follows the border colours (the border always flashes)</li>
</ul>
<p>All effects also work when the program uses $D000–$DFFF. After decrunching, border and text get their normal colours back.
If the program itself uses screen memory ($0400–$07E7), the text is left out.</p>

<h3>Pack data</h3>
<p>Pack any data block (graphics, levels, music …). Saving creates two files:</p>
<ul>
<li><code>name.bin</code> – the packed data</li>
<li><code>name_decrunch.asm</code> – the decruncher as ACME source</li>
</ul>
<p>The settings are at the top of the <code>.asm</code>: <code>ZIEL</code> (target address), <code>DC_ZP</code> (11 free zero page bytes) and the decruncher address.
Change them there whenever you like. Call it from your program:</p>
<pre>        jsr entpacken      ; unpacks to ZIEL</pre>
<p>For several blocks with one routine:</p>
<pre>        lda #&lt;level2
        sta dc_src
        lda #&gt;level2
        sta dc_src+1
        lda #&lt;$6000
        sta dc_dst
        lda #&gt;$6000
        sta dc_dst+1
        jsr dc_decrunch</pre>
<p>Assemble e.g. with <code>acme -f cbm -o test.prg name_decrunch.asm</code>.
If <b>Include data in the .asm</b> is off, the .bin is expected at the address <code>QUELLE</code>, which you load yourself.</p>

<h3>Modes</h3>
<p><b>Strong</b> searches the best possible split of the data (optimal parsing) and stores it as a bit stream – best ratio.
<b>Fast</b> is byte oriented: a bit larger but much faster to decrunch, good for loading levels in a game.</p>

<h3>Verification</h3>
<p>Every result is tested with the real decruncher in a built-in 6502 emulator and compared byte for byte with the original.
You can only save when everything matches. The decrunch time is calculated for a PAL C64.</p>

<h3>Memory map</h3>
<p>The bar shows the C64 memory from $0000 to $FFFF: where the program ends up, where the packed data is and where the decruncher runs.</p>`,
    info_html: `
<div class="about">
<img src="logo.png" alt="" class="about-logo">
<h2>C64-Packer <span class="v">0.4</span></h2>
<p>Packs C64 programs into self-starting PRG files and data blocks into .bin files with an ACME decruncher.</p>
<p><b>Done by IT-DUMMKOPFEN</b></p>
<p>License: MIT<br>Source: github.com/IT-DUMMKOPFEN/C64-Packer</p>
<h3>Software used</h3>
<p>Tauri (MIT / Apache-2.0), serde (MIT / Apache-2.0).<br>
The pack formats, decrunchers, assembler and 6502 emulator are C64-Packer's own work.</p>
</div>`
  }
};
