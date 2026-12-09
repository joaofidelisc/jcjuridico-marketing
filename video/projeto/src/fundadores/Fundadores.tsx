import React from 'react';
import {AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import falas from './falas.json';
import {C, FONT} from '../theme';

// Vídeo de lançamento do cupom FUNDADOR (condição de fim de ano): tipografia animada, telas reais do sistema, narrador e trilha corporativa.
// Linha do tempo gerada por voz/gerar_fundadores.py (falas.json). Música: AtlasAudio, "Inspiring Business" (Pixabay, livre).

type Clip = {n: number; at: number; frames: number; src: string; cena: string; texto: string};
const D = falas as unknown as {intro: number; outro: number; total: number; clips: Clip[]};
export const FUNDADORES_TOTAL = D.total;
const ini = (i: number) => (i === 0 ? 0 : D.clips[i].at - 8);
const fim = (i: number) => (i === D.clips.length - 1 ? D.total - D.outro : D.clips[i + 1].at - 8);
const cl = (x: number) => Math.max(0, Math.min(1, x));
const sp = (f: number, at: number, damping = 200, stiffness = 120) => spring({frame: f - at, fps: 30, config: {damping, stiffness}});

const Fundo: React.FC = () => {
  const f = useCurrentFrame();
  const x = interpolate(f % 240, [0, 240], [-600, 1700]);
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, #1B3A7A 0%, ${C.navy} 48%, ${C.navyDeep} 100%)`}}>
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(150,190,250,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(150,190,250,0.06) 1px, transparent 1px)', backgroundSize: '72px 72px', maskImage: 'radial-gradient(ellipse at 50% 40%, black 30%, transparent 75%)'}} />
      <div style={{position: 'absolute', top: -200, left: x, width: 260, height: 2400, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, transparent, rgba(150,190,250,0.10), transparent)'}} />
    </AbsoluteFill>
  );
};

const Topo: React.FC = () => (
  <div style={{position: 'absolute', top: 80, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
    <Img src={staticFile('logo_white.png')} style={{height: 96}} />
  </div>
);

const Legenda: React.FC<{c: Clip}> = ({c}) => {
  const f = useCurrentFrame();
  const g = f + 0;
  const k = cl((g - (c.at - ini(c.n))) / 8) * (1 - cl((g - (c.at - ini(c.n) + c.frames + 6)) / 8));
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1500, textAlign: 'center', opacity: k}}>
      <span style={{fontFamily: FONT, fontWeight: 600, fontSize: 40, lineHeight: 1.45, color: '#fff', background: 'rgba(7,15,40,0.55)', padding: '6px 16px', borderRadius: 12, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{c.texto}</span>
    </div>
  );
};

// Janela de navegador com a tela do sistema e zoom lento
const Janela: React.FC<{src: string; w: number; x: number; y: number; at?: number; rot?: number; label?: string}> = ({src, w, x, y, at = 0, rot = 0, label = 'jcjuridico.com.br'}) => {
  const f = useCurrentFrame();
  const k = sp(f, at, 18, 110);
  const z = interpolate(f, [at, at + 200], [1, 1.07], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, opacity: cl(k * 1.4), transform: `translateY(${(1 - k) * 90}px) rotate(${rot}deg) scale(${0.92 + 0.08 * k})`, borderRadius: 22, overflow: 'hidden', background: '#fff', boxShadow: '0 40px 90px rgba(0,0,0,0.45)'}}>
      <div style={{height: 44, background: '#EEF1F7', display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px'}}>
        {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
          <div key={c} style={{width: 13, height: 13, borderRadius: 7, background: c}} />
        ))}
        <div style={{marginLeft: 12, flex: 1, height: 26, borderRadius: 13, background: '#fff', fontFamily: FONT, fontSize: 16, color: '#5A6478', display: 'flex', alignItems: 'center', paddingLeft: 14}}>{label}</div>
      </div>
      <div style={{overflow: 'hidden'}}>
        <Img src={staticFile(src)} style={{width: '100%', display: 'block', transform: `scale(${z})`, transformOrigin: '30% 20%'}} />
      </div>
    </div>
  );
};

const Chip: React.FC<{txt: string; at: number}> = ({txt, at}) => {
  const f = useCurrentFrame();
  const k = sp(f, at, 12, 180);
  return (
    <div style={{display: 'inline-block', margin: '0 10px 16px', opacity: cl(k * 1.5), transform: `translateY(${(1 - k) * 30}px)`, border: `2px solid ${C.ice}`, background: 'rgba(150,190,250,0.12)', color: '#fff', borderRadius: 40, padding: '14px 30px', fontFamily: FONT, fontWeight: 800, fontSize: 34}}>
      {txt}
    </div>
  );
};

const Titulo: React.FC<{l1: string; l2: string; at?: number; top?: number; size?: number}> = ({l1, l2, at = 4, top = 300, size = 96}) => {
  const f = useCurrentFrame();
  const a = sp(f, at);
  const b = sp(f, at + 6);
  return (
    <div style={{position: 'absolute', top, left: 0, right: 0, textAlign: 'center', fontFamily: FONT}}>
      <div style={{overflow: 'hidden'}}>
        <div style={{transform: `translateY(${(1 - a) * 100}%)`, fontWeight: 500, fontSize: size * 0.5, letterSpacing: 10, color: C.ice}}>{l1}</div>
      </div>
      <div style={{overflow: 'hidden'}}>
        <div style={{transform: `translateY(${(1 - b) * 100}%)`, fontWeight: 900, fontSize: size, color: '#fff', lineHeight: 1.08}}>{l2}</div>
      </div>
    </div>
  );
};

// ─── Cenas ───
const Turma: React.FC = () => {
  const f = useCurrentFrame();
  const k = sp(f, 34, 13, 150);
  return (
    <>
      <Titulo l1="CONDIÇÃO ESPECIAL" l2="FIM DE ANO" top={400} size={128} at={6} />
      <div style={{position: 'absolute', top: 760, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: cl(k * 1.5), transform: `scale(${0.85 + 0.15 * k})`}}>
        <div style={{width: 360, borderRadius: 34, overflow: 'hidden', background: '#fff', boxShadow: '0 40px 100px rgba(0,0,0,0.5)', textAlign: 'center', fontFamily: FONT}}>
          <div style={{background: C.bordoLight, color: '#fff', fontWeight: 800, fontSize: 34, letterSpacing: 6, padding: '18px 0'}}>DEZEMBRO</div>
          <div style={{color: C.navy, fontWeight: 900, fontSize: 190, lineHeight: 1.1, padding: '10px 0 24px'}}>31</div>
        </div>
      </div>
      <div style={{position: 'absolute', top: 1250, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 40, letterSpacing: 6, color: C.ice, opacity: sp(f, 70)}}>CUPOM FUNDADOR</div>
    </>
  );
};

const Desconto: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(40 * interpolate(f, [6, 40], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3)}));
  const risca = cl((f - 70) / 14);
  const kp = sp(f, 80, 14, 160);
  return (
    <>
      <div style={{position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 340, lineHeight: 1, color: '#fff', textShadow: `0 0 60px rgba(150,190,250,0.45)`}}>
        {n}
        <span style={{fontSize: 200, color: C.ice}}>%</span>
      </div>
      <div style={{position: 'absolute', top: 660, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 36, color: C.soft, opacity: sp(f, 30)}}>de desconto enquanto a assinatura estiver ativa</div>
      <div style={{position: 'absolute', top: 820, left: 110, right: 110, background: '#fff', borderRadius: 30, padding: '36px 44px', boxShadow: '0 30px 80px rgba(0,0,0,0.4)', opacity: cl(sp(f, 50) * 1.4), transform: `translateY(${(1 - sp(f, 50)) * 60}px)`}}>
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 32, color: C.navy}}>Plano Profissional</div>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 26, marginTop: 14}}>
          <div style={{position: 'relative', fontFamily: FONT, fontWeight: 700, fontSize: 52, color: '#8A93A8', whiteSpace: 'nowrap'}}>
            R$ 179
            <div style={{position: 'absolute', left: -6, top: '52%', height: 6, width: `${risca * 110}%`, background: C.bordoLight, borderRadius: 3}} />
          </div>
          <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 80, color: C.bordo, whiteSpace: 'nowrap', transform: `scale(${0.6 + 0.4 * kp})`, opacity: cl(kp * 2), transformOrigin: 'left center'}}>
            R$ 107,40<span style={{fontSize: 30, color: '#5A6478', fontWeight: 600}}>/mês</span>
          </div>
        </div>
      </div>
    </>
  );
};

const Calculos: React.FC = () => (
  <>
    <Titulo l1="CÁLCULOS JURÍDICOS" l2="18 cálculos, 6 áreas" top={230} size={80} />
    <Janela src="telas/calculos.jpg" w={940} x={70} y={520} at={10} />
    <div style={{position: 'absolute', top: 1120, left: 40, right: 40, textAlign: 'center'}}>
      <Chip txt="Previdenciário" at={40} />
      <Chip txt="Trabalhista" at={50} />
      <Chip txt="Cível" at={60} />
      <Chip txt="PDF com sua marca" at={80} />
    </div>
  </>
);

const Gestao: React.FC = () => (
  <>
    <Titulo l1="GESTÃO DO ESCRITÓRIO" l2="Tudo num só lugar" top={230} size={80} />
    <Janela src="telas/agenda_s1.jpg" w={760} x={40} y={540} at={8} rot={-3} label="Agenda" />
    <Janela src="telas/crm.jpg" w={760} x={280} y={760} at={40} rot={2} label="Clientes" />
    <Janela src="telas/financeiro.jpg" w={760} x={120} y={990} at={72} rot={-1} label="Financeiro" />
  </>
);

const Bolha: React.FC<{txt: string; at: number; ia?: boolean}> = ({txt, at, ia}) => {
  const f = useCurrentFrame();
  const k = sp(f, at, 14, 170);
  return (
    <div style={{display: 'flex', justifyContent: ia ? 'flex-start' : 'flex-end', marginBottom: 26, opacity: cl(k * 1.5), transform: `translateY(${(1 - k) * 30}px)`}}>
      <div style={{maxWidth: 700, background: ia ? '#fff' : C.bordoLight, color: ia ? C.navy : '#fff', borderRadius: 28, padding: '24px 30px', fontFamily: FONT, fontWeight: ia ? 600 : 700, fontSize: 34, lineHeight: 1.35}}>{txt}</div>
    </div>
  );
};

const IA: React.FC = () => {
  const f = useCurrentFrame();
  const k = sp(f, 4, 14, 140);
  return (
    <>
      <Titulo l1="INTELIGÊNCIA ARTIFICIAL" l2="AdvogAI" top={230} size={96} />
      <div style={{position: 'absolute', top: 500, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${k})`}}>
        <div style={{width: 200, height: 200, borderRadius: 100, overflow: 'hidden', border: `6px solid ${C.ice}`, background: C.soft, boxShadow: `0 0 50px rgba(150,190,250,0.5)`}}>
          <Img src={staticFile('advogai/avatar-sem-fundo.png')} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} />
        </div>
      </div>
      <div style={{position: 'absolute', top: 760, left: 90, right: 90}}>
        <Bolha txt="Qual o prazo para contestar no procedimento comum?" at={30} />
        <Bolha txt="15 dias úteis, conforme o art. 335 do CPC. Quer que eu lance o prazo na agenda?" at={70} ia />
      </div>
    </>
  );
};

const Passos: React.FC = () => {
  const itens: [string, string, string][] = [
    ['1', 'Crie sua conta', 'pelo link na bio'],
    ['2', 'Teste 30 dias grátis', 'com todos os recursos'],
    ['3', 'Assine com o cupom', 'FUNDADOR'],
  ];
  const f = useCurrentFrame();
  return (
    <>
      <Titulo l1="COMO GARANTIR" l2="Três passos" top={260} size={90} />
      <div style={{position: 'absolute', top: 600, left: 110, right: 110}}>
        {itens.map(([n, t, s], i) => {
          const k = sp(f, 20 + i * 22, 16, 150);
          return (
            <div key={n} style={{display: 'flex', alignItems: 'center', gap: 34, marginBottom: 36, background: 'rgba(255,255,255,0.07)', border: '2px solid rgba(150,190,250,0.35)', borderRadius: 28, padding: '30px 36px', opacity: cl(k * 1.4), transform: `translateX(${(1 - k) * 120}px)`}}>
              <div style={{width: 96, height: 96, borderRadius: 48, background: i === 2 ? C.bordoLight : C.ice, color: i === 2 ? '#fff' : C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 52}}>{n}</div>
              <div>
                <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 46, color: '#fff'}}>{t}</div>
                <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 32, color: i === 2 ? C.ice : C.soft}}>{s}</div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};

const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const k = sp(f, 6, 13, 140);
  const pulse = 1 + 0.025 * Math.sin(f / 6);
  return (
    <>
      <div style={{position: 'absolute', top: 360, left: 120, right: 120, transform: `scale(${(0.8 + 0.2 * k) * pulse})`, opacity: cl(k * 1.4)}}>
        <div style={{display: 'flex', background: '#fff', borderRadius: 34, overflow: 'hidden', boxShadow: '0 40px 100px rgba(0,0,0,0.5)'}}>
          <div style={{flex: 1, padding: '46px 40px'}}>
            <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 28, letterSpacing: 6, color: '#5A6478'}}>CUPOM</div>
            <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 80, color: C.navy, lineHeight: 1.05}}>FUNDADOR</div>
          </div>
          <div style={{width: 270, background: C.bordoLight, borderLeft: '6px dashed #fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', fontFamily: FONT}}>
            <div style={{fontWeight: 900, fontSize: 78, lineHeight: 1}}>40%</div>
            <div style={{fontWeight: 700, fontSize: 26, letterSpacing: 4}}>OFF</div>
          </div>
        </div>
      </div>
      <div style={{position: 'absolute', top: 760, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, opacity: sp(f, 30)}}>
        <div style={{fontWeight: 800, fontSize: 52, color: '#fff'}}>Até 31 de dezembro</div>
        <div style={{fontWeight: 600, fontSize: 38, color: C.soft, marginTop: 10}}>para assinaturas feitas no período</div>
      </div>
      <div style={{position: 'absolute', top: 1040, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: sp(f, 50), transform: `scale(${pulse})`}}>
        <div style={{background: C.bordoLight, color: '#fff', borderRadius: 60, padding: '28px 70px', fontFamily: FONT, fontWeight: 900, fontSize: 46, boxShadow: '0 20px 50px rgba(186,40,66,0.5)'}}>LINK NA BIO</div>
      </div>
    </>
  );
};

const CENAS: Record<string, React.FC> = {turma: Turma, desconto: Desconto, calculos: Calculos, gestao: Gestao, ia: IA, passos: Passos, cta: Cta};

const Cena: React.FC<{c: Clip}> = ({c}) => {
  const f = useCurrentFrame();
  const dur = fim(c.n) - ini(c.n);
  const entra = c.n === 0 ? 1 : cl(f / 10);
  const sai = 1 - cl((f - dur) / 10);
  const S = CENAS[c.cena];
  return (
    <AbsoluteFill style={{opacity: Math.min(entra, sai), transform: `translateY(${(1 - entra) * 40}px)`}}>
      <S />
      <Legenda c={c} />
    </AbsoluteFill>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const k = sp(f, 0, 16, 120);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: k}}>
      <Img src={staticFile('logo_white.png')} style={{height: 280, transform: `scale(${0.9 + 0.1 * k})`}} />
      <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 44, color: C.ice, marginTop: 40, letterSpacing: 3}}>jcjuridico.com.br</div>
    </AbsoluteFill>
  );
};

export const Fundadores: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Fundo />
    <Sequence from={0} durationInFrames={D.total - D.outro}>
      <Topo />
    </Sequence>
    {D.clips.map((c) => (
      <Sequence key={c.n} from={ini(c.n)} durationInFrames={fim(c.n) - ini(c.n) + 10}>
        <Cena c={c} />
      </Sequence>
    ))}
    <Sequence from={D.total - D.outro} durationInFrames={D.outro}>
      <Outro />
    </Sequence>
    {D.clips.map((c) => (
      <Sequence key={`v${c.n}`} from={c.at} durationInFrames={c.frames + 6} layout="none">
        <Audio src={staticFile(c.src)} />
      </Sequence>
    ))}
    {D.clips.slice(1).map((c) => (
      <Sequence key={`w${c.n}`} from={ini(c.n) - 4} durationInFrames={20} layout="none">
        <Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} />
      </Sequence>
    ))}
    <Audio
      src={staticFile('music/pixabay-inspiring-business.mp3')}
      volume={(f) => {
        const falando = D.clips.some((c) => f >= c.at - 4 && f < c.at + c.frames + 4);
        const base = interpolate(f, [0, 12, D.total - 50, D.total - 4], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return base * (falando ? 0.16 : 0.32);
      }}
    />
  </AbsoluteFill>
);
