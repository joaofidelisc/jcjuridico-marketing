import React from 'react';
import {AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {C, FONT} from '../theme';

// "JC Jurídico no WhatsApp (em testes)": conversa simulada num celular. O advogado digita e manda áudio; o JC responde
// com agenda, faturamento e agendamento. Dados fictícios. Música: "Tech Explainer Background" (Pixabay, livre).

export const ZAP_TOTAL = 1110;
const AUDIO_FRAMES = 94;
const cl = (x: number) => Math.max(0, Math.min(1, x));
const sp = (f: number, at: number, d = 14, s = 200) => spring({frame: f - at, fps: 30, config: {damping: d, stiffness: s}});

type Msg =
  | {de: 'eu' | 'jc'; tipo: 'texto'; at: number; texto: string; hora: string; digita?: number}
  | {de: 'eu'; tipo: 'audio'; at: number; hora: string; transcricao: string}
  | {de: 'jc'; tipo: 'agenda'; at: number; hora: string}
  | {de: 'jc'; tipo: 'ok'; at: number; hora: string; texto: string};

// at = quadro em que a bolha aparece; digita = quadro em que o advogado começa a digitar no campo de texto
const MSGS: Msg[] = [
  {de: 'eu', tipo: 'texto', at: 160, digita: 100, texto: 'Como está minha agenda essa semana?', hora: '08:12'},
  {de: 'jc', tipo: 'agenda', at: 225, hora: '08:12'},
  {de: 'eu', tipo: 'audio', at: 380, hora: '08:13', transcricao: 'Qual é o meu faturamento até agora, este mês?'},
  {de: 'jc', tipo: 'texto', at: 520, texto: 'Dezembro até hoje: **R$ 18.450,00 recebidos**.\nA receber: R$ 6.200,00 em 3 parcelas, a próxima vence dia 22.', hora: '08:13'},
  {de: 'eu', tipo: 'texto', at: 690, digita: 590, texto: 'Agenda uma consulta com o Carlos Mendes na sexta às 15h', hora: '08:14'},
  {de: 'jc', tipo: 'ok', at: 760, hora: '08:14', texto: 'Consulta com **Carlos Mendes** agendada para **sexta, 15h**. Quer que eu envie a confirmação para ele?'},
  {de: 'eu', tipo: 'texto', at: 860, digita: 825, texto: 'Sim, por favor', hora: '08:14'},
  {de: 'jc', tipo: 'texto', at: 905, texto: 'Confirmação enviada para Carlos Mendes. Mais alguma coisa?', hora: '08:14'},
];
const AUDIO_REC = 300; // começa a gravar
const OUTRO = 980;

const Rico: React.FC<{t: string}> = ({t}) => (
  <>
    {t.split('\n').map((linha, i) => (
      <div key={i}>
        {linha.split('**').map((p, j) => (j % 2 ? <b key={j}>{p}</b> : <span key={j}>{p}</span>))}
      </div>
    ))}
  </>
);

const Check: React.FC = () => (
  <svg width={26} height={16} viewBox="0 0 26 16" style={{marginLeft: 6}}>
    <path d="M1 8 L6 13 L15 2 M10 13 L11 14 L22 2" stroke="#53BDEB" strokeWidth={2.4} fill="none" strokeLinecap="round" />
  </svg>
);

const Bolha: React.FC<{m: Msg}> = ({m}) => {
  const f = useCurrentFrame();
  const k = sp(f, m.at);
  const eu = m.de === 'eu';
  const base: React.CSSProperties = {
    maxWidth: 680, background: eu ? '#D9FDD3' : '#fff', borderRadius: 18, padding: '16px 20px 10px', fontFamily: FONT, fontSize: 34, lineHeight: 1.35,
    color: '#111B21', boxShadow: '0 1px 1px rgba(0,0,0,0.12)', borderTopRightRadius: eu ? 4 : 18, borderTopLeftRadius: eu ? 18 : 4,
  };
  const hora = (
    <div style={{display: 'flex', justifyContent: 'flex-end', alignItems: 'center', fontSize: 20, color: '#667781', marginTop: 4}}>
      {m.hora}
      {eu && <Check />}
    </div>
  );
  let corpo: React.ReactNode;
  if (m.tipo === 'texto' || m.tipo === 'ok') {
    corpo = (
      <>
        {m.tipo === 'ok' && (
          <div style={{display: 'flex', alignItems: 'center', gap: 12, background: '#E7F8EE', borderRadius: 12, padding: '10px 14px', marginBottom: 10}}>
            <div style={{width: 40, height: 40, borderRadius: 20, background: '#25A35A', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <svg width={22} height={22} viewBox="0 0 22 22"><path d="M4 11 L9 16 L18 6" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" /></svg>
            </div>
            <div style={{fontWeight: 800, fontSize: 26, color: '#1B6B3A'}}>Compromisso criado na agenda</div>
          </div>
        )}
        <Rico t={m.texto} />
      </>
    );
  } else if (m.tipo === 'agenda') {
    const itens: [string, string, string][] = [
      ['SEG', '14h', 'Audiência · Maria Souza'],
      ['TER', '10h', 'Consulta · João Pereira'],
      ['QUA', 'até 23h59', 'Prazo: contestação · Silva x Banco'],
      ['QUI', '16h', 'Reunião · Ana Lima'],
    ];
    corpo = (
      <>
        <div>Você tem <b>4 compromissos</b> esta semana:</div>
        {itens.map(([d, h, t], i) => (
          <div key={d} style={{display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, opacity: cl((f - m.at - 6 - i * 6) / 8)}}>
            <div style={{width: 70, textAlign: 'center', background: d === 'QUA' ? '#FDE7EB' : '#EEF2FA', color: d === 'QUA' ? C.bordo : C.navy, borderRadius: 8, fontWeight: 800, fontSize: 22, padding: '4px 0'}}>{d}</div>
            <div style={{fontSize: 30}}>
              <b>{h}</b> · {t}
            </div>
          </div>
        ))}
      </>
    );
  } else {
    // mensagem de áudio: onda + progresso enquanto toca
    const prog = cl((f - m.at - 6) / AUDIO_FRAMES);
    corpo = (
      <>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, width: 480}}>
          <div style={{width: 64, height: 64, borderRadius: 32, background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800}}>
            <svg width={22} height={26} viewBox="0 0 22 26">{prog > 0 && prog < 1 ? <path d="M3 2 H8 V24 H3 Z M14 2 H19 V24 H14 Z" fill="#fff" /> : <path d="M3 2 L20 13 L3 24 Z" fill="#fff" />}</svg>
          </div>
          <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: 4, height: 50}}>
            {Array.from({length: 34}).map((_, i) => (
              <div key={i} style={{flex: 1, height: 8 + ((i * 37) % 11) * 3.6, borderRadius: 3, background: i / 34 < prog ? '#25A35A' : '#A7B4BB'}} />
            ))}
          </div>
        </div>
        <div style={{fontSize: 22, color: '#667781', marginTop: 6}}>0:0{Math.max(1, Math.round((prog * AUDIO_FRAMES) / 30))}</div>
        <div style={{marginTop: 8, fontSize: 24, color: '#3B4A54', fontStyle: 'italic', opacity: cl((f - m.at - AUDIO_FRAMES) / 10), borderTop: '1px solid #C8E6C0', paddingTop: 8}}>
          Transcrição: “{m.transcricao}”
        </div>
      </>
    );
  }
  return (
    <div style={{display: 'flex', justifyContent: eu ? 'flex-end' : 'flex-start', padding: '6px 22px', transform: `scale(${0.85 + 0.15 * k})`, transformOrigin: eu ? 'right bottom' : 'left bottom', opacity: cl(k * 2)}}>
      <div style={base}>
        {corpo}
        {hora}
      </div>
    </div>
  );
};

const Celular: React.FC = () => {
  const f = useCurrentFrame();
  const entra = sp(f, 76, 18, 120);
  const visiveis = MSGS.filter((m) => f >= m.at);
  // JC "digitando..." antes de cada resposta
  const prox = MSGS.find((m) => m.de === 'jc' && f < m.at && f >= m.at - 45 && MSGS.indexOf(m) > 0 && f >= MSGS[MSGS.indexOf(m) - 1].at + 6);
  const status = prox ? 'digitando…' : 'online';
  // campo de texto: o que o advogado está digitando
  const dig = MSGS.find((m) => m.de === 'eu' && m.tipo === 'texto' && m.digita !== undefined && f >= m.digita && f < m.at) as Extract<Msg, {tipo: 'texto'}> | undefined;
  let campo = '';
  if (dig) {
    const n = Math.floor(((f - dig.digita!) / (dig.at - 6 - dig.digita!)) * dig.texto.length);
    campo = dig.texto.slice(0, Math.max(0, Math.min(dig.texto.length, n)));
  }
  const gravando = f >= AUDIO_REC && f < MSGS[2].at;
  const seg = gravando ? Math.floor((f - AUDIO_REC) / 30) : 0;
  return (
    <div style={{position: 'absolute', left: 90, top: 150, width: 900, height: 1620, borderRadius: 70, background: '#0B0F1A', padding: 18, boxShadow: '0 50px 120px rgba(0,0,0,0.55)', transform: `translateY(${(1 - entra) * 1900}px)`}}>
      <div style={{width: '100%', height: '100%', borderRadius: 54, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: '#EFEAE2'}}>
        {/* cabeçalho */}
        <div style={{height: 150, background: '#075E54', display: 'flex', alignItems: 'flex-end', padding: '0 26px 20px', gap: 18}}>
          <svg width={26} height={40} viewBox="0 0 26 40"><path d="M20 4 L6 20 L20 36" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" /></svg>
          <div style={{width: 74, height: 74, borderRadius: 37, background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
            <Img src={staticFile('logo_white.png')} style={{height: 50}} />
          </div>
          <div style={{flex: 1}}>
            <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, color: '#fff'}}>JC Jurídico</div>
            <div style={{fontFamily: FONT, fontSize: 24, color: '#D2EFE9'}}>{status}</div>
          </div>
        </div>
        {/* mensagens (ancoradas embaixo; as antigas sobem) */}
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', overflow: 'hidden', paddingBottom: 12, backgroundImage: 'radial-gradient(rgba(0,0,0,0.035) 2px, transparent 2px)', backgroundSize: '34px 34px'}}>
          {visiveis.map((m, i) => (
            <Bolha key={i} m={m} />
          ))}
          {prox && (
            <div style={{padding: '6px 22px'}}>
              <div style={{display: 'inline-flex', gap: 8, background: '#fff', borderRadius: 18, padding: '18px 22px'}}>
                {[0, 1, 2].map((j) => (
                  <div key={j} style={{width: 12, height: 12, borderRadius: 6, background: '#8696A0', opacity: 0.4 + 0.6 * Math.abs(Math.sin((f + j * 6) / 6))}} />
                ))}
              </div>
            </div>
          )}
        </div>
        {/* barra de digitação */}
        <div style={{height: 120, background: '#F0F2F5', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16}}>
          <div style={{flex: 1, height: 80, borderRadius: 40, background: '#fff', display: 'flex', alignItems: 'center', padding: '0 28px', fontFamily: FONT, fontSize: 28, color: campo ? '#111B21' : '#8696A0', overflow: 'hidden', whiteSpace: 'nowrap'}}>
            {gravando ? (
              <span style={{color: C.bordoLight, fontWeight: 700}}>
                ● Gravando 0:0{seg}
              </span>
            ) : campo ? (
              <span>
                {campo}
                <span style={{opacity: Math.floor(f / 8) % 2 ? 1 : 0}}>|</span>
              </span>
            ) : (
              'Mensagem'
            )}
          </div>
          <div style={{width: 80, height: 80, borderRadius: 40, background: '#00A884', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${gravando ? 1.25 : 1})`}}>
            {campo ? (
              <svg width={34} height={34} viewBox="0 0 34 34"><path d="M4 17 L30 4 L22 30 L17 19 Z" fill="#fff" /></svg>
            ) : (
              <svg width={28} height={38} viewBox="0 0 28 38"><rect x={8} y={2} width={12} height={22} rx={6} fill="#fff" /><path d="M3 18 Q14 32 25 18 M14 30 V36" stroke="#fff" strokeWidth={3} fill="none" /></svg>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const Selo: React.FC = () => {
  const f = useCurrentFrame();
  const k = sp(f, 110, 9, 220);
  return (
    <div style={{position: 'absolute', top: 92, right: 40, transform: `rotate(6deg) scale(${k})`, background: C.bordoLight, color: '#fff', fontFamily: FONT, fontWeight: 900, fontSize: 34, letterSpacing: 3, padding: '14px 28px', borderRadius: 16, boxShadow: '0 12px 30px rgba(0,0,0,0.35)', border: '4px solid #fff'}}>
      EM TESTES
    </div>
  );
};

const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const k = sp(f, 4, 200, 120);
  const sai = 1 - cl((f - 62) / 12);
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: k * sai, padding: 80}}>
      <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 40, letterSpacing: 8, color: C.ice}}>E SE O SEU ESCRITÓRIO</div>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 92, color: '#fff', textAlign: 'center', lineHeight: 1.1, marginTop: 14}}>
        respondesse pelo <span style={{color: '#25D366'}}>WhatsApp?</span>
      </div>
    </AbsoluteFill>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const a = sp(f, 0, 200, 120);
  const b = sp(f, 18, 12, 170);
  const c = sp(f, 40, 12, 170);
  const pulse = 1 + 0.03 * Math.sin(f / 5);
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 35%, #1B3A7A, ${C.navyDeep})`, justifyContent: 'center', alignItems: 'center', textAlign: 'center', fontFamily: FONT, opacity: a}}>
      <Img src={staticFile('logo_white.png')} style={{height: 170}} />
      <div style={{fontWeight: 900, fontSize: 76, color: '#fff', marginTop: 40, lineHeight: 1.1}}>
        JC Jurídico
        <br />
        no <span style={{color: '#25D366'}}>WhatsApp</span>
      </div>
      <div style={{marginTop: 30, transform: `rotate(-3deg) scale(${b})`, background: C.bordoLight, color: '#fff', fontWeight: 900, fontSize: 40, letterSpacing: 4, padding: '12px 34px', borderRadius: 14, border: '4px solid #fff'}}>EM TESTES</div>
      <div style={{fontWeight: 600, fontSize: 40, color: C.soft, marginTop: 40, opacity: b, padding: '0 90px'}}>Em breve, liberado primeiro para alguns escritórios.</div>
      <div style={{marginTop: 60, opacity: c, transform: `scale(${c * pulse})`, background: '#25D366', color: '#062B1A', fontWeight: 900, fontSize: 46, padding: '26px 60px', borderRadius: 60, boxShadow: '0 20px 50px rgba(37,211,102,0.4)'}}>GARANTA SUA VAGA · LINK NA BIO</div>
    </AbsoluteFill>
  );
};

const Sfx: React.FC<{at: number; s: string; v?: number; d?: number}> = ({at, s, v = 0.5, d = 30}) => (
  <Sequence from={at} durationInFrames={d} layout="none">
    <Audio src={staticFile(`sfx/${s}.wav`)} volume={v} />
  </Sequence>
);

export const ZapJC: React.FC = () => {
  const toques: number[] = [];
  MSGS.forEach((m) => {
    if (m.de === 'eu' && m.tipo === 'texto' && m.digita !== undefined) for (let t = m.digita; t < m.at - 6; t += 3) toques.push(t);
  });
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, #1B3A7A 0%, ${C.navy} 50%, ${C.navyDeep} 100%)`}}>
      <Sequence from={0} durationInFrames={80}>
        <Intro />
      </Sequence>
      <Sequence from={0} durationInFrames={OUTRO}>
        <Celular />
        <Selo />
      </Sequence>
      <Sequence from={OUTRO} durationInFrames={ZAP_TOTAL - OUTRO}>
        <Outro />
      </Sequence>
      {toques.map((t) => (
        <Sfx key={t} at={t} s="tap" v={0.25} d={4} />
      ))}
      {MSGS.map((m, i) => (
        <Sfx key={`m${i}`} at={m.at} s={m.de === 'eu' ? 'pop' : 'msg'} v={m.de === 'eu' ? 0.45 : 0.5} />
      ))}
      <Sfx at={AUDIO_REC} s="pop" v={0.3} />
      <Sequence from={MSGS[2].at + 6} durationInFrames={AUDIO_FRAMES + 6} layout="none">
        <Audio src={staticFile('voz/zap/audio.mp3')} />
      </Sequence>
      <Sfx at={OUTRO} s="whoosh" v={0.4} />
      <Sfx at={OUTRO + 18} s="stamp" v={0.6} />
      <Audio
        src={staticFile('music/pixabay-tech-explainer.mp3')}
        volume={(f) => {
          const voz = f >= MSGS[2].at && f < MSGS[2].at + AUDIO_FRAMES + 12;
          const base = interpolate(f, [0, 12, ZAP_TOTAL - 40, ZAP_TOTAL - 4], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return base * (voz ? 0.08 : 0.22);
        }}
      />
    </AbsoluteFill>
  );
};
