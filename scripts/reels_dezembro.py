"""Reels de dezembro/2026 (público: advogados), publicados pelo agendador próprio às 10h, com story às 10h05.

Para cada item de REELS: reencoda video/projeto/out/esq-<id>.mp4 em v30/<id>.mp4 (H.264 + AAC 44,1 kHz), gera o story com o
quadro da capa e grava/atualiza o item na agenda (agendador/agenda.json). Uso: python3 scripts/reels_dezembro.py [id ...]
"""
import json
import os
import subprocess
import sys

sys.path.insert(0, '/home/cardozo/.claude/skills/jc-juridico-posts/scripts')
import jc_post2 as P
from PIL import Image, ImageDraw

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
V30 = os.path.join(RAIZ, 'v30')
TAGS = '#advocacia #advogado #legaltech #rotinajuridica #escritoriodeadvocacia'

REELS = {
    'excel-23h': ('2026-12-10', (
        "23h40, Excel aberto e uma rescisão para entregar. Quem nunca?\n\n"
        "Aviso prévio proporcional, férias com 1/3, 13º, multa de 40% do FGTS: um detalhe errado e o cálculo inteiro muda.\n\n"
        "No JC Jurídico, você informa o salário, o tipo de rescisão e as datas, e o relatório sai pronto, com cada verba detalhada "
        "e o PDF com a marca do seu escritório.\n\n"
        "São 18 cálculos em 6 áreas do direito. Teste grátis por 30 dias pelo link na bio.\n\n"
        "Marque o colega que ainda faz rescisão no Excel.\n\n"
        "Dados fictícios, usados apenas para demonstração.\n\n"
        "#advocacia #advogado #direitotrabalhista #calculotrabalhista #rescisao #calculosjuridicos #legaltech")),
    'recesso-forense': ('2026-12-11', (
        "Recesso forense não é férias. Salve para não errar prazo.\n\n"
        "• De 20/12 a 20/01, o curso dos prazos processuais fica suspenso, e não há audiências nem sessões de julgamento (CPC, art. 220).\n"
        "• Vale também na Justiça do Trabalho (CLT, art. 775-A) e, desde a Lei 14.365/2022, no processo penal (CPP, art. 798-A).\n"
        "• No penal, seguem correndo os processos com réu preso, os da Lei Maria da Penha e as medidas urgentes determinadas pelo juiz.\n"
        "• O prazo suspenso volta a correr pelo tempo que faltava, a partir de 21/01 (CPC, art. 221).\n\n"
        "Confira também as portarias do seu tribunal sobre o expediente no período.\n\n"
        "Envie para o colega que já está de mala pronta.\n\n"
        "#advocacia #advogado #recessoforense #prazos #cpc #processocivil #rotinajuridica")),
}


def preparar(rid):
    dia, leg = REELS[rid]
    os.makedirs(V30, exist_ok=True)
    mp4 = os.path.join(V30, f'{rid}.mp4')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', os.path.join(RAIZ, 'video', 'projeto', 'out', f'esq-{rid}.mp4'),
                    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100',
                    '-ac', '2', '-af', 'alimiter=limit=0.89:level=false', '-movflags', '+faststart', mp4], check=True)
    cap = os.path.join(V30, f'{rid}_capa.png')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', '2.2', '-i', mp4, '-frames:v', '1', cap], check=True)
    st = Image.open(cap).convert('RGB').resize((1080, 1920))
    P.pill(st, 540, 1500, 'NOVO REELS NO FEED', fill=P.WHITE, fg=P.NAVY, size=34, padx=46, pady=22, weight='ExtraBold')
    ImageDraw.Draw(st).text((540, 1590), '@jcjuridico.br', font=P.font(34, 'Bold'), fill=P.ICE, anchor='mm')
    st.save(os.path.join(V30, f'{rid}_story.jpg'), 'JPEG', quality=90)
    os.remove(cap)
    assert len(leg) <= 2200 and leg.count('#') <= 30
    return [
        {'id': f'{dia}-{rid}', 'quando': f'{dia}T10:00:00-03:00', 'tipo': 'reels', 'midia': [f'v30/{rid}.mp4'], 'legenda': leg, 'capa_ms': 2200, 'ativo': True},
        {'id': f'{dia}-{rid}-story', 'quando': f'{dia}T10:05:00-03:00', 'tipo': 'story', 'midia': [f'v30/{rid}_story.jpg'], 'ativo': True},
    ]


def main(ids):
    p = os.path.join(RAIZ, 'agendador', 'agenda.json')
    ag = json.load(open(p, encoding='utf-8'))
    for rid in ids:
        novos = preparar(rid)
        ag['posts'] = [x for x in ag['posts'] if x['id'] not in {n['id'] for n in novos}] + novos
        print('ok', rid, novos[0]['quando'])
    ag['posts'].sort(key=lambda a: a['quando'])
    json.dump(ag, open(p, 'w'), ensure_ascii=False, indent=2)


if __name__ == '__main__':
    main(sys.argv[1:] or list(REELS))
