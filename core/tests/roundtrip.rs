use c64pack_core::decrunch::Lang;
use c64pack_core::pack::*;
use c64pack_core::Mode;

fn rng(seed: &mut u32) -> u8 {
    *seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
    (*seed >> 24) as u8
}

/// Something that looks a bit like a real program: code-ish bytes, text, tables, zeros.
fn fake_program(len: usize, seed: u32) -> Vec<u8> {
    let mut s = seed;
    let mut v = Vec::with_capacity(len);
    let words: [&[u8]; 6] = [b"PRESS FIRE ", b"GAME OVER ", b"SCORE 000000 ", b"HIGHSCORE ", b"LEVEL ", b"\xa9\x00\x8d\x20\xd0"];
    while v.len() < len {
        match rng(&mut s) % 6 {
            0 => v.extend_from_slice(words[(rng(&mut s) % 6) as usize]),
            1 => {
                let n = rng(&mut s) as usize % 40;
                v.extend(std::iter::repeat(0).take(n))
            }
            2 => {
                let n = rng(&mut s) as usize % 30;
                for _ in 0..n {
                    let b = rng(&mut s);
                    v.push(b)
                }
            }
            3 => {
                let k = rng(&mut s) as usize % 16;
                for i in 0..k {
                    v.push((i * 3) as u8)
                }
            }
            4 => {
                if v.len() > 300 {
                    let st = v.len() - 300 + rng(&mut s) as usize;
                    let n = rng(&mut s) as usize % 20 + 3;
                    for i in 0..n {
                        let b = v[st + i];
                        v.push(b)
                    }
                }
            }
            _ => v.extend_from_slice(&[0x20, 0x00, 0xc0, 0x4c, 0x10, 0x08]),
        }
    }
    v.truncate(len);
    v
}

fn roundtrip(data: &[u8]) {
    for m in [Mode::Strong, Mode::Fast] {
        let p = m.compress(data);
        let (d, _) = m.decompress(&p).unwrap();
        assert_eq!(d, data, "mode {:?} len {}", m, data.len());
    }
}

#[test]
fn formats_roundtrip() {
    roundtrip(&[1]);
    roundtrip(&[1, 2]);
    roundtrip(&[0; 3]);
    roundtrip(&[0; 40000]);
    roundtrip(&fake_program(20000, 7));
    let mut s = 99;
    let r: Vec<u8> = (0..30000).map(|_| rng(&mut s)).collect();
    roundtrip(&r);
    let pat: Vec<u8> = (0..60000).map(|i| (i % 7) as u8 ^ (i / 1000) as u8).collect();
    roundtrip(&pat);
}

fn prg(load: u16, body: &[u8]) -> Vec<u8> {
    let mut v = load.to_le_bytes().to_vec();
    v.extend_from_slice(body);
    v
}

fn sys_prg(code: &[u8]) -> Vec<u8> {
    // 10 SYS2064 at $0801, code at $0810
    let mut body = vec![0x0c, 0x08, 0x0a, 0x00, 0x9e, b'2', b'0', b'6', b'4', 0, 0, 0, 0, 0, 0];
    assert_eq!(body.len(), 0x0f);
    body.extend_from_slice(code);
    prg(0x0801, &body)
}

fn check_prg(p: &[u8], start: Start, effect: bool) {
    let effect = if effect { Effect::Border } else { Effect::None };
    check_prg_fx(p, start, effect, "");
}

fn check_prg_fx(p: &[u8], start: Start, effect: Effect, text: &str) {
    for m in [Mode::Strong, Mode::Fast] {
        let o = pack_prg(p, &PrgOptions { mode: m, start, final01: 0x37, effect, text: text.into() }).unwrap_or_else(|e| panic!("{:?}: {}", m, e));
        println!(
            "{:?}: {} -> {} file bytes, decr @{:04X} ({} b), data @{:04X}, cfg {:02X}, {:.2}s {:?}",
            m,
            p.len(),
            o.file.len(),
            o.decr_addr,
            o.decr_len,
            o.data_addr,
            o.mem_cfg,
            o.cycles as f64 / PAL_HZ,
            o.warnings
        );
    }
}

#[test]
fn prg_modes() {
    let info = analyze_prg(&sys_prg(&[0xee, 0x20, 0xd0])).unwrap();
    assert_eq!(info.sys, Some(2064));
    assert!(info.sys_only);
    check_prg(&sys_prg(&fake_program(30000, 1)), Start::Jump(2064), true);
    check_prg(&sys_prg(&fake_program(200, 2)), Start::Jump(2064), false);
    // tiny
    check_prg(&prg(0x1000, &[0x60]), Start::Jump(0x1000), false);
    // random (incompressible)
    let mut s = 5;
    let r: Vec<u8> = (0..20000).map(|_| rng(&mut s)).collect();
    check_prg(&prg(0x0801, &r), Start::Jump(0x0801), true);
    // big program through I/O area
    check_prg(&prg(0x0801, &fake_program(0xe800 - 0x0801, 3)), Start::Jump(0x0900), true);
    // program ending at $ff00
    check_prg(&prg(0x2000, &fake_program(0xff00 - 0x2000, 4)), Start::Jump(0x2000), false);
    // BASIC program
    let mut basic = vec![0x0b, 0x08, 0x0a, 0x00, 0x99, b'"', b'H', b'I', b'"', 0x00];
    basic.extend_from_slice(&[0x00, 0x00]);
    basic.extend(fake_program(5000, 9));
    check_prg(&prg(0x0801, &basic), Start::Basic, true);
    // high load address, low program
    check_prg(&prg(0xc000, &fake_program(4000, 11)), Start::Jump(0xc000), true);
    check_prg(&prg(0x0400, &fake_program(1000, 12)), Start::Jump(0x0400), true);
    // text display
    check_prg_fx(&sys_prg(&fake_program(30000, 1)), Start::Jump(2064), Effect::Text, "LOADING...");
    check_prg_fx(&sys_prg(&fake_program(3000, 1)), Start::Jump(2064), Effect::Border, "IT-Dummkopfen 2026!");
    check_prg_fx(&sys_prg(&fake_program(8000, 5)), Start::Jump(2064), Effect::Both, "PACKED BY C64-PACKER");
    check_prg_fx(&prg(0x0801, &fake_program(0xe800 - 0x0801, 3)), Start::Jump(0x0900), Effect::Both, "BIG ONE");
    check_prg_fx(&prg(0x0801, &fake_program(0xe800 - 0x0801, 3)), Start::Jump(0x0900), Effect::Text, "12345678901234567890");
    check_prg_fx(&prg(0x0400, &fake_program(1000, 12)), Start::Jump(0x0400), Effect::Text, "HALLO");
    assert!(screen_codes("123456789012345678901").is_err());
    assert!(screen_codes("a{b").is_err());
    assert_eq!(screen_codes("A@ 1").unwrap(), vec![1, 0, 32, 49]);
}

#[test]
fn data_mode() {
    let data = fake_program(12000, 21);
    for m in [Mode::Strong, Mode::Fast] {
        for inc in [true, false] {
            let o = pack_data(
                &data,
                &DataOptions { mode: m, target: 0x4000, code_addr: 0xc000, zp: 0xf0, include_bin: inc, source: 0x8000, lang: Lang::De, bin_name: "test.bin".into(), orig_name: "test".into() },
            )
            .unwrap();
            println!("{:?} inc={} {} -> {} code {} {:.2}s", m, inc, data.len(), o.bin.len(), o.code_len, o.cycles as f64 / PAL_HZ);
        }
    }
    let o = pack_data(&data, &DataOptions { mode: Mode::Strong, target: 0x3000, code_addr: 0x1000, zp: 0x02, include_bin: true, source: 0, lang: Lang::En, bin_name: "x.bin".into(), orig_name: "x".into() }).unwrap();
    println!("{}", o.asm);
}
