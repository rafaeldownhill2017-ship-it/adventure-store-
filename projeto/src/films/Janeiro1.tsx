import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "../brand";
import { camPorKeys, type Key, type V3 } from "../lib/camera";
import { Modelo, precarregar } from "../lib/kenney";
import { Calendario, CardNumero, corBloco, PalcoCor, Pedestal, PlanoTexto, TOPO_PEDESTAL } from "../lib/objetos";
import { clamp01, ease, hash, lerp, p, useT, useTimeline } from "../lib/time";
import { B, Flash, Grain, PalavraGrande, useMola } from "../lib/ui";

// PESO NO BOLSO · janeiro1 · "A fila de boletos de janeiro" (IPVA SP, mensalidade, IPTU, material escolar, 13º).
// Dados: docs/dossies/janeiro1.md. Ideia visual: os boletos de janeiro entram em fila na mesa;
// cada estação mostra UM boleto com UM número; no fecho, a mesma fila vira uma lista riscada.
precarregar(["carros/sedan", "comercial/building-a", "suburbio/building-type-a"]);

const MESA: V3 = [0, 0, 0];
const IP: V3 = [25, 0, 0];
const ES: V3 = [50, 0, 0];
const MA: V3 = [75, 0, 0];
const TR: V3 = [100, 0, 0];
const FI: V3 = [125, 0, 0];
const DESTAQUE = /surpresa|fila|boletos|IPVA|três|desconto|onze|vinte|placa|escola|sete|mensalidade|IPTU|material|Procon|duzentos|seiscentos|quatrocentos|loja|Serasa|quarenta|dívidas|dono|lista|hoje|Manda|segue/i;

const VERDE = "#2fbf71";
const VERMELHO = "#e2483c";
const AMARELO = "#ffcf3a";

/** Boleto: papel com faixa colorida, título, valor e código de barras. Largura ~0.62 com s=1. */
const Boleto: React.FC<{ p: V3; rot?: V3; s?: number; titulo: string; linha?: string; cor?: string; risco?: number }> = ({ p: pos, rot = [0, 0, 0], s = 1, titulo, linha, cor = VERMELHO, risco = 0 }) => {
  if (s <= 0.002) return null;
  return (
    <group position={pos} rotation={rot} scale={s}>
      <B s={[0.62, 0.4, 0.012]} p={[0, 0.2, 0]} cor="#fbfaf5" />
      <B s={[0.62, 0.08, 0.014]} p={[0, 0.36, 0]} cor={cor} />
      <PlanoTexto linhas={linha ? [[titulo, 1.25, "#1d2230"], [linha, 0.75, "#5a6070"]] : [[titulo, 1.3, "#1d2230"]]} fundo={null} tam={[0.56, 0.18]} p={[0, 0.23, 0.009]} px={[620, 200]} />
      {/* código de barras */}
      {Array.from({ length: 26 }, (_, i) => (
        <B key={i} s={[hash(i + titulo.length) > 0.5 ? 0.012 : 0.006, 0.06, 0.004]} p={[-0.25 + i * 0.02, 0.06, 0.009]} cor="#1d2230" />
      ))}
      {/* risco de "pago/planejado" no fecho */}
      {risco > 0.01 ? <B s={[0.66 * clamp01(risco), 0.03, 0.01]} p={[-0.33 + 0.33 * clamp01(risco), 0.23, 0.02]} r={[0, 0, 0.08]} cor={VERDE} /> : null}
    </group>
  );
};

/** Envelope do 13º (em pé). `cheio` 0..1 controla a "grossura" das notas aparecendo. */
const Envelope13: React.FC<{ p: V3; rot?: V3; s?: number; cheio?: number; cadeado?: number }> = ({ p: pos, rot = [0, 0, 0], s = 1, cheio = 1, cadeado = 0 }) => {
  if (s <= 0.002) return null;
  return (
    <group position={pos} rotation={rot} scale={s}>
      {/* notas saindo por cima */}
      {Array.from({ length: 4 }, (_, i) => (
        <B key={i} s={[0.4, 0.2, 0.004]} p={[-0.03 + i * 0.02, 0.3 + 0.08 * clamp01(cheio), -0.006 - i * 0.004]} r={[0, 0, 0.04 * (i - 1.5)]} cor="#7fc58f" />
      ))}
      <B s={[0.52, 0.34, 0.03]} p={[0, 0.17, 0]} cor="#f4ecd8" />
      <PlanoTexto linhas={[["13º", 1.4, "#1d2230"], ["SALÁRIO", 0.7, "#8a6a2a"]]} fundo={null} tam={[0.44, 0.24]} p={[0, 0.17, 0.017]} px={[520, 280]} />
      {cadeado > 0.01 ? (
        <group position={[0.18, 0.06, 0.05]} scale={ease.back(clamp01(cadeado)) * 1.0}>
          <mesh position={[0, 0.07, 0]}>
            <torusGeometry args={[0.045, 0.012, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#8a929e" metalness={0.6} roughness={0.3} />
          </mesh>
          <B s={[0.13, 0.1, 0.04]} p={[0, 0.02, 0]} cor="#c9a227" />
          <group position={[-0.18, 0.47, 0.01]}>
            <PlanoTexto linhas={[["DÍVIDAS", 1, "#ffffff"]]} fundo={VERMELHO} tam={[0.4, 0.12]} px={[420, 130]} />
          </group>
        </group>
      ) : null}
    </group>
  );
};

/** Mochila simples (corpo arredondado, bolso, alças) com etiqueta de preço pendurada. Altura ~0.55 com s=1. */
const Mochila: React.FC<{ p: V3; rotY?: number; s?: number; cor: string; preco: string; corPreco: string }> = ({ p: pos, rotY = 0, s = 1, cor, preco, corPreco }) => {
  if (s <= 0.002) return null;
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.26, 0]} castShadow>
        <boxGeometry args={[0.42, 0.5, 0.22]} />
        <meshStandardMaterial color={cor} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.51, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 0.42, 16, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color={cor} roughness={0.7} />
      </mesh>
      <B s={[0.32, 0.18, 0.06]} p={[0, 0.16, 0.13]} cor="#ffffff" />
      <B s={[0.32, 0.02, 0.065]} p={[0, 0.24, 0.13]} cor="#1d2230" />
      <mesh position={[0, 0.66, 0]}>
        <torusGeometry args={[0.07, 0.015, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#1d2230" />
      </mesh>
      {/* etiqueta */}
      <group position={[0, 0.98, 0.05]}>
        <B s={[0.006, 0.22, 0.006]} p={[0, -0.12, 0]} cor="#1d2230" />
        <PlanoTexto linhas={[[preco, 1, "#ffffff"]]} fundo={corPreco} tam={[0.5, 0.17]} px={[600, 200]} />
      </group>
    </group>
  );
};

/** Lápis e caderno em volta das mochilas (decoração). */
const Lapis: React.FC<{ p: V3; rotY?: number; cor: string }> = ({ p: pos, rotY = 0, cor }) => (
  <group position={pos} rotation={[0, rotY, Math.PI / 2]}>
    <mesh castShadow>
      <cylinderGeometry args={[0.02, 0.02, 0.32, 6]} />
      <meshStandardMaterial color={cor} roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.19, 0]}>
      <coneGeometry args={[0.02, 0.06, 6]} />
      <meshStandardMaterial color="#e9c99a" />
    </mesh>
  </group>
);

/** Mesa simples (tampo + 4 pés). Topo em y=0.5. */
const Mesa: React.FC<{ p?: V3; larg?: number; prof?: number }> = ({ p: pos = [0, 0, 0], larg = 2.2, prof = 1.1 }) => (
  <group position={pos}>
    <B s={[larg, 0.06, prof]} p={[0, 0.47, 0]} cor="#8a5a34" />
    {[-1, 1].map((i) => [-1, 1].map((j) => <B key={`${i}${j}`} s={[0.06, 0.44, 0.06]} p={[i * (larg / 2 - 0.08), 0.22, j * (prof / 2 - 0.08)]} cor="#6b4426" />))}
  </group>
);
const TOPO_MESA = 0.5;

// os 4 boletos da fila (mesma ordem na mesa do gancho e no fecho)
const FILA = [
  { titulo: "IPVA", linha: "vence em janeiro (SP)", cor: VERMELHO },
  { titulo: "ESCOLA", linha: "mensalidade", cor: "#3a7be2" },
  { titulo: "IPTU", linha: "depende da cidade", cor: "#8a5ac8" },
  { titulo: "MATERIAL", linha: "lista escolar", cor: "#e2913a" },
];

export const Janeiro1: React.FC = () => {
  const t = useT();
  const mola = useMola();
  const { cues: c } = useTimeline();
  const T1 = c.ipva - 0.9; // "Primeiro, o IPVA"
  const T2 = c.escola - 0.6; // "Depois, a escola"
  const T3 = c.material - 1.1; // "Agora o material escolar"
  const T4 = c.aquele - 0.3; // "E aquele décimo terceiro?"
  const T5 = c.lista - 0.75; // "Então faz a lista"

  const blocos: [number, V3, V3][] = [
    [0, [MESA[0] - 0.3, 1.0, 2.9], [MESA[0] - 0.3, 0.55, 0]],
    [2.4, [MESA[0], 1.2, 5.3], [MESA[0], 0.42, 0]],
    [T1, [IP[0], 1.15, 5.2], [IP[0], 0.15, 0]],
    [T2, [ES[0], 1.3, 5.4], [ES[0], 0.3, 0]],
    [T3, [MA[0], 1.05, 4.6], [MA[0], 0.32, 0]],
    [T4, [TR[0], 1.0, 3.9], [TR[0], 0.3, 0]],
    [T5, [FI[0], 1.2, 5.3], [FI[0], 0.42, 0]],
  ];
  const K: Key[] = [];
  blocos.forEach(([t0, pos, look], i) => {
    const t1 = i < blocos.length - 1 ? blocos[i + 1][0] : c.fim + 3;
    K.push([t0, pos, look, 34]);
    if (i === 0) return;
    K.push([t1, [pos[0], pos[1] - 0.08, pos[2] * 0.9], look, 34]);
  });
  const cam = camPorKeys(t, K);
  const cor = corBloco(
    t,
    [
      [0, "#1d2f4a"],
      [T1, "#4a2430"],
      [T2, "#1f3a5c"],
      [T3, "#5a3a1c"],
      [T4, "#1f4a3a"],
      [T5, "#1d2f4a"],
    ],
    0.25,
  );
  const em = (i: number) => {
    const j = i === 0 ? 0 : i + 1;
    const t0 = blocos[j][0];
    const prox = i === 0 ? 2 : j + 1;
    const t1 = prox < blocos.length ? blocos[prox][0] : 1e9;
    return t >= t0 - 0.05 && t < t1;
  };

  // queda dos boletos na mesa (um a um, a partir de "fila")
  const queda = (i: number) => p(t, c.fila - 0.3 + i * 0.35, 0.5, ease.out);
  // escola: a mensalidade "cresce" no "sete"
  const kSobe = p(t, c.sete - 0.1, 0.8, ease.inOut);
  // material: etiqueta da direita entra no "seiscentos"
  const kCara = mola(c.seiscentos - 0.2, 220, 12);

  return (
    <AbsoluteFill style={{ background: cor }}>
      <PalcoCor cam={cam} cor={cor} luz={2.4}>
        {/* GANCHO: o 13º na mesa; os boletos de janeiro caem em fila */}
        {em(0) ? (
          <group position={MESA}>
            <Mesa larg={1.7} prof={1.0} />
            <Envelope13 p={[-0.3, TOPO_MESA, -0.25]} rot={[0, 0.15, 0]} s={0.95 * mola(0.05, 220, 12)} cheio={1 - p(t, c.surpresa - 0.2, 0.6)} />
            {FILA.map((b, i) => {
              const k = queda(i);
              if (k <= 0) return null;
              const x = -0.54 + i * 0.36;
              return <Boleto key={b.titulo} p={[x, TOPO_MESA + lerp(1.4, 0.0, k), 0.22 + i * 0.02]} rot={[-0.25, (hash(i) - 0.5) * 0.25, (hash(i + 3) - 0.5) * 0.12 * (1 - k)]} s={0.6} titulo={b.titulo} cor={b.cor} />;
            })}
          </group>
        ) : null}

        {/* IPVA (SP): carro + boleto + calendário 11 → 22 */}
        {em(1) ? (
          <group position={IP}>
            <Pedestal p={[0, 0, -0.35]} raio={0.65} aro={VERMELHO} acende={p(t, c.tres, 0.5)} />
            <Modelo url="carros/sedan" p={[0, TOPO_PEDESTAL, -0.35]} rotY={-0.6} alvo={{ comp: 1.05 }} tinta="#f4f4f4" />
            <Boleto p={[-0.4, 0.02, 0.6]} rot={[-0.2, 0.25, 0]} s={0.72 * mola(T1 + 0.2, 220, 12)} titulo="IPVA 2027" linha="São Paulo" cor={VERMELHO} />
            <Calendario p={[0.4, 0, 0.55]} rotY={-0.3} s={0.42 * mola(c.onze - 0.5, 220, 12)} mes="JANEIRO" dia="22" ano="placa final 0" antes={{ mes: "JANEIRO", dia: "11", ano: "placa final 1" }} vira={p(t, c.placa - 0.9, 0.6, (x) => x)} cor={VERMELHO} />
          </group>
        ) : null}

        {/* ESCOLA + IPTU: prédio com placa ESCOLA e o boleto que cresce; depois a casa com o IPTU */}
        {em(2) ? (
          <group position={ES}>
            <Modelo url="comercial/building-a" p={[-0.25, 0, -1.0]} rotY={0.15} alvo={{ comp: 0.75 }} />
            <group position={[-0.25, 0.9, -0.45]} scale={mola(T2 + 0.2, 220, 12)}>
              <PlanoTexto linhas={[["ESCOLA", 1, "#ffffff"]]} fundo="#3a7be2" tam={[0.7, 0.2]} px={[700, 200]} />
            </group>
            <Boleto p={[-0.32, 0.02, 0.55]} rot={[-0.2, 0.2, 0]} s={lerp(0.75, 0.9, kSobe) * mola(T2 + 0.4, 220, 12)} titulo="MENSALIDADE" linha={kSobe > 0.5 ? "+7% a 11% (estimativa)" : "2027"} cor="#3a7be2" />
            {t >= c.iptu - 0.5 ? (
              <>
                <Modelo url="suburbio/building-type-a" p={[0.55, 0, -0.7]} rotY={-0.5} alvo={{ comp: 0.55 }} />
                <Boleto p={[0.36, 0.02, 0.7]} rot={[-0.2, -0.25, 0]} s={0.6 * mola(c.iptu - 0.4, 220, 12)} titulo="IPTU" linha="depende da cidade" cor="#8a5ac8" />
              </>
            ) : null}
          </group>
        ) : null}

        {/* MATERIAL: duas mochilas iguais, duas etiquetas */}
        {em(3) ? (
          <group position={MA}>
            <Mochila p={[-0.36, 0, 0]} rotY={0.2} s={0.7 * mola(T3 + 0.2, 220, 12)} cor="#e2913a" preco="R$ 247" corPreco={VERDE} />
            <Mochila p={[0.36, 0, 0]} rotY={-0.2} s={0.7 * mola(T3 + 0.35, 220, 12)} cor="#e2913a" preco={kCara > 0.02 ? "R$ 631" : "R$ ?"} corPreco={kCara > 0.02 ? VERMELHO : "#5a6070"} />
            <Lapis p={[-0.12, 0.02, 0.4]} rotY={0.3} cor="#3a7be2" />
            <Lapis p={[0.1, 0.02, 0.48]} rotY={-0.2} cor={VERMELHO} />
            
            {/* sinal de "=" entre as mochilas: mesma lista */}
            <group position={[0, 0.25, 0.1]} scale={0.8 * mola(c.procon - 0.2, 220, 12)}>
              <PlanoTexto linhas={[["=", 1, "#ffffff"]]} fundo={null} tam={[0.25, 0.25]} px={[200, 200]} />
            </group>
          </group>
        ) : null}

        {/* 13º: o envelope chega "com dono" (cadeado DÍVIDAS) */}
        {em(4) ? (
          <group position={TR}>
            <Pedestal p={[0, 0, 0]} raio={0.7} aro={AMARELO} acende={p(t, c.quarenta, 0.5)} />
            <Envelope13 p={[0, TOPO_PEDESTAL, 0.05]} s={1.05 * mola(T4 + 0.15, 220, 12)} cheio={1} cadeado={p(t, c.dono - 0.5, 0.5)} />
          </group>
        ) : null}

        {/* FECHO: a mesma fila na mesa vira lista; cada boleto é riscado */}
        {em(5) ? (
          <group position={FI}>
            <Mesa larg={1.7} prof={1.0} />
            {FILA.map((b, i) => (
              <Boleto key={b.titulo} p={[-0.54 + i * 0.36, TOPO_MESA, 0.22 + i * 0.02]} rot={[-0.25, 0, 0]} s={0.6} titulo={b.titulo} cor={b.cor} risco={p(t, T5 + 0.6 + i * 0.45, 0.35)} />
            ))}
            {/* caneta que acompanha o risco */}
            {(() => {
              const k = clamp01((t - (T5 + 0.6)) / (4 * 0.45));
              const x = -0.54 + Math.min(3, Math.floor(k * 4)) * 0.36 + 0.12;
              return (
                <group position={[x, TOPO_MESA + 0.2, 0.32]} rotation={[0, 0, 0.8]}>
                  <mesh>
                    <cylinderGeometry args={[0.018, 0.018, 0.32, 10]} />
                    <meshStandardMaterial color="#1d2230" />
                  </mesh>
                </group>
              );
            })()}
          </group>
        ) : null}
      </PalcoCor>

      {/* camada de topo: um card por vez, frases curtas */}
      <CardNumero t={t} de={-0.6} ate={c.fila - 0.45} titulo="SE O 13º JÁ FOI EMBORA…" valor="janeiro vem aí" cor={C.destaque} />
      <CardNumero t={t} de={c.fila - 0.25} ate={T1 - 0.4} titulo="A FILA DE JANEIRO" valor="4 boletos" />
      <CardNumero t={t} de={T1 + 0.1} ate={c.onze - 0.45} titulo="IPVA · SÃO PAULO" valor="−3% à vista em jan." cor={C.destaque} />
      <CardNumero t={t} de={c.onze - 0.25} ate={T2 - 0.4} titulo="VENCE PELO FINAL DA PLACA" valor="de 11 a 22/01" />
      <CardNumero t={t} de={T2 + 0.1} ate={c.sete - 0.45} titulo="ESCOLA PARTICULAR" valor="mensalidade 2027" />
      <CardNumero t={t} de={c.sete - 0.25} ate={c.iptu - 0.45} titulo="REAJUSTE ESTIMADO" valor="+7% a 11%" cor={C.destaque} />
      <CardNumero t={t} de={c.iptu - 0.25} ate={T3 - 0.4} titulo="IPTU" valor="depende da cidade" />
      <CardNumero t={t} de={T3 + 0.1} ate={c.duzentos - 0.45} titulo="MESMA LISTA · 23 ITENS" valor="Procon-RJ" />
      <CardNumero t={t} de={c.duzentos - 0.25} ate={c.quatrocentos - 0.45} titulo="DE LOJA PRA LOJA" valor="R$ 247 → R$ 631" cor={C.destaque} />
      <CardNumero t={t} de={c.quatrocentos - 0.25} ate={T4 - 0.4} titulo="DIFERENÇA SÓ DE LOJA" valor="R$ 384" cor={C.destaque} />
      <CardNumero t={t} de={T4 + 0.1} ate={c.quarenta - 0.45} titulo="E O 13º?" valor="segundo a Serasa…" />
      <CardNumero t={t} de={c.quarenta - 0.25} ate={T5 - 0.4} titulo="DE QUEM VAI GASTAR O 13º" valor="42% → dívidas" cor={C.destaque} />
      <CardNumero t={t} de={T5 + 0.1} ate={c.manda - 0.45} titulo="FAZ A LISTA HOJE" valor="antes de gastar" cor={C.destaque} />
      <CardNumero t={t} de={c.manda - 0.25} ate={99} titulo="MANDA PRA QUEM CONTA" valor="com janeiro tranquilo" cor={C.destaque} />

      {/* fontes curtas no rodapé de cada número */}
      {(() => {
        const notas: [number, number, string][] = [
          [T1 + 0.1, T2 - 0.2, "Decreto SP 70.960/2026 · cada estado tem seu calendário"],
          [c.sete - 0.25, c.iptu - 0.3, "Estimativas: Meira Fernandes e FGV Ibre (dez/2026)"],
          [T3 + 0.1, T4 - 0.2, "SEDCON/Procon-RJ, dez/2026 · lista básica"],
          [c.quarenta - 0.25, T5 - 0.2, "Serasa/Opinion Box, out/2026 · base: quem vai gastar"],
        ];
        const n = notas.find(([a, b]) => t >= a && t < b);
        return n ? (
          <div style={{ position: "absolute", bottom: 300, left: 60, right: 60, textAlign: "center", fontFamily: "Manrope, sans-serif", fontWeight: 700, fontSize: 30, color: "rgba(255,255,255,0.82)", textShadow: "0 2px 8px rgba(0,0,0,0.6)" }}>{n[2]}</div>
        ) : null;
      })()}

      <PalavraGrande destaque={DESTAQUE} />
      {blocos.slice(2).map(([x]) => (
        <Flash key={x} at={x} />
      ))}
      <Grain />
    </AbsoluteFill>
  );
};
