import React, {createContext, useContext} from 'react';
import {AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {loadFont} from '@remotion/google-fonts/PermanentMarker';
import {C, FONT} from '../theme';

// Esquete (Ana e Carlos, advogados) montado a partir de um roteiro: voz/roteiros/<id>.json -> voz/gerar_esquete.py -> src/esquete/data/<id>.json.
// Cada cena declara o que aparece (tela do sistema, cartões, selo, base legal, placa neon, efeitos sonoros); os bonecos,
// a boca sincronizada, a legenda palavra por palavra, a capa e o encerramento são comuns a todos os vídeos.

const marker = loadFont();

type Word = {w: string; f: number};
type Clip = {n: number; at: number; frames: number; src: string; quem: 'A' | 'C' | 'F'; cena: string; words: Word[]; env: number[]};
type At = [number, number]; // [fala, palavra]
type Tile = {at: At; titulo: string; sub: string; icon: string; ate?: At};
type CenaCfg = {
  id: string;
  ini: number;
  fim: number;
  pose?: Partial<Record<'A' | 'C', string>>;
  face?: Partial<Record<'A' | 'C', string>>;
  fala_pose?: Partial<Record<'A' | 'C', string>>;
  phone?: Partial<Record<'A' | 'C', boolean>>;
  sweat?: 'A' | 'C';
  tela?: {imgs: string[]; de: At; ate: At};
  tiles?: Tile[];
  badge?: {at: At; ok: boolean; label: string};
  base?: {at: At; texto: string; sub?: string};
  neon?: {txt: string; sub?: string; ate: At};
  relogio?: string;
  salve?: At;
  sfx?: [number, number, string, number][];
};
export type Esq = {id: string; capa: number; outro: number; total: number; titulo: string; clips: Clip[]; cenas: CenaCfg[]};

const DCtx = createContext<Esq>(null as unknown as Esq);
const Ctx = createContext(0);
const useD = () => useContext(DCtx);
const useG = () => useCurrentFrame() + useContext(Ctx);
const cl = (x: number) => Math.max(0, Math.min(1, x));

// ─── Poses (ângulos em graus a partir de "pendurado"; positivo = para o lado em que o boneco olha) ───
type Pose = {t: number; a1: number; a2: number; b1: number; b2: number; l1: number; l2: number; m1: number; m2: number};
const POSE: Record<string, Pose> = {
  idle: {t: 0, a1: 10, a2: 18, b1: -10, b2: -16, l1: 4, l2: 2, m1: -4, m2: -2},
  phone: {t: 0, a1: 70, a2: 165, b1: -8, b2: -14, l1: 6, l2: 0, m1: -8, m2: -2},
  angry: {t: -3, a1: 140, a2: 170, b1: -140, b2: -170, l1: 8, l2: 0, m1: -8, m2: 0},
  point: {t: 3, a1: 100, a2: 96, b1: -30, b2: 40, l1: 6, l2: 2, m1: -6, m2: -2},
  shrug: {t: 0, a1: 55, a2: 125, b1: -55, b2: -125, l1: 4, l2: 0, m1: -4, m2: 0},
  worry: {t: -4, a1: 14, a2: 22, b1: -14, b2: -22, l1: 3, l2: 2, m1: -3, m2: -2},
  sneak: {t: 14, a1: 40, a2: 150, b1: -24, b2: -50, l1: 30, l2: -8, m1: -22, m2: 8},
  grab: {t: 6, a1: 95, a2: 100, b1: -10, b2: -14, l1: 8, l2: 0, m1: -8, m2: -2},
  post: {t: -2, a1: 120, a2: 175, b1: -12, b2: -18, l1: 6, l2: 0, m1: -6, m2: 0},
};
const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const mix = (a: Pose, b: Pose, k: number): Pose => {
  const o: Record<string, number> = {};
  (Object.keys(a) as (keyof Pose)[]).forEach((key) => {
    o[key] = a[key] + (b[key] - a[key]) * k;
  });
  return o as unknown as Pose;
};
const poseAt = (f: number, keys: [number, string][]): Pose => {
  if (f <= keys[0][0]) return POSE[keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i][0]) {
      const [f0, p0] = keys[i - 1];
      const [f1, p1] = keys[i];
      return mix(POSE[p0], POSE[p1], ease((f - f0) / Math.max(1, f1 - f0)));
    }
  }
  return POSE[keys[keys.length - 1][1]];
};

// ─── Boneco ───
type FaceT = 'neutral' | 'smirk' | 'angry' | 'worry' | 'smile';
type Kind = 'ana' | 'carlos' | 'bia' | 'filho';
const COR: Record<Kind, string> = {ana: C.ice, carlos: '#FFFFFF', bia: '#8FA0C8', filho: '#F07A90'};
const pt = (x: number, y: number, len: number, ang: number): [number, number] => [x + len * Math.sin((ang * Math.PI) / 180), y + len * Math.cos((ang * Math.PI) / 180)];
const GROUND = 745;

const FaceSvg: React.FC<{c: [number, number]; col: string; face: FaceT; level: number}> = ({c, col, face, level}) => {
  const [x, y] = c;
  const t = {stroke: col, strokeWidth: 6, strokeLinecap: 'round' as const, fill: 'none'};
  const brows =
    face === 'angry' ? (
      <>
        <path d={`M ${x - 30} ${y - 22} L ${x - 8} ${y - 11}`} {...t} />
        <path d={`M ${x + 30} ${y - 22} L ${x + 8} ${y - 11}`} {...t} />
      </>
    ) : face === 'worry' ? (
      <>
        <path d={`M ${x - 30} ${y - 11} L ${x - 8} ${y - 22}`} {...t} />
        <path d={`M ${x + 30} ${y - 11} L ${x + 8} ${y - 22}`} {...t} />
      </>
    ) : face === 'smirk' ? (
      <path d={`M ${x + 6} ${y - 20} L ${x + 30} ${y - 25}`} {...t} />
    ) : null;
  const mouth = level > 0.1 ? (
    <ellipse cx={x} cy={y + 18 + 4 * level} rx={7 + 7 * level} ry={3 + 12 * level} fill={C.navyDeep} stroke={col} strokeWidth={5} />
  ) : face === 'smile' ? (
    <path d={`M ${x - 14} ${y + 14} Q ${x} ${y + 30} ${x + 14} ${y + 14}`} {...t} />
  ) : face === 'smirk' ? (
    <path d={`M ${x - 12} ${y + 18} Q ${x + 4} ${y + 24} ${x + 16} ${y + 8}`} {...t} />
  ) : face === 'angry' ? (
    <path d={`M ${x - 12} ${y + 25} Q ${x} ${y + 14} ${x + 12} ${y + 25}`} {...t} />
  ) : face === 'worry' ? (
    <path d={`M ${x - 12} ${y + 22} Q ${x - 6} ${y + 16} ${x} ${y + 22} T ${x + 12} ${y + 22}`} {...t} />
  ) : (
    <path d={`M ${x - 10} ${y + 20} L ${x + 10} ${y + 20}`} {...t} />
  );
  return (
    <>
      <circle cx={x - 16} cy={y - 2} r={5.5} fill={col} />
      <circle cx={x + 16} cy={y - 2} r={5.5} fill={col} />
      {brows}
      {mouth}
    </>
  );
};

const Boneco: React.FC<{kind: Kind; x: number; pose: Pose; face: FaceT; mouth?: number; flip?: boolean; s?: number; phone?: boolean; sweat?: boolean; lift?: number}> = ({
  kind,
  x,
  pose,
  face,
  mouth = 0,
  flip = false,
  s = 1.12,
  phone = false,
  sweat = false,
  lift = 0,
}) => {
  const frame = useCurrentFrame();
  const col = COR[kind];
  const S: [number, number] = [0, -148];
  const e1 = pt(S[0], S[1], 78, pose.a1);
  const h1 = pt(e1[0], e1[1], 72, pose.a2);
  const e2 = pt(S[0], S[1], 78, pose.b1);
  const h2 = pt(e2[0], e2[1], 72, pose.b2);
  const k1 = pt(8, 0, 104, pose.l1);
  const f1 = pt(k1[0], k1[1], 104, pose.l2);
  const k2 = pt(-8, 0, 104, pose.m1);
  const f2 = pt(k2[0], k2[1], 104, pose.m2);
  const hc: [number, number] = [0, -221];
  const line = {stroke: col, strokeWidth: 13, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none'};
  const blink = Math.floor(frame / 8) % 2 === 0;
  return (
    <g transform={`translate(${x}, ${GROUND - 208 * s - lift}) scale(${(flip ? -1 : 1) * s}, ${s})`}>
      <ellipse cx={0} cy={210 + lift / s} rx={95} ry={14} fill="rgba(0,0,0,0.28)" />
      <polyline points={`8,0 ${k1[0]},${k1[1]} ${f1[0]},${f1[1]}`} {...line} />
      <polyline points={`-8,0 ${k2[0]},${k2[1]} ${f2[0]},${f2[1]}`} {...line} />
      <g transform={`rotate(${pose.t})`}>
        <polyline points={`${S[0]},${S[1]} ${e2[0]},${e2[1]} ${h2[0]},${h2[1]}`} {...line} />
        <line x1={0} y1={0} x2={0} y2={-165} {...line} />
        {kind === 'carlos' && <polygon points="0,-150 -11,-134 0,-100 11,-134" fill={C.bordoLight} />}
        <polyline points={`${S[0]},${S[1]} ${e1[0]},${e1[1]} ${h1[0]},${h1[1]}`} {...line} />
        {phone && (
          <g transform={`translate(${h1[0]}, ${h1[1]}) rotate(${pose.a2 - 180})`}>
            <rect x={-19} y={-60} width={38} height={64} rx={8} fill={C.navyDeep} stroke="#fff" strokeWidth={5} />
            <circle cx={0} cy={-46} r={6} fill={C.bordoLight} opacity={blink ? 1 : 0.25} />
          </g>
        )}
        <circle cx={hc[0]} cy={hc[1]} r={50} fill={C.navyDeep} stroke={col} strokeWidth={13} />
        {kind === 'ana' && (
          <>
            <path d={`M ${hc[0] + 30} ${hc[1] - 36} Q ${hc[0] + 86} ${hc[1] - 38} ${hc[0] + 70} ${hc[1] + 24}`} {...line} strokeWidth={10} />
            <path d={`M ${hc[0] - 44} ${hc[1] - 14} Q ${hc[0]} ${hc[1] - 76} ${hc[0] + 44} ${hc[1] - 14}`} {...line} strokeWidth={9} />
          </>
        )}
        {kind === 'carlos' && (
          <>
            <line x1={hc[0] - 22} y1={hc[1] - 52} x2={hc[0] - 30} y2={hc[1] - 74} {...line} strokeWidth={9} />
            <line x1={hc[0]} y1={hc[1] - 56} x2={hc[0]} y2={hc[1] - 80} {...line} strokeWidth={9} />
            <line x1={hc[0] + 22} y1={hc[1] - 52} x2={hc[0] + 32} y2={hc[1] - 74} {...line} strokeWidth={9} />
          </>
        )}
        {kind === 'filho' && (
          <>
            <path d={`M ${hc[0] - 48} ${hc[1] - 18} Q ${hc[0]} ${hc[1] - 82} ${hc[0] + 48} ${hc[1] - 18} Z`} fill={col} />
            <path d={`M ${hc[0] - 40} ${hc[1] - 22} L ${hc[0] - 88} ${hc[1] - 14}`} {...line} strokeWidth={11} />
          </>
        )}
        {kind === 'bia' && (
          <>
            <path d={`M ${hc[0] - 50} ${hc[1] - 6} Q ${hc[0] - 60} ${hc[1] + 24} ${hc[0] - 42} ${hc[1] + 38}`} {...line} strokeWidth={9} />
            <path d={`M ${hc[0] + 50} ${hc[1] - 6} Q ${hc[0] + 60} ${hc[1] + 24} ${hc[0] + 42} ${hc[1] + 38}`} {...line} strokeWidth={9} />
          </>
        )}
        <FaceSvg c={hc} col={col} face={face} level={mouth} />
        {sweat && (
          <path
            transform={`translate(${hc[0] + 66}, ${hc[1] - 20 + ((frame * 1.2) % 46)})`}
            d="M0,-16 C9,-2 11,8 0,12 C-11,8 -9,-2 0,-16 Z"
            fill={C.ice}
            opacity={1 - ((frame * 1.2) % 46) / 60}
          />
        )}
      </g>
    </g>
  );
};

// ─── Elementos de cena ───
const Stage: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={1080} height={800} viewBox="0 0 1080 800" style={{position: 'absolute', top: 230, left: 0}}>
    <line x1={90} y1={GROUND} x2={990} y2={GROUND} stroke="rgba(150,190,250,0.22)" strokeWidth={4} strokeLinecap="round" />
    {children}
  </svg>
);

const Fundo: React.FC = () => (
  <AbsoluteFill style={{background: `linear-gradient(180deg, ${C.navyDeep} 0%, ${C.navy} 62%, #12285C 100%)`}}>
    <div style={{position: 'absolute', right: -110, bottom: 110, fontFamily: FONT, fontWeight: 900, fontSize: 1100, lineHeight: 1, color: 'rgba(150,190,250,0.07)'}}>§</div>
  </AbsoluteFill>
);

const Topo: React.FC = () => (
  <>
    <div style={{position: 'absolute', top: 110, left: 70, display: 'flex', alignItems: 'center', gap: 18}}>
      <div style={{background: '#fff', color: C.navy, fontFamily: FONT, fontWeight: 800, fontSize: 30, padding: '12px 26px', borderRadius: 40}}>JC JURÍDICO</div>
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 26, color: C.ice, letterSpacing: 2}}>PARA ADVOGADOS</div>
    </div>
    <Img src={staticFile('logo_white.png')} style={{position: 'absolute', top: 70, right: 70, height: 110}} />
  </>
);

const Badge: React.FC<{x: number; y: number; ok: boolean; at: number; label: string}> = ({x, y, ok, at, label}) => {
  const frame = useCurrentFrame();
  const k = spring({frame: frame - at, fps: 30, config: {damping: 9, stiffness: 170}});
  const col = ok ? '#22A97A' : C.bordoLight;
  return (
    <g transform={`translate(${x}, ${y}) scale(${k})`} opacity={Math.min(1, k * 2)}>
      <circle r={66} fill={col} stroke="#fff" strokeWidth={7} />
      {ok ? <path d="M -30 2 L -10 24 L 32 -20" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M -26 -26 L 26 26 M 26 -26 L -26 26" stroke="#fff" strokeWidth={14} strokeLinecap="round" />}
      <rect x={-Math.max(96, label.length * 10 + 30)} y={84} width={Math.max(192, label.length * 20 + 60)} height={46} rx={23} fill="#fff" />
      <text x={0} y={116} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.navy}>
        {label}
      </text>
    </g>
  );
};

const Base: React.FC<{texto: string; sub?: string; at?: number}> = ({texto, sub, at = 20}) => {
  const frame = useCurrentFrame();
  const k = spring({frame: frame - at, fps: 30, config: {damping: 16, stiffness: 150}});
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: 1545, opacity: k, transform: `translateY(${(1 - k) * 40}px)`, background: C.navy, border: '2px solid rgba(150,190,250,0.4)', borderRadius: 26, padding: '24px 34px 26px 44px', boxShadow: '0 16px 40px rgba(0,0,0,0.4)'}}>
      <div style={{position: 'absolute', left: 0, top: 22, bottom: 22, width: 10, borderRadius: 5, background: C.bordoLight}} />
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 20, letterSpacing: 6, color: C.ice}}>BASE LEGAL</div>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 40, color: '#fff', marginTop: 8}}>{texto}</div>
      {sub && <div style={{fontFamily: FONT, fontWeight: 500, fontSize: 28, color: C.soft, marginTop: 4}}>{sub}</div>}
    </div>
  );
};



// ─── Linha do tempo ───
const W = (d: Esq, at: At) => {
  const c = d.clips[Math.min(at[0], d.clips.length - 1)];
  return c.at + (c.words[Math.min(at[1], c.words.length - 1)]?.f ?? 0);
};
const fim = (c: Clip) => c.at + c.frames;
const boca = (d: Esq, quem: string, g: number) => {
  const fr = g - (g % 2);
  const c = d.clips.find((x) => x.quem === quem && fr >= x.at && fr < fim(x));
  if (!c) return 0;
  const i = fr - c.at;
  const e = c.env;
  const v = 0.5 * (e[i] ?? 0) + 0.3 * (e[i - 1] ?? 0) + 0.2 * (e[i - 2] ?? 0);
  return cl((v - 0.08) / 0.75);
};

// ─── Ícones dos cartões ───
const Ico: React.FC<{icon: string}> = ({icon}) => {
  const p = {stroke: '#fff', strokeWidth: 7, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const f = useCurrentFrame();
  return (
    <g>
      <circle r={36} fill={C.bordoLight} />
      <g {...p}>
        {icon === 'calc' && (
          <>
            <rect x={-18} y={-24} width={36} height={48} rx={6} />
            <path d="M -10 -14 L 10 -14 M -9 0 L -7 0 M 1 0 L 3 0 M 9 0 L 9 0 M -9 12 L -7 12 M 1 12 L 3 12" />
          </>
        )}
        {icon === 'doc' && (
          <>
            <path d="M -16 -24 L 8 -24 L 18 -14 L 18 24 L -16 24 Z" />
            <path d="M -8 -6 L 10 -6 M -8 6 L 10 6" />
          </>
        )}
        {icon === 'clock' && (
          <>
            <circle r={22} />
            <path d="M 0 0 L 0 -14" transform={`rotate(${f * 6})`} />
            <path d="M 0 0 L 10 0" />
          </>
        )}
        {icon === 'calendar' && (
          <>
            <rect x={-22} y={-18} width={44} height={40} rx={6} />
            <path d="M -22 -6 L 22 -6 M -10 -26 L -10 -12 M 10 -26 L 10 -12" />
          </>
        )}
        {icon === 'alert' && (
          <>
            <path d="M 0 -24 L 24 20 L -24 20 Z" />
            <path d="M 0 -8 L 0 6" />
            <circle cy={13} r={2} fill="#fff" />
          </>
        )}
        {icon === 'gavel' && (
          <>
            <g transform="rotate(-40)">
              <rect x={-22} y={-24} width={44} height={22} rx={5} fill="#fff" />
              <path d="M 0 -2 L 0 26" />
            </g>
            <path d="M -20 26 L 16 26" />
          </>
        )}
        {icon === 'money' && (
          <text y={11} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill="#fff" stroke="none">
            R$
          </text>
        )}
        {icon === 'check' && <path d="M -16 0 L -4 12 L 18 -12" />}
        {icon === 'users' && (
          <>
            <circle cx={-8} cy={-8} r={9} />
            <path d="M -24 20 Q -8 0 8 20" />
            <circle cx={12} cy={-4} r={7} />
            <path d="M 6 20 Q 14 6 24 18" />
          </>
        )}
      </g>
    </g>
  );
};

const TileTop: React.FC<{at: number; titulo: string; sub: string; icon: string}> = ({at, titulo, sub, icon}) => {
  const frame = useCurrentFrame();
  const k = spring({frame: frame - at, fps: 30, config: {damping: 14, stiffness: 150}});
  return (
    <g transform={`translate(${300}, ${14 - (1 - k) * 40})`} opacity={k}>
      <rect width={480} height={120} rx={24} fill="rgba(14,29,63,0.94)" stroke={C.ice} strokeWidth={3} />
      <g transform="translate(62, 60) scale(0.85)">
        <Ico icon={icon} />
      </g>
      <text x={118} y={54} fontFamily={FONT} fontWeight={800} fontSize={titulo.length > 20 ? 24 : 28} fill="#fff">
        {titulo}
      </text>
      <text x={118} y={90} fontFamily={FONT} fontWeight={500} fontSize={22} fill={C.soft}>
        {sub}
      </text>
    </g>
  );
};

// Notebook com a tela do sistema (HTML para a imagem carregar antes do quadro ser renderizado)
const Notebook: React.FC<{imgs: string[]; de: number; ate: number}> = ({imgs, de, ate}) => {
  const g = useG();
  const f = useCurrentFrame();
  const ini = useContext(Ctx);
  const k = spring({frame: f - (de - ini) + 10, fps: 30, config: {damping: 14, stiffness: 150}});
  const passo = Math.max(1, (ate - de) / Math.max(1, imgs.length - 1));
  const i = Math.max(0, Math.min(imgs.length - 1, Math.floor((g - de) / passo)));
  return (
    <div style={{position: 'absolute', left: 190, top: 330, width: 700, opacity: k, transform: `translateY(${(1 - k) * 60}px) scale(${0.9 + 0.1 * k})`}}>
      <div style={{background: '#0B1530', border: '10px solid #1E2C55', borderRadius: 18, overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.5)'}}>
        <Img src={staticFile(imgs[i])} style={{width: '100%', display: 'block'}} />
      </div>
      <div style={{height: 18, margin: '0 -30px', background: 'linear-gradient(#C8D3EC,#97A6C9)', borderRadius: '0 0 16px 16px'}} />
    </div>
  );
};

const Neon: React.FC<{txt: string; sub?: string; k: number}> = ({txt, sub, k}) => (
  <div style={{position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', opacity: cl(k * 1.5), transform: `scale(${0.7 + 0.3 * k})`}}>
    <div style={{display: 'inline-block', background: 'rgba(7,15,40,0.9)', border: `4px solid ${C.ice}`, borderRadius: 22, padding: '18px 40px', boxShadow: `0 0 34px ${C.ice}`}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 76, color: '#fff', textShadow: `0 0 16px ${C.ice}`}}>{txt}</div>
      {sub && <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 4, color: C.ice}}>{sub}</div>}
    </div>
  </div>
);

const Karaoke: React.FC = () => {
  const d = useD();
  const g = useG();
  const c = d.clips.find((x) => g >= x.at - 2 && g < fim(x) + 10);
  if (!c) return null;
  const nome = c.quem === 'A' ? 'ANA' : c.quem === 'C' ? 'CARLOS' : 'LUCAS';
  let hi = false;
  return (
    <div style={{position: 'absolute', top: 1010, left: 60, right: 60, textAlign: 'center'}}>
      <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,0.1)', borderRadius: 30, padding: '8px 22px', marginBottom: 16}}>
        <div style={{width: 18, height: 18, borderRadius: 9, background: c.quem === 'A' ? C.ice : '#fff'}} />
        <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 28, color: '#fff', letterSpacing: 2}}>{nome}</span>
      </div>
      <div style={{fontFamily: FONT, fontWeight: 800, fontSize: c.words.length > 20 ? 54 : 62, lineHeight: 1.3}}>
        {c.words.map((w, i) => {
          const ini = c.at + w.f;
          const dito = g >= ini;
          if (w.w.startsWith('**')) hi = true;
          const on = hi;
          if (w.w.replace(/[.,:;?!…"”]+$/, '').endsWith('**')) hi = false;
          const k = spring({frame: g - ini, fps: 30, config: {damping: 12, stiffness: 260}});
          return (
            <span key={i} style={{display: 'inline-block', margin: '2px 0', padding: '0 9px', borderRadius: 10, color: '#fff', opacity: dito ? 1 : 0.28, background: on && dito ? C.bordoLight : 'transparent', transform: `translateY(${dito ? (1 - k) * 12 : 0}px)`}}>
              {w.w.replace(/\*\*/g, '')}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Sfx: React.FC<{at: number; s: string; v?: number}> = ({at, s, v = 0.5}) => {
  const ini = useContext(Ctx);
  if (at - ini < 0) return null;
  return (
    <Sequence from={at - ini} layout="none">
      <Audio src={staticFile(`sfx/${s}.wav`)} volume={v} />
    </Sequence>
  );
};

const Relogio: React.FC<{hora: string}> = ({hora}) => (
  <g transform="translate(40, 20)">
    <path d="M 0 -30 A 30 30 0 1 0 30 0 A 23 23 0 1 1 0 -30 Z" fill="#fff" transform="translate(30, 40)" />
    <text x={80} y={72} fontFamily={FONT} fontWeight={900} fontSize={72} fill={C.ice}>
      {hora}
    </text>
  </g>
);

const Salve: React.FC<{at: number}> = ({at}) => {
  const f = useCurrentFrame();
  const k = spring({frame: f - at, fps: 30, config: {damping: 10, stiffness: 160}});
  return (
    <g transform={`translate(540, 215) scale(${Math.max(0.01, k)})`} opacity={cl(k * 2)}>
      <rect x={-140} y={-38} width={280} height={76} rx={38} fill="#fff" />
      <path d="M -86 -18 L -50 -18 L -50 22 L -68 10 L -86 22 Z" fill={C.bordoLight} />
      <text x={-30} y={12} fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.navy}>
        SALVE
      </text>
    </g>
  );
};

// ─── Cena genérica ───
const CenaEsq: React.FC<{c: CenaCfg}> = ({c}) => {
  const d = useD();
  const g = useG();
  const ini = c.ini;
  const clips = d.clips.filter((x) => x.cena === c.id);
  const poseDe = (q: 'A' | 'C') => {
    const base = c.pose?.[q] ?? 'idle';
    const fala = c.fala_pose?.[q] ?? (q === 'A' ? 'point' : 'shrug');
    const keys: [number, string][] = [[ini, base]];
    clips.filter((x) => x.quem === q).forEach((x) => {
      keys.push([x.at - 6, base], [x.at + 8, fala], [fim(x), fala], [fim(x) + 12, base]);
    });
    keys.sort((a, b) => a[0] - b[0]);
    return poseAt(g, keys);
  };
  const tiles = c.tiles ?? [];
  const tAt = tiles.map((t) => W(d, t.at));
  const tAtual = tAt.reduce((acc, t, i) => (g >= t - 4 ? i : acc), -1);
  const tAte = tAtual >= 0 && tiles[tAtual].ate ? W(d, tiles[tAtual].ate!) : Infinity;
  const tela = c.tela ? {de: W(d, c.tela.de), ate: W(d, c.tela.ate)} : null;
  const neonAte = c.neon ? W(d, c.neon.ate) : 0;
  const kNeon = c.neon ? spring({frame: g - ini - 4, fps: 30, config: {damping: 10, stiffness: 180}}) * (1 - cl((g - neonAte + 4) / 8)) : 0;
  const bAt = c.badge ? W(d, c.badge.at) : 0;
  const xA = c.tela ? 105 : 200;
  const xC = c.tela ? 975 : 880;
  return (
    <AbsoluteFill>
      <Fundo />
      <Topo />
      <Stage>
        {c.relogio && <Relogio hora={c.relogio} />}
        <Boneco kind="ana" x={xA} pose={poseDe('A')} face={(c.face?.A ?? 'smile') as FaceT} mouth={boca(d, 'A', g)} phone={!!c.phone?.A} sweat={c.sweat === 'A'} s={1.0} />
        <Boneco kind="carlos" x={xC} flip pose={poseDe('C')} face={(c.face?.C ?? 'neutral') as FaceT} mouth={boca(d, 'C', g)} phone={!!c.phone?.C} sweat={c.sweat === 'C'} s={1.0} />
        {tAtual >= 0 && g < tAte && <TileTop key={tAtual} at={tAt[tAtual] - ini} titulo={tiles[tAtual].titulo} sub={tiles[tAtual].sub} icon={tiles[tAtual].icon} />}
        {c.badge && g >= bAt - 2 && <Badge x={540} y={tela ? 120 : 270} ok={c.badge.ok} at={bAt - ini} label={c.badge.label} />}
        {c.salve && <Salve at={W(d, c.salve) - ini} />}
      </Stage>
      {tela && g >= tela.de - 12 && c.tela && <Notebook imgs={c.tela.imgs} de={tela.de} ate={tela.ate} />}
      {c.neon && kNeon > 0.01 && <Neon txt={c.neon.txt} sub={c.neon.sub} k={kNeon} />}
      {c.base && <Base texto={c.base.texto} sub={c.base.sub} at={W(d, c.base.at) - ini} />}
      <Karaoke />
      <Sfx at={ini} s="whoosh" v={0.45} />
      {c.neon && <Sfx at={ini + 4} s="boom" v={0.6} />}
      {tAt.map((t, i) => (
        <Sfx key={`t${i}`} at={t} s="pop" v={0.55} />
      ))}
      {c.badge && <Sfx at={bAt} s="stamp" v={0.7} />}
      {c.salve && <Sfx at={W(d, c.salve)} s="pop" v={0.7} />}
      {tela && <Sfx at={tela.ate} s="kaching" v={0.5} />}
      {(c.sfx ?? []).map(([n, k, s, v], i) => (
        <Sfx key={`s${i}`} at={W(d, [n, k])} s={s} v={v} />
      ))}
    </AbsoluteFill>
  );
};

const Capa: React.FC = () => {
  const d = useD();
  const f = useCurrentFrame();
  const n = Math.min(d.titulo.length, Math.floor(f / 2));
  const blink = Math.floor(f / 10) % 2 === 0;
  return (
    <AbsoluteFill style={{background: '#05070F', justifyContent: 'center', alignItems: 'center'}}>
      <div style={{position: 'absolute', top: 130, left: 80, fontFamily: FONT, fontWeight: 900, fontSize: 34, letterSpacing: 4, color: C.ice}}>PARA ADVOGADOS</div>
      <div style={{fontFamily: marker.fontFamily, fontSize: d.titulo.length > 20 ? 70 : 84, color: C.ice, textAlign: 'center', whiteSpace: 'nowrap'}}>
        {d.titulo.slice(0, n)}
        <span style={{opacity: blink ? 1 : 0}}>|</span>
      </div>
      <div style={{fontFamily: marker.fontFamily, fontSize: 54, color: '#fff', marginTop: 26, opacity: interpolate(f, [44, 58], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>by: JC Jurídico</div>
    </AbsoluteFill>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const k = spring({frame: f, fps: 30, config: {damping: 16}});
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${C.navyDeep}, ${C.navy})`, justifyContent: 'center', alignItems: 'center'}}>
      <div style={{transform: `scale(${0.9 + 0.1 * k})`, opacity: k, textAlign: 'center'}}>
        <Img src={staticFile('logo_white.png')} style={{height: 260}} />
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 56, color: '#fff', marginTop: 36}}>Cálculos, prazos e gestão</div>
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 56, color: C.ice}}>do escritório num só lugar</div>
        <div style={{display: 'inline-block', marginTop: 40, background: C.bordoLight, borderRadius: 40, padding: '16px 40px', fontFamily: FONT, fontWeight: 900, fontSize: 40, color: '#fff'}}>30 DIAS GRÁTIS · LINK NA BIO</div>
      </div>
    </AbsoluteFill>
  );
};

export const Esquete: React.FC<{d: Esq; music?: string}> = ({d, music = 'music/pixabay-sneaky-quirky.mp3'}) => (
  <DCtx.Provider value={d}>
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence from={0} durationInFrames={d.capa}>
        <Capa />
        {Array.from({length: Math.ceil(d.titulo.length / 2) + 1}).map((_, i) => (
          <Sequence key={i} from={i * 4} durationInFrames={6} layout="none">
            <Audio src={staticFile('sfx/tap.wav')} volume={0.45} />
          </Sequence>
        ))}
      </Sequence>
      {d.cenas.map((c) => (
        <Sequence key={c.id} from={c.ini} durationInFrames={c.fim - c.ini}>
          <Ctx.Provider value={c.ini}>
            <CenaEsq c={c} />
          </Ctx.Provider>
        </Sequence>
      ))}
      <Sequence from={d.total - d.outro} durationInFrames={d.outro}>
        <Outro />
        <Audio src={staticFile('sfx/whoosh.wav')} volume={0.5} />
      </Sequence>
      {d.clips.map((c) => (
        <Sequence key={c.n} from={c.at} durationInFrames={c.frames + 6} layout="none">
          <Audio src={staticFile(c.src)} />
        </Sequence>
      ))}
      <Audio
        src={staticFile(music)}
        volume={(f) => {
          const falando = d.clips.some((c) => f >= c.at - 4 && f < c.at + c.frames + 4);
          const base = interpolate(f, [0, 15, d.total - 45, d.total - 4], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return base * (falando ? 0.07 : 0.13);
        }}
      />
    </AbsoluteFill>
  </DCtx.Provider>
);
