import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "../brand";
import { camPorKeys, type Key, type V3 } from "../lib/camera";
import { Boneco, Modelo, precarregar } from "../lib/kenney";
import { Carimbo, CardNumero, corBloco, PalcoCor, Pedestal, PlanoTexto, TOPO_PEDESTAL } from "../lib/objetos";
import { ease, lerp, p, useT, useTimeline } from "../lib/time";
import { Flash, Grain, PalavraGrande, useMola } from "../lib/ui";
import { Maco } from "./Libertadores1";
import { Bandeira } from "./Picape1";

// PESO NO BOLSO · hilux2 · "Hilux SRV 4x4 AT: Brasil × Argentina × Paraguai" (formato do boi: pedestal + etiqueta de preço).
// Dados: docs/dossies/hilux2.md. Picape genérica (sem logo Toyota). BR tabela R$ 314.690; AR lista $ 76.381.000 (BNA $ 1.600 = US$ 47.738 ≈ R$ 283 mil); PY anúncio 0 km 2024 US$ 53.500 ≈ R$ 317 mil.
precarregar(["personagens/character-male-a", "carros/truck-flat"]);

/** Picape: modelo Kenney "truck-flat" (cabine + caçamba aberta), mais parecido com picape que o bloco de caixas. */
const Picape: React.FC<{ p: V3; s?: number; rotY?: number; cor?: string }> = ({ p: pos, s = 1, rotY = 0, cor = "#d8dde3" }) => {
  if (s <= 0.002) return null;
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <Modelo url="carros/truck-flat" p={[0, 0, 0]} alvo={{ comp: 1.1 }} tinta={cor} />
    </group>
  );
};

const S: V3[] = [0, 30, 60, 90, 120, 150].map((x) => [x, 0, 0] as V3);
const DESTAQUE = /Hilux|Argentina|Brasil|Paraguai|SRV|trezentos|setenta|dólar|quarenta|duzentos|Trinta|vinte|salários|cinquenta|Imposto|margem|Comenta|vídeos|Link|bio/i;
const brl = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;

export const Hilux2: React.FC = () => {
  const t = useT();
  const mola = useMola();
  const { cues: c } = useTimeline();

  const T1 = c.srv - 0.4; // Brasil
  const T2 = c.argentina - 0.5; // BR × AR
  const T3 = c.trinta - 0.5; // diferença
  const T4 = c.paraguai - 0.4; // 3 países
  const T5 = c.pergunta - 0.4; // CTA
  const T = [0, T1, T2, T3, T4, T5];
  const fim = c.fim + 3;
  const cam = (i: number, y: number, z: number, ly: number): [V3, V3] => [[S[i][0], y, z], [S[i][0], ly, 0]];
  const poses: [V3, V3][] = [cam(0, 1.0, 4.4, 0.62), cam(1, 1.0, 4.4, 0.62), cam(2, 1.3, 6.2, 0.5), cam(3, 1.2, 4.6, 0.42), cam(4, 1.3, 6.0, 0.36), cam(5, 1.4, 5.2, 0.7)];
  const K: Key[] = [];
  T.forEach((t0, i) => {
    const t1 = i < T.length - 1 ? T[i + 1] : fim;
    const [pos, look] = poses[i];
    K.push([t0, pos, look, 34]);
    K.push([t1, [pos[0], pos[1] - 0.1, pos[2] * 0.92], look, 34]);
  });
  const camPose = camPorKeys(t, K);
  const cor = corBloco(t, [[0, "#3a2a22"], [T1, "#2a4a3a"], [T2, "#2f4a6a"], [T3, "#2f6a4a"], [T4, "#5a4a2a"], [T5, "#2f8f5b"]], 0.25);
  const em = (i: number) => t >= T[i] - 0.05 && t < (i < T.length - 1 ? T[i + 1] : 1e9);
  const g = (t0: number, d = 1.0) => ease.out(p(t, t0, d));

  const cards: { de: number; ate: number; titulo: string; valor: string; cor?: string; tinta?: string }[] = [
    { de: -0.6, ate: T1 - 0.2, titulo: "HILUX SRV 4x4 AT · ARGENTINA É MAIS BARATA", valor: "≈ R$ 31.600", cor: C.destaque },
    { de: T1 + 0.1, ate: c.trezentos - 0.3, titulo: "BRASIL · TABELA SRV 2026", valor: "preço oficial" },
    { de: c.trezentos - 0.2, ate: T2 - 0.2, titulo: "BRASIL · TABELA SRV 2026", valor: "R$ 314.690", cor: "#ff5a4e", tinta: "#ffffff" },
    { de: T2 + 0.1, ate: c.setenta - 0.3, titulo: "ARGENTINA · LISTA SRV 4x4 AT", valor: "em pesos", cor: C.destaque },
    { de: c.setenta - 0.2, ate: c.dolar - 0.3, titulo: "ARGENTINA · LISTA (MAR–AGO/2026)", valor: "$ 76.381.000" },
    { de: c.dolar - 0.2, ate: c.moeda - 0.3, titulo: "NO DÓLAR OFICIAL (BNA $ 1.600, 20/11)", valor: "≈ US$ 47,7 mil" },
    { de: c.moeda - 0.2, ate: T3 - 0.2, titulo: "ARGENTINA EM REAIS (US$ 1 = R$ 5,93, 19/11)", valor: "≈ R$ 283 mil", cor: "#2a9a5a", tinta: "#ffffff" },
    { de: T3 + 0.1, ate: c.vinte - 0.3, titulo: "LISTA ARGENTINA DA SRV, EM REAIS", valor: "− R$ 31.600", cor: "#2a9a5a", tinta: "#ffffff" },
    { de: c.vinte - 0.2, ate: T4 - 0.2, titulo: "DIFERENÇA EM SALÁRIOS MÍNIMOS (R$ 1.621)", valor: "≈ 19,5", cor: C.destaque },
    { de: T4 + 0.1, ate: c.cinquenta - 0.3, titulo: "PARAGUAI · ANÚNCIO 0 KM (MODELO 2024)", valor: "em dólares", cor: C.destaque },
    { de: c.cinquenta - 0.2, ate: c.trez2 - 0.3, titulo: "PARAGUAI · ANÚNCIO À VISTA", valor: "US$ 53.500" },
    { de: c.trez2 - 0.2, ate: c.imposto - 0.3, titulo: "PARAGUAI EM REAIS (US$ 1 = R$ 5,93)", valor: "≈ R$ 317 mil", cor: "#ff5a4e", tinta: "#ffffff" },
    { de: c.imposto - 0.2, ate: T5 - 0.2, titulo: "IMPOSTO, MARGEM, ANO E VERSÃO", valor: "mudam de país pra país" },
    { de: T5 + 0.1, ate: c.comenta + 1.6, titulo: "POR QUE A PICAPE FEITA LÁ CUSTA MENOS LÁ?", valor: "imposto ou margem? 👇", cor: C.destaque },
    { de: c.fim - 1.5, ate: 99, titulo: "QUER FAZER VÍDEOS ASSIM?", valor: "link na bio 👆", cor: C.destaque },
  ];

  const Placa: React.FC<{ nome: string; val: string; x?: number; w?: number }> = ({ nome, val, x = 0, w = 0.64 }) => (
    <PlanoTexto linhas={[[nome, 0.7, "#14211d"], [val, 1, "#14211d"]]} fundo="#ffcf3a" tam={[w, 0.28]} p={[x, 1.08, 0.1]} px={[Math.round(w * 800), 230]} />
  );

  return (
    <AbsoluteFill style={{ background: cor }}>
      <PalcoCor cam={camPose} cor={cor} luz={2.9}>
        {/* 0: gancho — picape feita na Argentina */}
        {em(0) ? (
          <group position={S[0]}>
            <Pedestal raio={0.6} aro="#ffcf3a" />
            <group rotation={[0, Math.sin(t * 0.8) * 0.4 - 0.5, 0]}>
              <Picape p={[0, TOPO_PEDESTAL + 0.02, 0]} s={0.9 * mola(0.0, 220, 12)} />
            </group>
            <Placa nome="PRODUZIDA NA" val="ARGENTINA" x={-0.1} />
            <Bandeira p={[0.42, 0.15, 0.2]} pais="AR" s={0.45 * mola(c.produzida - 0.1, 220, 12)} t={t} />
          </group>
        ) : null}

        {/* 1: Brasil — etiqueta sobe até a tabela */}
        {em(1) ? (
          <group position={S[1]}>
            <Pedestal raio={0.6} aro="#ffcf3a" />
            <group rotation={[0, Math.sin(t * 0.8) * 0.4 - 0.5, 0]}>
              <Picape p={[0, TOPO_PEDESTAL + 0.02, 0]} s={0.9 * mola(T1, 220, 12)} />
            </group>
            <group position={[-0.1, 1.02, 0.6]} rotation={[0, 0.25, Math.sin(t * 3) * 0.05]} scale={0.62 * mola(T1 + 0.2, 220, 12)}>
              <PlanoTexto linhas={[[brl(lerp(150000, 314690, ease.out(p(t, T1 + 0.3, 2.4, (x) => x)))), 1, "#c8262c"]]} fundo="#fff6d8" tam={[0.9, 0.22]} px={[640, 150]} />
            </group>
            <Bandeira p={[-0.62, 0.15, 0.2]} pais="BR" s={0.45 * mola(T1 + 0.1, 220, 12)} t={t} />
          </group>
        ) : null}

        {/* 2: Brasil × Argentina (a etiqueta argentina muda: pesos → dólar → reais) */}
        {em(2) ? (
          <group position={S[2]}>
            <group position={[-0.42, 0, 0]}>
              <Pedestal raio={0.38} aro="#ffcf3a" s={mola(T2 - 0.15, 260, 12)} />
              <Picape p={[0, TOPO_PEDESTAL + 0.02, 0]} s={0.62 * mola(T2, 220, 12)} rotY={-0.5} />
              <Placa nome="BRASIL" val="R$ 314.690" />
            </group>
            <group position={[0.42, 0, 0]}>
              <Pedestal raio={0.38} aro="#ffcf3a" acende={g(c.setenta - 0.2, 0.4)} s={mola(T2 - 0.15, 260, 12)} />
              <Picape p={[0, TOPO_PEDESTAL + 0.02, 0]} s={0.62 * mola(T2 + 0.2, 220, 12)} rotY={-0.5} />
              <Placa nome="ARGENTINA" val={t >= c.moeda - 0.1 ? "≈ R$ 283 mil" : t >= c.dolar - 0.1 ? "≈ US$ 47,7 mil" : t >= c.setenta - 0.1 ? "$ 76.381.000" : "?"} />
            </group>
          </group>
        ) : null}

        {/* 3: diferença em salários */}
        {em(3) ? (
          <group position={S[3]}>
            <Maco p={[0, 0, 0.2]} n={19.5 * g(T3, 1.6)} s={1.0} h={0.022} cor="#5fae5a" />
            <group scale={mola(c.vinte - 0.3, 220, 12)}>
              <PlanoTexto linhas={[["19,5 SALÁRIOS", 1, "#14211d"]]} fundo="#ffcf3a" tam={[0.9, 0.13]} p={[0, 0.65, 0.5]} px={[800, 120]} />
            </group>
          </group>
        ) : null}

        {/* 4: os três países */}
        {em(4) ? (
          <group position={S[4]}>
            {(
              [
                ["BR", -0.66, "R$ 314.690", T4],
                ["AR", 0, "≈ R$ 283 mil", T4 + 0.1],
                ["PY", 0.66, c.trez2 - 0.1 > t ? "US$ 53.500" : "≈ R$ 317 mil", c.cinquenta - 0.2],
              ] as const
            ).map(([pais, x, val, t0]) => (
              <group key={pais} position={[x, 0, 0]}>
                <Pedestal raio={0.27} aro="#ffcf3a" acende={g(t0, 0.4)} s={mola(T4 - 0.15, 260, 12)} />
                <Picape p={[0, TOPO_PEDESTAL + 0.02, 0]} s={0.46 * mola(Math.min(t0, T4 + 0.3), 220, 12)} rotY={-0.5} />
                <Placa nome={pais === "BR" ? "BRASIL" : pais === "AR" ? "ARGENTINA" : "PARAGUAI"} val={pais === "PY" && t < c.cinquenta - 0.1 ? "?" : val} w={0.5} />
              </group>
            ))}
          </group>
        ) : null}

        {/* 5: CTA */}
        {em(5) ? (
          <group position={S[5]}>
            <Boneco url="personagens/character-male-a" p={[0, 0.4, 0.5]} altura={0.8} anim="idle" tAnim={t} s={mola(T5, 220, 12)} />
            <group scale={mola(T5 + 0.1, 200, 12)}>
              <PlanoTexto linhas={[["IMPOSTO OU MARGEM?", 1, "#ffffff"]]} fundo="#10331f" tam={[1.1, 0.16]} p={[0, 1.1, 0.3]} px={[940, 140]} />
            </group>
          </group>
        ) : null}
      </PalcoCor>

      {cards.map((k, i) => {
        const prox = cards[i + 1];
        const ate = prox ? Math.min(k.ate, prox.de - 0.32) : k.ate;
        return <CardNumero key={i} t={t} de={k.de} ate={ate} top={250} titulo={k.titulo} valor={k.valor} cor={k.cor} tinta={k.tinta} />;
      })}
      <Carimbo t={t} de={c.trinta - 0.1} ate={T4 - 0.15} txt="− R$ 31.600" top={1500} />

      <PalavraGrande destaque={DESTAQUE} />
      {T.slice(1).map((x) => (
        <Flash key={x} at={x} />
      ))}
      <Grain />
    </AbsoluteFill>
  );
};
