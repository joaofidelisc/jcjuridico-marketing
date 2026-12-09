"""Narração do vídeo de lançamento "Cupom FUNDADOR" (condição de fim de ano) (narrador único) e linha do tempo das cenas.

Reaproveita a síntese por trechos de gerar_esquete.py (pausas reais nas vírgulas). Saída: public/voz/fundadores/<n>.mp3 e
src/fundadores/falas.json. A chave do Google TTS fica em ~/.config/jcjuridico-video/google-tts.key e nunca é impressa.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gerar_esquete as G

G.VOZ['N'] = ('pt-BR-Chirp3-HD-Charon', 1.04)
ROOT = G.ROOT
FPS = G.FPS

# (cena, texto falado, legenda, pausa antes em segundos)
FALAS = [
    ('turma', 'Condição especial de fim de ano para advogados: o cupom FUNDADOR.', 'Condição especial de fim de ano para advogados: o cupom FUNDADOR.', 0.0),
    ('desconto', 'Quarenta por cento de desconto, enquanto a sua assinatura estiver ativa.', '40% de desconto, enquanto a sua assinatura estiver ativa.', 0.35),
    ('calculos', 'São dezoito cálculos jurídicos, em seis áreas, com relatório em PDF e a marca do seu escritório.', 'São 18 cálculos jurídicos, em 6 áreas, com relatório em PDF e a marca do seu escritório.', 0.35),
    ('gestao', 'Agenda de prazos e audiências, gestão de clientes e o financeiro do escritório, num só lugar.', 'Agenda de prazos e audiências, gestão de clientes e o financeiro do escritório, num só lugar.', 0.3),
    ('ia', 'E a AdvogAI, a assistente que explica os cálculos e tira dúvidas dentro do sistema.', 'E a AdvogAI, a assistente que explica os cálculos e tira dúvidas dentro do sistema.', 0.3),
    ('passos', 'Teste grátis por trinta dias. Depois, assine com o cupom FUNDADOR.', 'Teste grátis por 30 dias. Depois, assine com o cupom FUNDADOR.', 0.35),
    ('cta', 'Válido para assinaturas feitas até trinta e um de dezembro. O link está na bio.', 'Válido para assinaturas feitas até 31 de dezembro. O link está na bio.', 0.35),
]

out = ROOT / 'public/voz/fundadores'
out.mkdir(parents=True, exist_ok=True)
INTRO = 20
t, clips = INTRO, []
for n, (cena, fala, leg, pausa) in enumerate(FALAS):
    dst = out / f'{n}.mp3'
    words = G.falar(fala, leg, 'N', dst)
    frames = len(G.envelope(dst))
    t += round(pausa * FPS)
    clips.append({'n': n, 'at': t, 'frames': frames, 'src': f'voz/fundadores/{n}.mp3', 'cena': cena, 'texto': leg, 'words': words})
    t += frames
OUTRO = 75
total = t + 30 + OUTRO
(ROOT / 'src/fundadores/falas.json').write_text(json.dumps({'intro': INTRO, 'outro': OUTRO, 'total': total, 'clips': clips}, ensure_ascii=False))
print('total', total, 'frames =', round(total / FPS, 1), 's', [(c['cena'], round(c['at'] / FPS, 1)) for c in clips])
