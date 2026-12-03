// Trilha da MATSEN (propaganda 20 s), SINTETIZADA POR CÓDIGO: piano grave e pad sóbrio, um som de material por acabamento (rolo, spray, pedra, desempenadeira), impacto no logo. Master -14 LUFS.
//   node scripts/trilha-matsen1.mjs
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SR, criarMotor, decode, ff, lufs, writeWav } from "./lib/sintese.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ID = process.argv[2] ?? "matsen1";
const d = JSON.parse(readFileSync(join(raiz, "src", "data", `${ID}.json`), "utf8"));
const c = d.cues;
const DUR = d.duracao;
const N = Math.ceil(DUR * SR);
const TAU = Math.PI * 2;

const { rnd, hz, bus, soma, panG, suave, MUS, SFX, REV_M, REV_S, DLY, pad, grave, bumbo, ruidoF, piano, blip, sino, impacto, whoosh, riser, reverso, braam, freeverb, pingpong } = criarMotor(N);
// =====================================================================
// MÚSICA: Dmaj9 → Bm11 → Gmaj7 → A sus, lenta, com pulso grave suave (80 BPM)
// =====================================================================
const BEAT = 60 / 80;
const acordes = [
  [50, 57, 61, 64, 66, 38], // D maj9
  [47, 54, 57, 61, 64, 35], // Bm11
  [43, 50, 54, 57, 62, 31], // G maj7
  [45, 52, 55, 59, 62, 33], // A sus
];
const T_ABRE = c.toda - 0.2, T_FIM = c.peca + 0.75;
// abertura: só pad e um piano de três notas enquanto o "A" é desenhado
pad([50, 57, 64, 69], 0.0, T_ABRE + 0.6, { att: 1.4, rel: 1.2, g: 0.045, corte: () => 1100, rev: 0.7 });
[[0.2, 69], [0.75, 66], [1.3, 62]].forEach(([t, m]) => piano(t, m, 0.28, { dur: 2.6, pan: -0.2, rev: 0.7 }));
let k = 0;
for (let a = T_ABRE; a < T_FIM - 0.2; a += BEAT * 4, k++) {
  const b = Math.min(a + BEAT * 4, T_FIM);
  const ac = acordes[k % 4];
  pad(ac.slice(0, 5), a - 0.05, b, { att: 0.5, rel: 0.8, g: 0.042, corte: () => 1500, rev: 0.6 });
  grave(ac[5], a, b - 0.05, { g: 0.2, passo: BEAT, dec: 4 });
  piano(a, ac[0], 0.32, { dur: 3, pan: -0.3, rev: 0.55 });
  piano(a + BEAT * 1.5, ac[3] + 12, 0.18, { dur: 2.2, pan: 0.35, rev: 0.6 });
  piano(a + BEAT * 2.5, ac[4] + 12, 0.15, { dur: 2, pan: 0.1, rev: 0.6 });
  for (let t = a, j = 0; t < b - 0.05; t += BEAT, j++) {
    if (a > c.pintura - 1) bumbo(t, { g: j % 2 === 0 ? 0.3 : 0.18, f0: 100, f1: 42, dec: 8, click: 0.05 });
    if (a > c.pintura - 1) ruidoF(t + BEAT / 2, 0.04, { tipo: "hp", f: 9000, g: 0.008, dec: 60, pan: 0.3, att: 0.004 });
  }
}
// fecho: acorde final aberto no logo
const STING = T_FIM;
[38, 45, 50, 54, 57, 61, 64].forEach((m, j) => piano(STING + j * 0.025, m, 0.42 - j * 0.03, { dur: Math.min(3.6, DUR - STING - 0.1), pan: j * 0.18 - 0.5, rev: 0.75 }));
pad([50, 57, 61, 66], STING, DUR, { att: 0.3, rel: 1.4, g: 0.05, corte: () => 1300, rev: 0.8 });

// =====================================================================
// EFEITOS: um som de material por acabamento
// =====================================================================
const rolo = (t0, dur = 0.7, g = 0.05) => ruidoF(t0, dur, { tipo: "bp", f: 900, Q: 0.6, g, dec: 2.2, att: 0.08, alvo: SFX, rev: 0.2, revAlvo: REV_S, varre: (x) => 950 + 450 * Math.sin(x * 14) });
const spray = (t0, dur = 0.6, g = 0.05) => ruidoF(t0, dur, { tipo: "hp", f: 5200, Q: 0.7, g, dec: 3, att: 0.03, alvo: SFX, rev: 0.25, revAlvo: REV_S });
const pedra = (t0, n = 4) => {
  for (let i = 0; i < n; i++) {
    const t = t0 + i * 0.13 + rnd() * 0.03;
    ruidoF(t, 0.08, { tipo: "bp", f: 1400 + rnd() * 900, Q: 3, g: 0.07, dec: 45, alvo: SFX, pan: (rnd() - 0.5) * 0.6, rev: 0.3, revAlvo: REV_S });
    blip(t, 210 + rnd() * 60, 160, { g: 0.06, dur: 0.07, rev: 0.2 });
  }
};
const desemp = (t0, dur = 0.65, g = 0.045) => ruidoF(t0, dur, { tipo: "bp", f: 2600, Q: 1.2, g, dec: 2.5, att: 0.05, alvo: SFX, rev: 0.25, revAlvo: REV_S, varre: (x) => 3200 - 1700 * x });
const fio = (t0) => blip(t0, hz(88), hz(88), { g: 0.012, dur: 0.6, rev: 0.6 });

whoosh(0.15, 1.2, 0.05, -0.4, 0.4); // linha desenha o A
impacto(c.toda - 0.05, 0.22); // ganha volume
reverso(c.toda + 1.0, 0.9, 0.06); // fachadas sobem
const trocas = [c.pintura, c.textura, c.pedras, c.textura2, c.pintura2, c.cimento];
trocas.forEach((tc) => fio(tc - 0.22));
rolo(c.pintura - 0.2, 0.75, 0.05);
spray(c.textura - 0.2, 0.7, 0.045);
pedra(c.pedras - 0.2, 5);
rolo(c.textura2 - 0.2, 0.75, 0.055);
desemp(c.pintura2 - 0.2, 0.6, 0.035);
desemp(c.cimento - 0.2, 0.75, 0.05);
whoosh(c.matsen + 0.3, 0.9, 0.08, -0.6, 0.6); // abre em planta
whoosh(c.ultima + 0.35, 0.9, 0.07, 0.6, -0.6); // fecha
sino(c.ultima + 0.6, [81, 88], { g: 0.018, dur: 1.2 }); // janela acende
impacto(STING, 0.35);

// =====================================================================
// MIX
// =====================================================================
const [dL, dR] = pingpong(DLY, BEAT * 0.75, 0.3);
for (let i = 0; i < N; i++) {
  MUS[0][i] += dL[i] * 0.3;
  MUS[1][i] += dR[i] * 0.3;
}
const rm = freeverb(REV_M, 0.8, 0.3);
const rs = freeverb(REV_S, 0.84, 0.25);
const musica = bus(), efeitos = bus();
for (let i = 0; i < N; i++)
  for (const ch of [0, 1]) {
    musica[ch][i] = MUS[ch][i] + rm[ch][i];
    efeitos[ch][i] = SFX[ch][i] + rs[ch][i];
  }
mkdirSync(join(raiz, "out", "audio"), { recursive: true });
mkdirSync(join(raiz, "public", "mix"), { recursive: true });
writeWav(join(raiz, "out", "audio", `${ID}-musica.wav`), musica);
writeWav(join(raiz, "out", "audio", `${ID}-efeitos.wav`), efeitos);

const vozMp3 = join(raiz, "public", "voz", `${ID}.mp3`);
const temVoz = existsSync(vozMp3) && d.voz !== "estimada";
const voz = bus();
if (temVoz) {
  const vozNorm = join(raiz, "out", "audio", `${ID}-voz.wav`);
  ff(["-i", vozMp3, "-af", "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,loudnorm=I=-16:TP=-2:LRA=7", "-ar", String(SR), "-ac", "2", vozNorm]);
  const [VL, VR] = decode(vozNorm);
  const v0 = Math.round(d.preRoll * SR);
  for (let j = 0; j < VL.length && v0 + j < N; j++) [voz[0][v0 + j], voz[1][v0 + j]] = [VL[j], VR[j]];
}
const MUSICA = 10 ** (Number(process.env.MUSICA_DB ?? (temVoz ? -5 : -1)) / 20);
const EFEITOS = 10 ** (Number(process.env.EFEITOS_DB ?? -1) / 20);
const mix = bus();
let env = 0;
for (let i = 0; i < N; i++) {
  const lvl = Math.max(Math.abs(voz[0][i]), Math.abs(voz[1][i]));
  env += (lvl - env) * (lvl > env ? 1 / (SR * 0.01) : 1 / (SR * 0.35));
  const duck = 1 - 0.85 * Math.min(1, env / 0.02);
  const f = Math.min(1, i / (0.02 * SR)) * Math.min(1, Math.max(0, (N - i) / (1.0 * SR)));
  for (const ch of [0, 1]) mix[ch][i] = (voz[ch][i] + musica[ch][i] * MUSICA * duck * Math.min(1, 0.4 + (0.6 * i) / (0.3 * SR)) + efeitos[ch][i] * EFEITOS) * f;
}
const bruto = join(raiz, "out", "audio", `${ID}-bruto.wav`);
writeWav(bruto, mix);
const final = join(raiz, "public", "mix", `${ID}.wav`);
ff(["-i", bruto, "-af", "highpass=f=32,equalizer=f=180:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-16dB:ratio=2:attack=15:release=220:makeup=1,loudnorm=I=-14:TP=-3.2:LRA=9", "-ar", String(SR), "-ac", "2", "-c:a", "pcm_s16le", final]);
const m = lufs(final);
console.log(`${ID}: ${DUR.toFixed(2)}s · ${m.input_i} LUFS · pico ${m.input_tp} dBTP · ${temVoz ? "com voz" : "SEM VOZ (provisório)"}`);
