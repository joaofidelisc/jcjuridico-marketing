"""Gera a narração e a linha do tempo de um esquete (Ana e Carlos, advogados) a partir de voz/roteiros/<id>.json.

Cada fala é sintetizada por trechos (entre vírgulas e pontos) e os trechos são unidos com pausas reais, para a
leitura não sair corrida. Saída: public/voz/esq_<id>/<n>.mp3 e src/esquete/data/<id>.json (falas com o quadro de cada
palavra, volume por quadro para a boca dos bonecos e a configuração das cenas). Atualiza src/esquete/index.ts.
Uso: python3 voz/gerar_esquete.py <id>. A chave do Google TTS fica em ~/.config/jcjuridico-video/google-tts.key e nunca é impressa.
"""
import base64, hashlib, json, re, subprocess, sys, urllib.request
from pathlib import Path
import numpy as np

FPS, SR = 30, 44100
ROOT = Path(__file__).resolve().parent.parent
KEY = (Path.home() / '.config/jcjuridico-video/google-tts.key').read_text().strip()
VOZ = {'A': ('pt-BR-Chirp3-HD-Sulafat', 1.0), 'C': ('pt-BR-Chirp3-HD-Schedar', 1.08), 'F': ('pt-BR-Chirp3-HD-Puck', 1.12)}
PAUSA = {',': 0.2, ':': 0.3, ';': 0.28, '.': 0.36, '?': 0.36, '!': 0.32, '…': 0.4}
cache = ROOT / 'voz/cache'
cache.mkdir(exist_ok=True)


def tts(text, voice, rate):
    h = hashlib.sha1(f'{voice}|{rate}|{text}'.encode()).hexdigest()[:16]
    f = cache / f'{h}.mp3'
    if not f.exists():
        body = {'input': {'text': text}, 'voice': {'languageCode': 'pt-BR', 'name': voice},
                'audioConfig': {'audioEncoding': 'MP3', 'sampleRateHertz': SR, 'speakingRate': rate}}
        req = urllib.request.Request('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + KEY,
                                     data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
        f.write_bytes(base64.b64decode(json.load(urllib.request.urlopen(req))['audioContent']))
    return f


def pcm(f, sr=SR):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'],
                                        capture_output=True, check=True).stdout, np.int16)


def aparar(x, lim=350):
    on = np.where(np.abs(x.astype(int)) > lim)[0]
    return x[max(0, on[0] - 600):on[-1] + 1500] if len(on) else x


def trechos(texto):
    out, cur = [], []
    for tk in texto.split():
        cur.append(tk)
        if tk.rstrip('*')[-1:] in ',.:?!;…':
            out.append(' '.join(cur))
            cur = []
    if cur:
        out.append(' '.join(cur))
    return out


def falar(fala, leg, quem, dst):
    voice, rate = VOZ[quem]
    pf, pl = trechos(fala), trechos(leg)
    alinhado = len(pf) == len(pl)
    if not alinhado:  # legenda com outra pontuação: distribui as palavras pela fala inteira
        pl = [''] * len(pf)
    partes, words, pos = [], [], 0
    for i, (tf, tl) in enumerate(zip(pf, pl)):
        x = aparar(pcm(tts(tf, voice, rate)))
        ini, dur = pos / SR * FPS, len(x) / SR * FPS
        ws = tl.split()
        if ws:
            peso = np.array([len(re.sub(r'[^\wÀ-ú%$]', '', w)) + 2 for w in ws], float)
            st = np.concatenate([[0], np.cumsum(peso)[:-1]]) / peso.sum() * dur * 0.95
            words += [{'w': w, 'f': int(ini + s)} for w, s in zip(ws, st)]
        partes.append(x)
        pos += len(x)
        if i < len(pf) - 1:
            sil = np.zeros(int(SR * PAUSA.get(tf.rstrip()[-1], 0.18)), np.int16)
            partes.append(sil)
            pos += len(sil)
    if not alinhado:
        ws = leg.split()
        peso = np.array([len(re.sub(r'[^\wÀ-ú%$]', '', w)) + 2 for w in ws], float)
        st = np.concatenate([[0], np.cumsum(peso)[:-1]]) / peso.sum() * (pos / SR * FPS) * 0.95
        words = [{'w': w, 'f': int(s)} for w, s in zip(ws, st)]
    raw = dst.with_suffix('.raw')
    raw.write_bytes(np.concatenate(partes).tobytes())
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', str(raw),
                    '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(SR), '-b:a', '160k', str(dst)], check=True)
    raw.unlink()
    return words


def envelope(f):
    x = pcm(f, 16000).astype(float) / 32768
    hop = 16000 // FPS
    rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop + 1, hop)])
    ref = np.percentile(rms[rms > 0], 95) if (rms > 0).any() else 1
    return [round(float(min(1, v / ref)), 3) for v in rms]


def main(rid):
    rot = json.loads((ROOT / f'voz/roteiros/{rid}.json').read_text())
    out = ROOT / f'public/voz/esq_{rid}'
    out.mkdir(parents=True, exist_ok=True)
    CAPA, LEAD, TAIL = 72, 10, 16
    t, clips, cenas = CAPA + LEAD, [], {}
    for n, (cena, quem, fala, leg, pausa) in enumerate(rot['falas']):
        dst = out / f'{n}.mp3'
        words = falar(fala, leg, quem, dst)
        env = envelope(dst)
        if cena not in cenas:
            if cenas:
                list(cenas.values())[-1]['fim'] = t + TAIL
                t += TAIL + LEAD
            cenas[cena] = {'id': cena, 'ini': t - LEAD}
        else:
            t += round(pausa * FPS)
        clips.append({'n': n, 'at': t, 'frames': len(env), 'src': f'voz/esq_{rid}/{n}.mp3', 'quem': quem, 'cena': cena, 'words': words, 'env': env})
        t += len(env)
    list(cenas.values())[-1]['fim'] = t + TAIL + 18
    OUTRO = 75
    total = list(cenas.values())[-1]['fim'] + OUTRO
    data = {'id': rid, 'capa': CAPA, 'outro': OUTRO, 'total': total, 'titulo': rot['capa'], 'clips': clips,
            'cenas': [dict(c, **rot['cenas'].get(c['id'], {})) for c in cenas.values()]}
    (ROOT / f'src/esquete/data/{rid}.json').write_text(json.dumps(data, ensure_ascii=False))
    ids = sorted(p.stem for p in (ROOT / 'src/esquete/data').glob('*.json'))
    nome = lambda i: 'E_' + re.sub(r'\W', '_', i)
    idx = ''.join(f"import {nome(i)} from './data/{i}.json';\n" for i in ids)
    idx += 'export const ESQUETES = {' + ', '.join(f"'{i}': {nome(i)}" for i in ids) + '} as const;\n'
    (ROOT / 'src/esquete/index.ts').write_text(idx)
    print(rid, 'total', total, 'frames =', round(total / FPS, 1), 's;', len(clips), 'falas;', [(c['id'], round(c['ini'] / FPS, 1)) for c in cenas.values()])


if __name__ == '__main__':
    main(sys.argv[1])
