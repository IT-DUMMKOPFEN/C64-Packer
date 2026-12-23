#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use c64pack_core::decrunch::Lang;
use c64pack_core::pack::{self, DataOptions, PrgOptions, Region, Start, TextFx, PAL_HZ};
use c64pack_core::Mode;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::State;
use tauri_plugin_dialog::DialogExt;

enum Output {
    Prg { file: Vec<u8>, stem: String },
    Data { bin: Vec<u8>, opts: DataOptions, orig_len: usize, stem: String },
}

#[derive(Default)]
struct AppState {
    last: Mutex<Option<Output>>,
}

#[derive(Serialize)]
struct FileInfo {
    path: String,
    name: String,
    size: usize,
    is_prg: bool,
    load: Option<u16>,
    end: Option<u32>,
    sys: Option<u16>,
    sys_only: bool,
    basic: bool,
}

#[derive(Serialize)]
struct RegionOut {
    start: u32,
    end: u32,
    kind: String,
}

#[derive(Serialize)]
struct Report {
    kind: String,
    orig_size: usize,
    packed_size: usize,
    out_size: usize,
    ratio: f64,
    seconds: f64,
    regions: Vec<RegionOut>,
    warnings: Vec<String>,
    decr_addr: u32,
    decr_len: usize,
    data_addr: u32,
    mem_cfg: u8,
    start: String,
}

#[derive(Deserialize)]
struct PrgArgs {
    path: String,
    mode: String,
    /// "jump" | "basic"
    start_mode: String,
    start_addr: u16,
    final01: u8,
    /// flashing border
    border: bool,
    /// "none" | "blink" | "rainbow" | "random" | "sync"
    text_fx: String,
    text: String,
}

#[derive(Deserialize)]
struct DataArgs {
    path: String,
    mode: String,
    skip_header: bool,
    target: u16,
    code_addr: u16,
    zp: u8,
    include_bin: bool,
    source: u16,
    lang: String,
}

fn mode_of(s: &str) -> Mode {
    if s == "fast" {
        Mode::Fast
    } else {
        Mode::Strong
    }
}

fn lang_of(s: &str) -> Lang {
    if s == "en" {
        Lang::En
    } else {
        Lang::De
    }
}

fn regions(r: &[Region]) -> Vec<RegionOut> {
    r.iter().map(|r| RegionOut { start: r.start, end: r.end, kind: r.kind.to_string() }).collect()
}

fn stem_of(path: &str) -> String {
    Path::new(path).file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_else(|| "packed".into())
}

fn read(path: &str) -> Result<Vec<u8>, String> {
    std::fs::read(path).map_err(|e| format!("Datei kann nicht gelesen werden / cannot read file: {}", e))
}

#[tauri::command]
async fn pick_file(app: tauri::AppHandle, prg: bool) -> Result<Option<String>, String> {
    let mut d = app.dialog().file();
    if prg {
        d = d.add_filter("C64 PRG", &["prg", "PRG", "p00", "P00"]).add_filter("*", &["*"]);
    } else {
        d = d.add_filter("*", &["*"]);
    }
    match d.blocking_pick_file() {
        Some(p) => Ok(Some(p.into_path().map_err(|e| e.to_string())?.to_string_lossy().to_string())),
        None => Ok(None),
    }
}

/// Strip a PC64 .P00 header if present.
fn strip_p00(bytes: Vec<u8>) -> Vec<u8> {
    if bytes.len() > 26 && &bytes[0..8] == b"C64File\0" {
        bytes[26..].to_vec()
    } else {
        bytes
    }
}

#[tauri::command]
async fn load_file(path: String) -> Result<FileInfo, String> {
    let bytes = strip_p00(read(&path)?);
    let name = Path::new(&path).file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
    let lower = name.to_ascii_lowercase();
    let looks_prg = lower.ends_with(".prg") || lower.ends_with(".p00");
    let info = pack::analyze_prg(&bytes).ok();
    Ok(FileInfo {
        path,
        name,
        size: bytes.len(),
        is_prg: looks_prg && info.is_some(),
        load: info.as_ref().map(|i| i.load),
        end: info.as_ref().map(|i| i.end),
        sys: info.as_ref().and_then(|i| i.sys),
        sys_only: info.as_ref().map_or(false, |i| i.sys_only),
        basic: info.as_ref().map_or(false, |i| i.basic),
    })
}

#[tauri::command]
async fn pack_prg(state: State<'_, AppState>, args: PrgArgs) -> Result<Report, String> {
    let bytes = strip_p00(read(&args.path)?);
    let start = if args.start_mode == "basic" { Start::Basic } else { Start::Jump(args.start_addr) };
    let text_fx = match args.text_fx.as_str() {
        "blink" => TextFx::Blink,
        "rainbow" => TextFx::Rainbow,
        "random" => TextFx::Random,
        "sync" => TextFx::Sync,
        _ => TextFx::None,
    };
    let opts = PrgOptions { mode: mode_of(&args.mode), start, final01: args.final01, border: args.border, text_fx, text: args.text.clone() };
    let o = pack::pack_prg(&bytes, &opts)?;
    let orig = bytes.len();
    let rep = Report {
        kind: "prg".into(),
        orig_size: orig,
        packed_size: o.packed_len,
        out_size: o.file.len(),
        ratio: o.file.len() as f64 * 100.0 / orig as f64,
        seconds: o.cycles as f64 / PAL_HZ,
        regions: regions(&o.regions),
        warnings: o.warnings.clone(),
        decr_addr: o.decr_addr,
        decr_len: o.decr_len,
        data_addr: o.data_addr,
        mem_cfg: o.mem_cfg,
        start: match start {
            Start::Basic => "RUN".into(),
            Start::Jump(a) => format!("${:04X}", a),
        },
    };
    *state.last.lock().unwrap() = Some(Output::Prg { file: o.file, stem: stem_of(&args.path) });
    Ok(rep)
}

#[tauri::command]
async fn pack_data(state: State<'_, AppState>, args: DataArgs) -> Result<Report, String> {
    let mut bytes = strip_p00(read(&args.path)?);
    if args.skip_header {
        if bytes.len() < 3 {
            return Err("Datei zu kurz / file too short".into());
        }
        bytes.drain(0..2);
    }
    let stem = stem_of(&args.path);
    let opts = DataOptions {
        mode: mode_of(&args.mode),
        target: args.target,
        code_addr: args.code_addr,
        zp: args.zp,
        include_bin: args.include_bin,
        source: args.source,
        lang: lang_of(&args.lang),
        bin_name: format!("{}.bin", stem),
        orig_name: Path::new(&args.path).file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default(),
    };
    let o = pack::pack_data(&bytes, &opts)?;
    let rep = Report {
        kind: "data".into(),
        orig_size: o.orig_len,
        packed_size: o.bin.len(),
        out_size: o.bin.len(),
        ratio: o.bin.len() as f64 * 100.0 / o.orig_len as f64,
        seconds: o.cycles as f64 / PAL_HZ,
        regions: regions(&o.regions),
        warnings: o.warnings.clone(),
        decr_addr: args.code_addr as u32,
        decr_len: o.code_len,
        data_addr: o.regions.get(1).map_or(0, |r| r.start),
        mem_cfg: 0,
        start: format!("${:04X}", args.target),
    };
    *state.last.lock().unwrap() = Some(Output::Data { bin: o.bin, opts, orig_len: o.orig_len, stem });
    Ok(rep)
}

fn write(path: &Path, data: &[u8]) -> Result<(), String> {
    std::fs::write(path, data).map_err(|e| format!("Speichern fehlgeschlagen / saving failed: {} ({})", e, path.display()))
}

#[tauri::command]
async fn save_result(app: tauri::AppHandle, state: State<'_, AppState>, lang: String) -> Result<Option<Vec<String>>, String> {
    let guard = state.last.lock().unwrap();
    let out = guard.as_ref().ok_or("Noch nichts gepackt / nothing packed yet")?;
    match out {
        Output::Prg { file, stem } => {
            let p = app.dialog().file().set_file_name(format!("{}-packed.prg", stem)).add_filter("C64 PRG", &["prg"]).blocking_save_file();
            let Some(p) = p else { return Ok(None) };
            let mut path: PathBuf = p.into_path().map_err(|e| e.to_string())?;
            if path.extension().is_none() {
                path.set_extension("prg");
            }
            write(&path, file)?;
            Ok(Some(vec![path.to_string_lossy().to_string()]))
        }
        Output::Data { bin, opts, orig_len, stem } => {
            let p = app.dialog().file().set_file_name(format!("{}.bin", stem)).add_filter("BIN", &["bin"]).blocking_save_file();
            let Some(p) = p else { return Ok(None) };
            let mut bin_path: PathBuf = p.into_path().map_err(|e| e.to_string())?;
            if bin_path.extension().is_none() {
                bin_path.set_extension("bin");
            }
            let bin_stem = bin_path.file_stem().map(|s| s.to_string_lossy().to_string()).unwrap_or_else(|| stem.clone());
            let mut o = opts.clone();
            o.lang = lang_of(&lang);
            o.bin_name = bin_path.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
            let asm = pack::data_asm(&o, *orig_len, bin.len());
            let asm_name = if o.lang == Lang::De { format!("{}_entpacker.asm", bin_stem) } else { format!("{}_decrunch.asm", bin_stem) };
            let asm_path = bin_path.with_file_name(asm_name);
            write(&bin_path, bin)?;
            write(&asm_path, asm.as_bytes())?;
            Ok(Some(vec![bin_path.to_string_lossy().to_string(), asm_path.to_string_lossy().to_string()]))
        }
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![pick_file, load_file, pack_prg, pack_data, save_result])
        .run(tauri::generate_context!())
        .expect("error while running C64-Packer");
}
