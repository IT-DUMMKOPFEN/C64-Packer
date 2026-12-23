"use strict";

const T = window.__TAURI__;
const invoke = (cmd, args) => T.core.invoke(cmd, args);
const $ = (id) => document.getElementById(id);

const state = {
  lang: localStorage.getItem("c64packer.lang") || "de",
  tab: "prg",
  file: null,        // FileInfo from Rust
  packed: false,
  lastReport: null,
};

// ------------------------------------------------------------------ i18n
function t(key, vars) {
  let s = (I18N[state.lang] && I18N[state.lang][key]) || I18N.de[key] || key;
  if (vars) for (const k in vars) s = s.replace("{" + k + "}", vars[k]);
  return s;
}

/** Messages from Rust are "Deutsch / English" */
function msg(m) {
  m = String(m);
  const i = m.indexOf(" / ");
  if (i < 0) return m;
  const de = m.slice(0, i);
  let en = m.slice(i + 3);
  // keep a trailing detail like " (…)" for both
  return state.lang === "de" ? de + (en.match(/\s\(.*\)$/) ? en.match(/\s\(.*\)$/)[0] : "") : en;
}

function applyLang() {
  document.documentElement.lang = state.lang;
  $("btn-lang").textContent = state.lang === "de" ? "EN" : "DE";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  $("drop-text").textContent = t(state.tab === "prg" ? "drop_prg" : "drop_data");
  $("text").placeholder = t("text_placeholder");
  updateModeHint();
  updateStartHint();
  updateFxHint();
  if (state.file) showFileInfo();
  if (state.lastReport) showReport(state.lastReport);
}

// ------------------------------------------------------------------ helpers
function hex4(v) { return "$" + (v >>> 0).toString(16).toUpperCase().padStart(4, "0"); }
function hex2(v) { return "$" + (v >>> 0).toString(16).toUpperCase().padStart(2, "0"); }
function fmt(n) { return n.toLocaleString(state.lang === "de" ? "de-DE" : "en-US"); }

/** "$C000", "c000", "0xC000" or "49152" -> number */
function parseAddr(s, max) {
  s = String(s).trim();
  let v;
  if (/^\$[0-9a-f]+$/i.test(s)) v = parseInt(s.slice(1), 16);
  else if (/^0x[0-9a-f]+$/i.test(s)) v = parseInt(s.slice(2), 16);
  else if (/^[0-9]+$/.test(s)) v = parseInt(s, 10);
  else if (/^[0-9a-f]+$/i.test(s)) v = parseInt(s, 16);
  else return null;
  if (isNaN(v) || v < 0 || v > max) return null;
  return v;
}

function readHex(id, max) {
  const el = $(id);
  const v = parseAddr(el.value, max);
  el.classList.toggle("bad", v === null);
  if (v === null) throw new Error(t("bad_hex", { v: el.value }));
  return v;
}

function setStatus(text, kind) {
  const f = $("status");
  f.textContent = text;
  f.className = kind || "";
}

function seg(id) {
  const on = document.querySelector(`#${id} button.on`);
  return on ? on.dataset.v : null;
}

function setSeg(id, v) {
  document.querySelectorAll(`#${id} button`).forEach((b) => b.classList.toggle("on", b.dataset.v === v));
}

function invalidate() {
  state.packed = false;
  state.lastReport = null;
  $("btn-save").disabled = true;
  $("result").classList.add("hidden");
}

// ------------------------------------------------------------------ UI updates
function updateFxHint() {
  const f = seg("text-fx");
  $("tfx-hint").textContent = f === "sync" ? t("tfx_sync_hint") : "";
}

function updateModeHint() {
  $("mode-hint").textContent = t(seg("mode") === "fast" ? "mode_fast_hint" : "mode_strong_hint");
}

function updateStartHint() {
  const f = state.file;
  const basic = seg("start-mode") === "basic";
  $("start-addr").disabled = basic;
  $("final01").disabled = basic;
  let h = "";
  if (f && f.load !== null) {
    if (f.sys_only && f.sys !== null) h = t("start_auto_sys", { a: f.sys + " (" + hex4(f.sys) + ")" });
    else if (f.basic) h = t("start_auto_basic");
    else h = t("start_auto_load");
  }
  $("start-hint").textContent = h;
}

function showFileInfo() {
  const f = state.file;
  const box = $("file-info");
  box.classList.remove("hidden");
  let rows = `<div class="name">${escapeHtml(f.name)}</div>`;
  rows += `<span class="k">${t("fi_size")}</span><span>${fmt(f.size)} ${t("fi_bytes")}</span>`;
  if (f.load !== null && (state.tab === "prg" || f.is_prg)) {
    rows += `<span class="k">${t("fi_load")}</span><span>${hex4(f.load)}</span>`;
    rows += `<span class="k">${t("fi_end")}</span><span>${hex4(f.end - 1)}</span>`;
    if (f.basic) rows += `<span class="k">${t("fi_basic")}</span><span>✓</span>`;
    if (f.sys !== null) rows += `<span class="k">${t("fi_sys")}</span><span>${f.sys} (${hex4(f.sys)})</span>`;
  }
  box.innerHTML = rows;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function switchTab(tab) {
  state.tab = tab;
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $("opts-prg").classList.toggle("hidden", tab !== "prg");
  $("opts-data").classList.toggle("hidden", tab !== "data");
  $("drop-text").textContent = t(tab === "prg" ? "drop_prg" : "drop_data");
  if (state.file) showFileInfo();
  invalidate();
  updateButtons();
}

function updateButtons() {
  let can = !!state.file;
  if (state.tab === "prg" && state.file && state.file.load === null) can = false;
  $("btn-pack").disabled = !can;
}

// ------------------------------------------------------------------ files
async function loadPath(path) {
  try {
    const info = await invoke("load_file", { path });
    state.file = info;
    invalidate();
    showFileInfo();
    // defaults from analysis
    if (info.load !== null) {
      if (info.sys_only && info.sys !== null) {
        setSeg("start-mode", "jump");
        $("start-addr").value = hex4(info.sys);
      } else if (info.basic) {
        setSeg("start-mode", "basic");
        $("start-addr").value = hex4(info.load);
      } else {
        setSeg("start-mode", "jump");
        $("start-addr").value = hex4(info.load);
      }
    }
    $("skip-header").checked = info.is_prg;
    updateStartHint();
    updateButtons();
    setStatus(t("loaded", { n: info.name }));
  } catch (e) {
    setStatus(msg(e), "err");
  }
}

async function openDialog() {
  try {
    const p = await invoke("pick_file", { prg: state.tab === "prg" });
    if (p) await loadPath(p);
  } catch (e) {
    setStatus(msg(e), "err");
  }
}

// ------------------------------------------------------------------ text
const TEXT_OK = /^[A-Za-z0-9 !"#$%&'()*+,\-./:;<=>?@\[\]£ÄÖÜäöü]*$/;

function textBadChars(v) {
  return [...new Set([...v].filter((c) => !TEXT_OK.test(c)))].join(" ");
}

function updateTextCount() {
  const el = $("text");
  const v = el.value;
  $("text-count").textContent = `${v.length}/20`;
  el.classList.toggle("bad", textBadChars(v) !== "");
}

/** validate the text field, returns the text */
function checkText() {
  const v = $("text").value.replace(/\s+$/, "");
  const bad = textBadChars(v);
  if (bad) { $("text").classList.add("bad"); throw new Error(t("text_bad", { c: bad })); }
  if (seg("text-fx") !== "none" && v === "") { $("text").classList.add("bad"); throw new Error(t("text_needed")); }
  return v;
}

// ------------------------------------------------------------------ pack / save
async function doPack() {
  if (!state.file) { setStatus(t("no_file"), "err"); return; }
  let report;
  try {
    $("btn-pack").disabled = true;
    $("btn-save").disabled = true;
    setStatus(t("packing"));
    await new Promise((r) => setTimeout(r, 30));
    if (state.tab === "prg") {
      const startMode = seg("start-mode");
      const args = {
        path: state.file.path,
        mode: seg("mode"),
        start_mode: startMode,
        start_addr: startMode === "basic" ? 0 : readHex("start-addr", 0xffff),
        final01: startMode === "basic" ? 0x37 : readHex("final01", 0xff),
        border: seg("border") === "on",
        text_fx: seg("text-fx"),
        text: checkText(),
      };
      report = await invoke("pack_prg", { args });
    } else {
      const include = $("include-bin").checked;
      const args = {
        path: state.file.path,
        mode: seg("mode"),
        skip_header: $("skip-header").checked,
        target: readHex("target", 0xffff),
        code_addr: readHex("code-addr", 0xffff),
        zp: readHex("zp", 0xff),
        include_bin: include,
        source: include ? 0 : readHex("source", 0xffff),
        lang: state.lang,
      };
      report = await invoke("pack_data", { args });
    }
    state.packed = true;
    state.lastReport = report;
    showReport(report);
    $("btn-save").disabled = false;
    setStatus(t("packed_ok"), "ok");
  } catch (e) {
    invalidate();
    setStatus(msg(e && e.message ? e.message : e), "err");
  } finally {
    updateButtons();
  }
}

async function doSave() {
  try {
    const paths = await invoke("save_result", { lang: state.lang });
    if (paths && paths.length) setStatus(t("saved", { p: paths.join(", ") }), "ok");
  } catch (e) {
    setStatus(msg(e), "err");
  }
}

function stat(k, v, cls) {
  return `<div class="stat ${cls || ""}"><div class="k">${k}</div><div class="v">${v}</div></div>`;
}

function showReport(r) {
  const s = [];
  s.push(stat(t("st_orig"), `${fmt(r.orig_size)} ${t("bytes")}`));
  if (r.kind === "prg") {
    s.push(stat(t("st_file"), `${fmt(r.out_size)} ${t("bytes")}`));
    s.push(stat(t("st_ratio"), `${r.ratio.toFixed(1)} %`));
    s.push(stat(t("st_time"), `${r.seconds.toFixed(2)} ${t("sec")}`));
    s.push(stat(t("st_decr"), `${hex4(r.decr_addr)} (${r.decr_len} ${t("bytes")})`));
    s.push(stat(t("st_data"), hex4(r.data_addr)));
    s.push(stat(t("st_cfg"), hex2(r.mem_cfg)));
    s.push(stat(t("st_start"), r.start));
  } else {
    s.push(stat(t("st_packed"), `${fmt(r.packed_size)} ${t("bytes")}`));
    s.push(stat(t("st_ratio"), `${r.ratio.toFixed(1)} %`));
    s.push(stat(t("st_time"), `${r.seconds.toFixed(2)} ${t("sec")}`));
    s.push(stat(t("st_target"), r.start));
    s.push(stat(t("st_code"), `${hex4(r.decr_addr)} (${r.decr_len} ${t("bytes")})`));
  }
  s.push(stat(t("st_verified"), t("st_ok"), "good"));
  $("stats").innerHTML = s.join("");

  // memory map
  const map = $("map");
  const pct = (a) => (a / 65536 * 100).toFixed(3) + "%";
  let html = "";
  for (const [a, b, lbl] of [[0xa000, 0xc000, "BASIC ROM"], [0xd000, 0xe000, "I/O"], [0xe000, 0x10000, "KERNAL"]]) {
    html += `<div class="band" style="left:${pct(a)};width:${pct(b - a)}"><span>${lbl}</span></div>`;
  }
  for (const reg of r.regions) {
    const title = `${reg.kind}: ${hex4(reg.start)}-${hex4(reg.end - 1)}`;
    html += `<div class="reg ${reg.kind}" title="${title}" style="left:${pct(reg.start)};width:${pct(reg.end - reg.start)}"></div>`;
  }
  map.innerHTML = html;
  const kinds = [["orig", "lg_orig"], ["packed", "lg_packed"], ["decr", "lg_decr"]];
  if (r.kind === "prg") kinds.push(["file", "lg_file"]);
  $("legend").innerHTML = kinds.map(([k, l]) => `<span><i style="background:var(--${k})"></i>${t(l)}</span>`).join("");
  $("warnings").innerHTML = (r.warnings || []).map((w) => `<li>${escapeHtml(msg(w))}</li>`).join("");
  $("result").classList.remove("hidden");
}

// ------------------------------------------------------------------ modal
function openModal(html) {
  $("modal-body").innerHTML = html;
  $("modal").classList.remove("hidden");
}
function closeModal() { $("modal").classList.add("hidden"); }

// ------------------------------------------------------------------ wiring
function wire() {
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  document.querySelectorAll(".seg").forEach((g) => {
    g.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      setSeg(g.id, b.dataset.v);
      invalidate();
      updateModeHint();
      updateStartHint();
      updateFxHint();
    }));
  });
  document.querySelectorAll("input").forEach((i) => i.addEventListener("input", () => { i.classList.remove("bad"); invalidate(); }));
  $("text").addEventListener("input", updateTextCount);
  $("include-bin").addEventListener("change", () => $("row-source").classList.toggle("hidden", $("include-bin").checked));
  $("btn-open").addEventListener("click", openDialog);
  $("btn-pack").addEventListener("click", doPack);
  $("btn-save").addEventListener("click", doSave);
  $("btn-help").addEventListener("click", () => openModal(t("help_html")));
  $("btn-info").addEventListener("click", () => openModal(t("info_html")));
  $("modal-close").addEventListener("click", closeModal);
  $("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  $("btn-lang").addEventListener("click", () => {
    state.lang = state.lang === "de" ? "en" : "de";
    localStorage.setItem("c64packer.lang", state.lang);
    applyLang();
  });

  // drag & drop (Tauri delivers file paths)
  const drop = $("drop");
  const onDrag = (ev) => {
    const p = ev.payload || {};
    if (p.type === "over" || p.type === "enter") drop.classList.add("over");
    else if (p.type === "leave") drop.classList.remove("over");
    else if (p.type === "drop") {
      drop.classList.remove("over");
      if (p.paths && p.paths.length) loadPath(p.paths[0]);
    }
  };
  try {
    T.webview.getCurrentWebview().onDragDropEvent(onDrag);
  } catch (e) {
    T.event.listen("tauri://drag-drop", (ev) => onDrag({ payload: { type: "drop", paths: ev.payload.paths } }));
    T.event.listen("tauri://drag-enter", () => drop.classList.add("over"));
    T.event.listen("tauri://drag-leave", () => drop.classList.remove("over"));
  }
}

wire();
applyLang();
