import { Environment, Lightformer, Line, MeshReflectorMaterial, useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { ThreeCanvas } from "@remotion/three";
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Img, staticFile } from "remotion";
import * as THREE from "three";
import { H, W } from "../brand";
import { clamp01, ease, lerp, p, useT, useTimeline } from "../lib/time";
import { Grain } from "../lib/ui";

// MATSEN Empreendimentos & Pinturas · propaganda 20 s (Tarefa A) · "A casa que se acaba sozinha".
// A casa É o símbolo da marca: uma casa em "A" cuja fachada repete as proporções exatas do logo (medidas do
// arquivo oficial do kit). Ela recebe os seis acabamentos na ordem da marca, se desdobra em planta e se fecha
// virando o símbolo. Cores só da paleta: Ouro #B8955A · Preto #121212 · Claro #EFEAE2 · Areia #CFC4B0 · Grafite #4A4540.
// Nada de números, partículas, reflexo de lente, degradê dourado ou pincel voando (regras da marca).

const OURO = "#B8955A";
const PRETO = "#121212";
const CLARO = "#EFEAE2";
const AREIA = "#CFC4B0";
const MONT = "MontserratMatsen";

type V2 = [number, number];
type V3 = [number, number, number];

/* ------------------------------------------------------------------ geometria do símbolo (1 unidade = 1 m) */
// Medido no símbolo oficial (PDF p.9, vetorizado): ápice, canto externo de baixo, canto interno de baixo, ápice interno.
const AP: V2 = [0, 3.392];
const OB: V2 = [-1.304, 0.096];
const IB: V2 = [-1.062, 0];
const IA: V2 = [0, 2.682];
const QX: V2 = [-0.281, 0.28]; // janela quadrada (x)
const QY: V2 = [1.014, 1.575]; // janela quadrada (y)
const D = 3.0; // profundidade da casa
const ZF = D / 2 - 0.2; // fachada recuada
const FY = 0.75; // a casa flutua

const meiaExterna = (y: number) => (1.304 * (AP[1] - Math.max(OB[1], y))) / (AP[1] - OB[1]);
const meiaInterna = (y: number) => (1.062 * (IA[1] - Math.max(0, Math.min(IA[1], y)))) / IA[1];

const geoLaje = (lado: 1 | -1) => {
  const s = new THREE.Shape();
  const pts: V2[] = [AP, OB, IB, IA].map(([x, y]) => [x * lado, y] as V2);
  if (lado === -1) pts.reverse();
  s.moveTo(...pts[0]);
  pts.slice(1).forEach((q) => s.lineTo(...q));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, steps: 1 });
  g.translate(0, 0, -D / 2);
  // UV em metros (z, y): o acabamento corre contínuo pela laje inteira
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getZ(i) + 1.5, pos.getY(i));
  uv.needsUpdate = true;
  g.computeVertexNormals();
  return g;
};

const geoFachada = () => {
  const s = new THREE.Shape();
  const e = 0.004;
  s.moveTo(IA[0], IA[1] - e);
  s.lineTo(IB[0] + e, 0);
  s.lineTo(-IB[0] - e, 0);
  s.closePath();
  const h = new THREE.Path();
  h.moveTo(QX[0], QY[0]);
  h.lineTo(QX[0], QY[1]);
  h.lineTo(QX[1], QY[1]);
  h.lineTo(QX[1], QY[0]);
  h.closePath();
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
  g.translate(0, 0, -0.04);
  return g;
};

/* ------------------------------------------------------------------ acabamentos (texturas feitas em código) */
const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};
const tela = (n = 1024) => {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  return [c, c.getContext("2d")!] as const;
};
const ruido = (g: CanvasRenderingContext2D, r: () => number, n: number, qtd: number, tam: [number, number], cores: string[], alfa: [number, number]) => {
  for (let i = 0; i < qtd; i++) {
    g.globalAlpha = lerp(alfa[0], alfa[1], r());
    g.fillStyle = cores[Math.floor(r() * cores.length)];
    const s = lerp(tam[0], tam[1], r());
    g.beginPath();
    g.arc(r() * n, r() * n, s, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
};
const texDe = (c: HTMLCanvasElement, rep: number) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const bumpDe = (c: HTMLCanvasElement, rep: number) => {
  const t = texDe(c, rep);
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

type Acab = { nome: string; map: THREE.Texture; bump: THREE.Texture; bumpScale: number; rough: number; metal: number; cor: string };

const fazAcabamentos = (fotoProjetada: THREE.Texture): Acab[] => {
  const N = 1024;
  // 0 · reboco cru (estado inicial)
  const [c0, g0] = tela();
  g0.fillStyle = "#b9b3a9";
  g0.fillRect(0, 0, N, N);
  ruido(g0, rng(1), N, 26000, [0.6, 2.2], ["#9f998f", "#cfc9bf", "#aaa49a"], [0.25, 0.6]);
  // 1 · pintura em geral: grafite fosco
  const [c1, g1] = tela();
  g1.fillStyle = "#4a4540";
  g1.fillRect(0, 0, N, N);
  ruido(g1, rng(2), N, 9000, [0.5, 1.6], ["#433f3a", "#504a45"], [0.2, 0.5]);
  // 2 · textura projetada: foto real da obra (tons neutros)
  const tp = fotoProjetada;
  tp.wrapS = tp.wrapT = THREE.MirroredRepeatWrapping;
  tp.repeat.set(2.4, 2.4);
  tp.anisotropy = 8;
  tp.colorSpace = THREE.SRGBColorSpace;
  const tpB = tp.clone();
  tpB.colorSpace = THREE.NoColorSpace;
  tpB.needsUpdate = true;
  // 3 · pedras naturais: fiadas irregulares de pedra com junta escura
  const [c3, g3] = tela();
  const r3 = rng(3);
  g3.fillStyle = "#2e2b27";
  g3.fillRect(0, 0, N, N);
  const pal = ["#cfc4b0", "#bcb09a", "#a89b85", "#d9d0bf", "#968a77", "#b5a68d", "#c7baa3"];
  for (let y = 0; y < N; ) {
    const hh = Math.round(lerp(70, 150, r3()));
    const hRow = Math.min(hh, N - y);
    for (let x = -Math.round(r3() * 120); x < N; ) {
      const ww = Math.round(lerp(110, 280, r3()));
      g3.fillStyle = pal[Math.floor(r3() * pal.length)];
      const j = 5;
      g3.beginPath();
      g3.roundRect(x + j, y + j, ww - 2 * j, hRow - 2 * j, 10);
      g3.fill();
      // veios e granulação da pedra
      g3.save();
      g3.beginPath();
      g3.rect(x + j, y + j, ww - 2 * j, hRow - 2 * j);
      g3.clip();
      for (let k = 0; k < 140; k++) {
        g3.globalAlpha = 0.12 + r3() * 0.2;
        g3.fillStyle = r3() > 0.5 ? "#8a7e6c" : "#e4dccd";
        g3.beginPath();
        g3.arc(x + r3() * ww, y + r3() * hRow, 0.6 + r3() * 2.6, 0, Math.PI * 2);
        g3.fill();
      }
      g3.globalAlpha = 1;
      g3.restore();
      x += ww;
    }
    y += hRow;
  }
  // 4 · textura de rolo: areia com pontilhado do rolo e faixas verticais suaves
  const [c4, g4] = tela();
  const r4 = rng(4);
  g4.fillStyle = "#cfc4b0";
  g4.fillRect(0, 0, N, N);
  for (let x = 0; x < N; x += 4) {
    g4.globalAlpha = 0.05 + r4() * 0.07;
    g4.fillStyle = r4() > 0.5 ? "#b8ad98" : "#ddd4c3";
    g4.fillRect(x, 0, 4 + r4() * 10, N);
  }
  g4.globalAlpha = 1;
  ruido(g4, r4, N, 60000, [0.7, 2.4], ["#b3a891", "#e2dacb", "#a99e88"], [0.3, 0.75]);
  // 5 · pintura lisa: claro acetinado, quase sem relevo
  const [c5, g5] = tela();
  g5.fillStyle = "#efeae2";
  g5.fillRect(0, 0, N, N);
  ruido(g5, rng(5), N, 1500, [0.5, 1.0], ["#e9e3da"], [0.15, 0.3]);
  // 6 · cimento queimado: cinza com manchas largas e marcas de desempenadeira
  const [c6, g6] = tela();
  const r6 = rng(6);
  g6.fillStyle = "#8b8681";
  g6.fillRect(0, 0, N, N);
  for (let i = 0; i < 90; i++) {
    const x = r6() * N, y = r6() * N, rr = 60 + r6() * 220;
    const gr = g6.createRadialGradient(x, y, 0, x, y, rr);
    const claro = r6() > 0.5;
    gr.addColorStop(0, claro ? "rgba(185,180,172,0.22)" : "rgba(70,66,62,0.2)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g6.fillStyle = gr;
    g6.fillRect(0, 0, N, N);
  }
  g6.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    g6.globalAlpha = 0.05 + r6() * 0.06;
    g6.strokeStyle = r6() > 0.5 ? "#c4bfb7" : "#5f5a55";
    g6.lineWidth = 8 + r6() * 30;
    const x = r6() * N, y = r6() * N;
    g6.beginPath();
    g6.arc(x, y, 120 + r6() * 260, r6() * 6, r6() * 6 + 0.6 + r6());
    g6.stroke();
  }
  g6.globalAlpha = 1;
  ruido(g6, r6, N, 14000, [0.4, 1.4], ["#6f6a65", "#a29d96"], [0.15, 0.4]);

  return [
    { nome: "cru", map: texDe(c0, 0.6), bump: bumpDe(c0, 0.6), bumpScale: 1.2, rough: 0.95, metal: 0, cor: "#ffffff" },
    { nome: "PINTURA EM GERAL", map: texDe(c1, 0.5), bump: bumpDe(c1, 0.5), bumpScale: 0.25, rough: 0.82, metal: 0, cor: "#ffffff" },
    { nome: "TEXTURA PROJETADA", map: tp, bump: tpB, bumpScale: 3.2, rough: 0.9, metal: 0, cor: "#f2ede5" },
    { nome: "PEDRAS NATURAIS", map: texDe(c3, 0.55), bump: bumpDe(c3, 0.55), bumpScale: 4.5, rough: 0.78, metal: 0, cor: "#ffffff" },
    { nome: "TEXTURA DE ROLO", map: texDe(c4, 0.9), bump: bumpDe(c4, 0.9), bumpScale: 1.6, rough: 0.9, metal: 0, cor: "#ffffff" },
    { nome: "PINTURA LISA", map: texDe(c5, 0.5), bump: bumpDe(c5, 0.5), bumpScale: 0.05, rough: 0.32, metal: 0, cor: "#ffffff" },
    { nome: "CIMENTO QUEIMADO", map: texDe(c6, 0.45), bump: bumpDe(c6, 0.45), bumpScale: 0.6, rough: 0.42, metal: 0.05, cor: "#ffffff" },
  ];
};

/* ------------------------------------------------------------------ câmera com vetor "up" (permite a vista de planta) */
type Cam = { pos: V3; look: V3; up: V3; fov: number };
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orbita = (graus: number, R: number, y: number, ly: number): Cam => {
  const a = (graus * Math.PI) / 180;
  return { pos: [Math.sin(a) * R, y, Math.cos(a) * R], look: [0, ly, 0], up: [0, 1, 0], fov: 30 };
};
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ pos: mix(a.pos, b.pos, k), look: mix(a.look, b.look, k), up: mix(a.up, b.up, k), fov: lerp(a.fov, b.fov, k) });

const CamControl: React.FC<{ cam: Cam }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.localClippingEnabled = true;
    camera.position.set(...cam.pos);
    camera.up.set(...cam.up).normalize();
    camera.fov = cam.fov;
    camera.far = 140;
    camera.lookAt(...cam.look);
    camera.updateProjectionMatrix();
  });
  return null;
};

/* ------------------------------------------------------------------ texto (padrão do kit: Montserrat caixa alta, espaçada) */
const useMontserrat = () => {
  const [h] = useState(() => delayRender("Montserrat"));
  useEffect(() => {
    Promise.all(
      [
        ["Montserrat_300Light.ttf", "300"],
        ["Montserrat_400Regular.ttf", "400"],
        ["Montserrat_600SemiBold.ttf", "600"],
      ].map(async ([f, w]) => {
        const ff = new FontFace(MONT, `url(${staticFile(`matsen/${f}`)})`, { weight: w });
        await ff.load();
        document.fonts.add(ff);
      }),
    ).then(() => continueRender(h));
  }, [h]);
};

const Texto: React.FC<{ t: number; de: number; ate: number; linhas: [string, string, number, number][]; top: number }> = ({ t, de, ate, linhas, top }) => {
  if (t < de - 0.05 || t > ate + 0.05) return null;
  const kIn = p(t, de, 0.55, ease.out);
  const kOut = p(t, ate - 0.3, 0.3, ease.in);
  const op = kIn * (1 - kOut);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", flexDirection: "column", alignItems: "center", opacity: op, filter: `blur(${(1 - kIn) * 6 + kOut * 4}px)` }}>
      <div style={{ width: lerp(0, 64, kIn), height: 2, background: OURO, marginBottom: 30 }} />
      {linhas.map(([txt, cor, tam, peso], i) => (
        <div
          key={i}
          style={{
            fontFamily: MONT,
            fontWeight: peso,
            fontSize: tam,
            color: cor,
            letterSpacing: `${lerp(0.5, 0.26, kIn)}em`,
            marginRight: `-${lerp(0.5, 0.26, kIn)}em`,
            lineHeight: 1.35,
            whiteSpace: "nowrap",
            textShadow: "0 2px 24px rgba(0,0,0,0.55)",
          }}
        >
          {txt}
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ a casa */
const Casa: React.FC<{ t: number; acab: Acab[]; c: Record<string, number> }> = ({ t, acab, c }) => {
  const gLE = useMemo(() => geoLaje(-1), []);
  const gLD = useMemo(() => geoLaje(1), []);
  const gF = useMemo(() => geoFachada(), []);
  const ouro = useMemo(() => new THREE.MeshStandardMaterial({ color: OURO, metalness: 0.45, roughness: 0.36, transparent: true, emissive: new THREE.Color(OURO), emissiveIntensity: 0 }), []);
  const planoCima = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const planoBaixo = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []);
  const mats = useMemo(
    () =>
      acab.map((a) => {
        const base = { map: a.map, bumpMap: a.bump, bumpScale: a.bumpScale, roughness: a.rough, metalness: a.metal, color: new THREE.Color(a.cor) };
        return {
          cima: new THREE.MeshStandardMaterial({ ...base, clippingPlanes: [planoCima], side: THREE.DoubleSide }),
          baixo: new THREE.MeshStandardMaterial({ ...base, clippingPlanes: [planoBaixo], side: THREE.DoubleSide }),
          cor: new THREE.Color(a.cor),
        };
      }),
    [acab, planoCima, planoBaixo],
  );
  const janela = useMemo(() => new THREE.MeshBasicMaterial({ color: AREIA, toneMapped: false }), []);

  // ---- tempos
  const trocas = [c.pintura, c.textura, c.pedras, c.textura2, c.pintura2, c.cimento];
  const DUR = 0.72;
  let atual = 0;
  let anterior = -1;
  let h = -100; // altura da "cortina" (local)
  trocas.forEach((tc, i) => {
    const a = tc - 0.22;
    if (t >= a) {
      atual = i + 1;
      const k = clamp01((t - a) / DUR);
      if (k < 1) {
        anterior = i;
        h = lerp(AP[1] + 0.05, -0.05, ease.inOut(k));
      } else {
        anterior = -1;
        h = -100;
      }
    }
  });

  const bob = Math.sin(t * 0.9) * 0.04;
  const y0 = FY + bob;
  planoCima.constant = -(h + y0);
  planoBaixo.constant = h + y0;

  // nasce: linha dourada desenha o símbolo → ganha profundidade → fachadas sobem
  const kOuro = p(t, 1.15, 0.6, ease.inOut);
  const kProf = p(t, c.toda - 0.05, 1.9, ease.inOut);
  const kFach = p(t, c.toda + 1.0, 1.4, ease.out);
  // desdobra em planta e fecha
  const kAbre = p(t, c.matsen - 0.05, 0.9, ease.inOut) * (1 - p(t, c.ultima - 0.15, 0.9, ease.inOut));
  // fim: a casa vira o símbolo (fachada e laterais apagam, janela fica dourada)
  const kSimb = p(t, c.peca - 0.1, 0.7, ease.inOut);
  const kLuz = p(t, 4.2, 1.0) * 0.55 + p(t, c.ultima - 0.1, 0.6) * 0.45;

  ouro.opacity = kOuro;
  ouro.emissiveIntensity = 0.12 + kSimb * 0.55;
  ouro.transparent = kOuro < 0.999;
  const escurece = 1 - kSimb * 0.97;
  for (const m of mats) {
    m.cima.color.copy(m.cor).multiplyScalar(escurece);
    m.baixo.color.copy(m.cor).multiplyScalar(escurece);
  }
  janela.color.set(AREIA).lerp(new THREE.Color(OURO), kSimb).multiplyScalar(lerp(lerp(0.25, 1.15, kLuz), 1.0, kSimb));

  const camadas: { mat: THREE.Material }[] = [{ mat: mats[atual].cima }];
  if (anterior >= 0) camadas.push({ mat: mats[anterior].baixo });

  const ang = THREE.MathUtils.degToRad(111.6) * kAbre;
  const zS = Math.max(0.001, kProf);
  const lajeVis = kOuro > 0.001;

  // fio dourado de nível que acompanha a cortina
  const fio = anterior >= 0 && h > -0.04 && h < AP[1];
  const xe = meiaExterna(h) + 0.012;
  const xi = meiaInterna(h);

  return (
    <group position={[0, y0, 0]}>
      {lajeVis ? (
        <>
          {/* laje esquerda (gira para fora pelo canto de baixo) */}
          <group position={[OB[0], OB[1], 0]} rotation={[0, 0, ang]}>
            <group position={[-OB[0], -OB[1], 0]} scale={[1, 1, zS]}>
              {camadas.map((l, i) => (
                <mesh key={i} geometry={gLE} material={[ouro, l.mat]} castShadow receiveShadow />
              ))}
            </group>
          </group>
          <group position={[-OB[0], OB[1], 0]} rotation={[0, 0, -ang]}>
            <group position={[OB[0], -OB[1], 0]} scale={[1, 1, zS]}>
              {camadas.map((l, i) => (
                <mesh key={i} geometry={gLD} material={[ouro, l.mat]} castShadow receiveShadow />
              ))}
            </group>
          </group>
        </>
      ) : null}

      {/* fachadas (frente e fundo) com a janela quadrada do símbolo */}
      {kFach > 0.001
        ? ([1, -1] as const).map((lado) => (
            <group key={lado} position={[0, 0, ZF * lado * zS]} rotation={[(Math.PI / 2) * kAbre * lado, 0, 0]}>
              <group scale={[1, kFach, 1]}>
                {camadas.map((l, i) => (
                  <mesh key={i} geometry={gF} material={l.mat} castShadow receiveShadow />
                ))}
                <mesh position={[(QX[0] + QX[1]) / 2, (QY[0] + QY[1]) / 2, -0.12 * lado]} rotation={[0, lado === 1 ? 0 : Math.PI, 0]} material={janela}>
                  <planeGeometry args={[QX[1] - QX[0] + 0.02, QY[1] - QY[0] + 0.02]} />
                </mesh>
              </group>
            </group>
          ))
        : null}

      {/* planta: o contorno da casa desenhado em ouro no chão quando ela se abre */}
      {kAbre > 0.01 ? (
        <Line
          points={[[-1.304, -y0 + 0.01, -D / 2], [1.304, -y0 + 0.01, -D / 2], [1.304, -y0 + 0.01, D / 2], [-1.304, -y0 + 0.01, D / 2], [-1.304, -y0 + 0.01, -D / 2]]}
          color={OURO}
          lineWidth={2}
          transparent
          opacity={kAbre}
          toneMapped={false}
        />
      ) : null}
      {/* desenho inicial: a linha dourada traça o símbolo */}
      <Contorno t={t} />

      {fio ? (
        <>
          <Line points={[[-xe, h, -D / 2], [-xe, h, D / 2]]} color={OURO} lineWidth={2.2} toneMapped={false} />
          <Line points={[[xe, h, -D / 2], [xe, h, D / 2]]} color={OURO} lineWidth={2.2} toneMapped={false} />
          {h < IA[1] ? (
            <>
              <Line points={[[-xi, h, ZF + 0.045], [xi, h, ZF + 0.045]]} color={OURO} lineWidth={2.2} toneMapped={false} />
              <Line points={[[-xi, h, -ZF - 0.045], [xi, h, -ZF - 0.045]]} color={OURO} lineWidth={2.2} toneMapped={false} />
            </>
          ) : null}
        </>
      ) : null}
    </group>
  );
};

/** Contorno do símbolo desenhado progressivamente (0,1 → 1,5 s) e apagado quando a casa ganha volume. */
const Contorno: React.FC<{ t: number }> = ({ t }) => {
  const k = p(t, 0.12, 1.35, ease.inOut);
  const some = 1 - p(t, 1.6, 0.6);
  const caminhos = useMemo(() => {
    const A: V2[] = [AP, [-OB[0], OB[1]], [-IB[0], IB[1]], IA, IB, OB, AP];
    const Q: V2[] = [[QX[0], QY[0]], [QX[0], QY[1]], [QX[1], QY[1]], [QX[1], QY[0]], [QX[0], QY[0]]];
    return [A, Q];
  }, []);
  if (some <= 0.001 || k <= 0.001) return null;
  return (
    <>
      {caminhos.map((cam, j) => {
        const comp = cam.slice(1).map((q, i) => Math.hypot(q[0] - cam[i][0], q[1] - cam[i][1]));
        const total = comp.reduce((a, b) => a + b, 0);
        let resta = total * clamp01(j === 0 ? k * 1.08 : (k - 0.45) / 0.55);
        const pts: V3[] = [[cam[0][0], cam[0][1], D / 2 + 0.02]];
        for (let i = 0; i < comp.length && resta > 0; i++) {
          const f = Math.min(1, resta / comp[i]);
          pts.push([lerp(cam[i][0], cam[i + 1][0], f), lerp(cam[i][1], cam[i + 1][1], f), D / 2 + 0.02]);
          resta -= comp[i];
        }
        if (pts.length < 2) return null;
        return <Line key={j} points={pts} color={OURO} lineWidth={3} transparent opacity={some} toneMapped={false} />;
      })}
    </>
  );
};

/* ------------------------------------------------------------------ palco */
const Palco: React.FC<{ t: number; cam: Cam; c: Record<string, number> }> = ({ t, cam, c }) => {
  const foto = useTexture(staticFile("matsen/textura-projetada.jpg"));
  const acab = useMemo(() => fazAcabamentos(foto), [foto]);
  return (
    <>
      <CamControl cam={cam} />
      <color attach="background" args={[PRETO]} />
      <fog attach="fog" args={[PRETO, 26, 60]} />
      <hemisphereLight args={["#fff8ee", "#1a1816", 0.55]} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.6} position={[0, 8, 4]} rotation-x={Math.PI / 2} scale={[12, 6, 1]} color="#fff4e6" />
        <Lightformer form="rect" intensity={0.9} position={[-8, 3, 2]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={0.5} position={[8, 2, -4]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color={OURO} />
      </Environment>
      <directionalLight
        position={[5, 9, 7]}
        intensity={2.3}
        color="#fff1df"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight position={[-6, 4, -7]} intensity={1.3} color="#e8eef5" />
      <spotLight position={[0, 15, 3]} angle={0.42} penumbra={1} intensity={520} decay={2} color="#fff3e2" />
      <Casa t={t} acab={acab} c={c} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <MeshReflectorMaterial
          blur={[420, 120]}
          resolution={1024}
          mixBlur={1}
          mixStrength={3.2}
          roughness={1}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0e0e0e"
          metalness={0.55}
          mirror={0.8}
        />
      </mesh>
      <EffectComposer multisampling={4}>
        <Bloom intensity={0.32} luminanceThreshold={0.88} mipmapBlur />
        <Vignette offset={0.28} darkness={0.62} />
      </EffectComposer>
    </>
  );
};

/* ------------------------------------------------------------------ filme */
export const Matsen1: React.FC = () => {
  useMontserrat();
  const t = useT();
  const tl = useTimeline();
  const c = tl.cues;

  // câmera
  const ly = FY + 1.65;
  const frente: Cam = { pos: [0, ly + 0.15, 15.5], look: [0, ly - 0.3, 0], up: [0, 1, 0], fov: 26 };
  const tres4 = orbita(38, 15.5, 4.6, ly - 0.7);
  const planta: Cam = { pos: [0.001, 31, 0.6], look: [0, 0, 0.6], up: [1, 0, 0], fov: 30 };
  const volta = orbita(22, 15.2, 3.8, ly - 0.6);
  const simbolo: Cam = { pos: [0, ly, 52], look: [0, ly, 0], up: [0, 1, 0], fov: 7.9 };
  let cam: Cam;
  if (t < c.toda) cam = mixCam(frente, { ...frente, pos: [0, ly + 0.15, 14.6] }, p(t, 0, c.toda, (x) => x));
  else if (t < c.pintura - 0.2) cam = mixCam({ ...frente, pos: [0, ly + 0.15, 14.6] }, tres4, p(t, c.toda, c.pintura - 0.2 - c.toda, ease.inOut));
  else if (t < c.matsen - 0.1) {
    const k = p(t, c.pintura - 0.2, c.matsen - 0.1 - (c.pintura - 0.2), (x) => x);
    cam = orbita(lerp(38, 162, ease.inOut(k)), lerp(15.5, 14.6, k), lerp(4.6, 3.3, k) + Math.sin(k * Math.PI) * 0.7, ly - 0.7);
  } else if (t < c.ultima - 0.15) {
    const fim = orbita(162, 14.6, 3.3, ly - 0.7);
    cam = mixCam(fim, planta, p(t, c.matsen - 0.1, 1.15, ease.inOut));
  } else if (t < c.peca - 0.15) cam = mixCam(planta, volta, p(t, c.ultima - 0.15, 1.05, ease.inOut));
  else cam = mixCam(volta, simbolo, p(t, c.peca - 0.15, 0.85, ease.inOut));

  const servicos: [string, number, number][] = [
    ["PINTURA EM GERAL", c.pintura, c.textura],
    ["TEXTURA PROJETADA", c.textura, c.pedras],
    ["PEDRAS NATURAIS", c.pedras, c.textura2],
    ["TEXTURA DE ROLO", c.textura2, c.pintura2],
    ["PINTURA LISA", c.pintura2, c.cimento],
    ["CIMENTO QUEIMADO", c.cimento, c.matsen - 0.05],
  ];
  const kCard = p(t, c.peca + 0.75, 0.55, ease.inOut);
  const kc = (atraso: number) => p(t, c.peca + 0.85 + atraso, 0.7, ease.out);

  return (
    <AbsoluteFill style={{ background: PRETO }}>
      <ThreeCanvas
        width={W}
        height={H}
        shadows
        dpr={1}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, preserveDrawingBuffer: true }}
        camera={{ fov: 30, near: 0.1, far: 140 }}
      >
        <Palco t={t} cam={cam} c={c} />
      </ThreeCanvas>

      {/* abertura (legível sem som) */}
      <Texto t={t} de={c.toda} ate={c.detalhe - 0.75} top={1440} linhas={[["TODA OBRA COMEÇA", CLARO, 40, 300], ["NUM PROJETO.", CLARO, 40, 300]]} />
      <Texto t={t} de={c.detalhe - 0.7} ate={c.pintura - 0.15} top={1440} linhas={[["E TERMINA", CLARO, 40, 300], ["NUM DETALHE.", OURO, 40, 400]]} />

      {/* os seis serviços, na ordem da marca */}
      {servicos.map(([nome, de, ate]) => (
        <Texto key={nome} t={t} de={de - 0.12} ate={ate - 0.12} top={1450} linhas={[[nome, OURO, 52, 400]]} />
      ))}

      <Texto t={t} de={c.matsen - 0.05} ate={c.ultima - 0.1} top={1450} linhas={[["DO PROJETO", CLARO, 46, 300]]} />
      <Texto t={t} de={c.ultima - 0.1} ate={c.peca + 0.6} top={1450} linhas={[["À ÚLTIMA DEMÃO.", OURO, 46, 400]]} />

      {/* cartão final: logo oficial vetorizado + chamada */}
      {kCard > 0 ? (
        <AbsoluteFill style={{ background: PRETO, opacity: kCard, alignItems: "center" }}>
          <Img src={staticFile("matsen/matsen-logo.svg")} style={{ position: "absolute", top: 640 - (1 - kc(0)) * 24, width: 860, opacity: kc(0) }} />
          <div style={{ position: "absolute", top: 1065, width: lerp(0, 68, kc(0.25)), height: 2, background: OURO }} />
          <div style={{ position: "absolute", top: 1125, textAlign: "center", opacity: kc(0.35), transform: `translateY(${(1 - kc(0.35)) * 18}px)` }}>
            {["PEÇA SEU ORÇAMENTO", "PELO DIRECT"].map((l) => (
              <div key={l} style={{ fontFamily: MONT, fontWeight: 400, fontSize: 46, color: OURO, letterSpacing: "0.26em", marginRight: "-0.26em", lineHeight: 1.5 }}>
                {l}
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", top: 1330, fontFamily: MONT, fontWeight: 300, fontSize: 32, color: AREIA, letterSpacing: "0.06em", opacity: kc(0.6) }}>
            @matsen_empreendimentospinturas
          </div>
        </AbsoluteFill>
      ) : null}
      <Grain opacity={0.035} />
    </AbsoluteFill>
  );
};
