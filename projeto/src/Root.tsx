import { Audio } from "@remotion/media";
import React from "react";
import { Composition, getRemotionEnvironment, staticFile } from "remotion";
import { FPS, H, W } from "./brand";
import dExemplo from "./data/exemplo.json";
import { Exemplo } from "./films/Exemplo";
import dMaster1 from "./data/master1.json";
import { Master1 } from "./films/Master1";
import dMaster2 from "./data/master2.json";
import { Master2 } from "./films/Master2";
import dMaster3 from "./data/master3.json";
import { Master3 } from "./films/Master3";
import dCarro1 from "./data/carro1.json";
import { Carro1 } from "./films/Carro1";
import dPao1 from "./data/pao1.json";
import { Pao1 } from "./films/Pao1";
import dCaixa1 from "./data/caixa1.json";
import { Caixa1 } from "./films/Caixa1";
import dGta3 from "./data/gta3.json";
import { Gta3 } from "./films/Gta3";
import dNegocioEx from "./data/negocio-exemplo.json";
import cfgBurguer from "./data/negocios/exemplo-burguer.json";
import { type ConfigNegocio, fazNegocio } from "./films/Negocio";
import dVendaKit1 from "./data/vendakit1.json";
import dMasterStf from "./data/masterstf.json";
import dNatal13 from "./data/natal13.json";
import dJaneiro1 from "./data/janeiro1.json";
import dPicape1 from "./data/picape1.json";
import dBoi1 from "./data/boi1.json";
import dRato1 from "./data/rato1.json";
import dFazenda1 from "./data/fazenda1.json";
import dFazenda2 from "./data/fazenda2.json";
import dFazenda3 from "./data/fazenda3.json";
import dHilux1 from "./data/hilux1.json";
import dHilux2 from "./data/hilux2.json";
import dPicanha1 from "./data/picanha1.json";
import dMatsen1 from "./data/matsen1.json";
import dLibertadores1 from "./data/libertadores1.json";
import { Fazenda2 } from "./films/Fazenda2";
import { Fazenda3 } from "./films/Fazenda3";
import { Hilux1 } from "./films/Hilux1";
import { Hilux2 } from "./films/Hilux2";
import { Picanha1 } from "./films/Picanha1";
import { Matsen1 } from "./films/Matsen1";
import { Libertadores1 } from "./films/Libertadores1";
import { Fazenda1 } from "./films/Fazenda1";
import { Rato1 } from "./films/Rato1";
import { Boi1 } from "./films/Boi1";
import { Picape1 } from "./films/Picape1";
import { Natal13 } from "./films/Natal13";
import { Janeiro1 } from "./films/Janeiro1";
import { MasterStf } from "./films/MasterStf";
import { VendaKit1 } from "./films/VendaKit1";
import dGta4 from "./data/gta4.json";
import { Gta4 } from "./films/Gta4";
import { Vitrine } from "./films/Vitrine";
import { FontGate } from "./lib/fonts";
import { Timeline, TimelineCtx } from "./lib/time";

// Cada filme = uma <Composition>. Para criar o seu:
//   1) escreva o roteiro em narracao/roteiros.json e as marcações em scripts/filmes.config.mjs
//   2) rode `npm run narrar` + `npm run timeline` (ou `npm run timeline:estimada -- <id>` sem voz)
//   3) copie films/Exemplo.tsx para films/MeuFilme.tsx e registre aqui, importando o JSON gerado em src/data/<id>.json
const filme = (data: Timeline, Film: React.FC): React.FC => {
  const Comp: React.FC = () => (
    <TimelineCtx.Provider value={data}>
      <FontGate>
        <Film />
      </FontGate>
      {/* Áudio só na pré-visualização do Studio; o master final é mixado por scripts/trilha-*.mjs e unido no render. */}
      {getRemotionEnvironment().isStudio ? <Audio src={staticFile(`mix/${data.id}.wav`)} /> : null}
    </TimelineCtx.Provider>
  );
  return Comp;
};

const filmes = [
  { id: "exemplo", data: dExemplo as Timeline, C: filme(dExemplo as Timeline, Exemplo) },
  { id: "master1", data: dMaster1 as Timeline, C: filme(dMaster1 as Timeline, Master1) },
  { id: "master2", data: dMaster2 as Timeline, C: filme(dMaster2 as Timeline, Master2) },
  { id: "master3", data: dMaster3 as Timeline, C: filme(dMaster3 as Timeline, Master3) },
  { id: "carro1", data: dCarro1 as Timeline, C: filme(dCarro1 as Timeline, Carro1) },
  { id: "pao1", data: dPao1 as Timeline, C: filme(dPao1 as Timeline, Pao1) },
  { id: "caixa1", data: dCaixa1 as Timeline, C: filme(dCaixa1 as Timeline, Caixa1) },
  { id: "gta3", data: dGta3 as Timeline, C: filme(dGta3 as Timeline, Gta3) },
  { id: "gta4", data: dGta4 as Timeline, C: filme(dGta4 as Timeline, Gta4) },
  { id: "vendakit1", data: dVendaKit1 as Timeline, C: filme(dVendaKit1 as Timeline, VendaKit1) },
  { id: "masterstf", data: dMasterStf as Timeline, C: filme(dMasterStf as Timeline, MasterStf) },
  { id: "natal13", data: dNatal13 as Timeline, C: filme(dNatal13 as Timeline, Natal13) },
  { id: "janeiro1", data: dJaneiro1 as Timeline, C: filme(dJaneiro1 as Timeline, Janeiro1) },
  { id: "picape1", data: dPicape1 as Timeline, C: filme(dPicape1 as Timeline, Picape1) },
  { id: "boi1", data: dBoi1 as Timeline, C: filme(dBoi1 as Timeline, Boi1) },
  { id: "rato1", data: dRato1 as Timeline, C: filme(dRato1 as Timeline, Rato1) },
  { id: "fazenda1", data: dFazenda1 as Timeline, C: filme(dFazenda1 as Timeline, Fazenda1) },
  { id: "hilux2", data: dHilux2 as Timeline, C: filme(dHilux2 as Timeline, Hilux2) },
  { id: "hilux1", data: dHilux1 as Timeline, C: filme(dHilux1 as Timeline, Hilux1) },
  { id: "matsen1", data: dMatsen1 as Timeline, C: filme(dMatsen1 as Timeline, Matsen1) },
  { id: "picanha1", data: dPicanha1 as Timeline, C: filme(dPicanha1 as Timeline, Picanha1) },
  { id: "fazenda3", data: dFazenda3 as Timeline, C: filme(dFazenda3 as Timeline, Fazenda3) },
  { id: "fazenda2", data: dFazenda2 as Timeline, C: filme(dFazenda2 as Timeline, Fazenda2) },
  { id: "libertadores1", data: dLibertadores1 as Timeline, C: filme(dLibertadores1 as Timeline, Libertadores1) },
  // vídeos de vendas para negócio local: um JSON de cliente em data/negocios + um timeline em data/<id>.json
  { id: "negocio-exemplo", data: dNegocioEx as Timeline, C: filme(dNegocioEx as Timeline, fazNegocio(cfgBurguer as ConfigNegocio)) },
];

// Vitrine das peças de lib/objetos.tsx: sem voz e sem trilha (não passa pelo `filme`, que toca o mix no Studio).
const dVitrine: Timeline = { id: "vitrine", duracao: 12, fimVoz: 12, cues: {}, palavras: [] };
const VitrineComp: React.FC = () => (
  <TimelineCtx.Provider value={dVitrine}>
    <FontGate>
      <Vitrine />
    </FontGate>
  </TimelineCtx.Provider>
);

export const Root: React.FC = () => (
  <>
    {filmes.map(({ id, data, C }) => (
      <Composition key={id} id={id} component={C} durationInFrames={Math.ceil(data.duracao * FPS)} fps={FPS} width={W} height={H} />
    ))}
    <Composition id="vitrine" component={VitrineComp} durationInFrames={dVitrine.duracao * FPS} fps={FPS} width={W} height={H} />
  </>
);
