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
    'cliente-domingo': ('2026-12-14', 'Domingo, 21h: "Doutor, quanto eu tenho para receber de hora extra?"\n\nNo JC Jurídico, você informa a jornada, o salário e o período, e o cálculo de horas extras sai com os reflexos em férias, 13º e FGTS, mês a mês.\n\nAí é só mandar a estimativa em PDF, com a marca do escritório. Cliente que entende o valor decide mais rápido.\n\nTeste grátis por 30 dias pelo link na bio.\n\nDados fictícios, usados apenas para demonstração.\n\n#advocacia #advogado #direitotrabalhista #horasextras #calculosjuridicos #legaltech'),
    'bpc-renda': ('2026-12-15', 'BPC negado por renda? Confira se há na família alguém que recebe benefício de até 1 salário mínimo.\n\nPelo §14 do art. 20 da LOAS, o BPC ou o benefício previdenciário de até 1 salário mínimo recebido por idoso com 65 anos ou mais, ou por pessoa com deficiência, não entra no cálculo da renda per capita. A pessoa continua contada na família; só a renda fica de fora.\n\nNa análise de BPC/LOAS do JC Jurídico, você marca quem recebe esse benefício e o resultado mostra a renda excluída e a considerada.\n\nBase legal: Lei 8.742/1993, art. 20, §§ 3º e 14.\n\nSalve para o próximo caso.\n\n#bpcloas #loas #direitoprevidenciario #previdenciario #advocacia #advogado'),
    'reforma-honorarios': ('2026-12-16', 'Reforma tributária: o que muda nos honorários a partir de 2027?\n\n• Em 2027, a CBS substitui o PIS e a Cofins.\n• O IBS substitui o ISS de forma gradual, até 2033.\n• A advocacia tem redução de 30% nas alíquotas do IBS e da CBS (profissões intelectuais regulamentadas).\n• Quem está no Simples Nacional segue com regras próprias.\n• Revise os contratos de honorários: o valor é com ou sem tributo?\n\nBase legal: EC 132/2023; LC 214/2025, art. 127.\n\nCada escritório tem uma realidade. Converse com o seu contador sobre o melhor regime.\n\nE você, já ajustou seus contratos? Conta nos comentários.\n\n#reformatributaria #advocacia #advogado #honorarios #tributario #ibs #cbs'),
    'fundadores': ('2026-12-17', 'Turma de fundadores do JC Jurídico: só 20 vagas.\n\nCupom FUNDADOR: 40% de desconto enquanto a assinatura estiver ativa, para os 20 primeiros escritórios, até 31/12. Os 30 dias grátis continuam valendo.\n\nCálculos, agenda, clientes, financeiro, modelos de petição e a AdvogAI em um só sistema.\n\nCrie sua conta pelo link na bio, teste e assine com o cupom FUNDADOR.\n\n#advocacia #advogado #legaltech #gestaojuridica #escritoriodeadvocacia'),
    'post-it': ('2026-12-18', 'O prazo estava no post-it. O post-it caiu atrás da mesa.\n\nNa agenda do JC Jurídico, prazos, audiências, consultas e compromissos ficam em um calendário só, ligados a cada cliente, e a equipe vê a mesma agenda, cada um com o seu acesso.\n\nCupom FUNDADOR: 40% de desconto enquanto a assinatura estiver ativa, para os 20 primeiros escritórios, até 31/12. Os 30 dias grátis continuam valendo.\n\nMarque o colega do post-it.\n\n#advocacia #advogado #prazos #agenda #gestaojuridica #legaltech'),
    'organizar-recesso': ('2026-12-21', 'Recesso produtivo: uma tarde para deixar o escritório pronto para janeiro.\n\n1. Cadastre os clientes e os processos.\n2. Lance na agenda os prazos que voltam a correr em 21/01.\n3. Organize no financeiro os honorários a receber.\n4. Deixe os modelos de petição à mão na biblioteca.\n\nTudo isso no JC Jurídico. Teste grátis por 30 dias pelo link na bio.\n\nCupom FUNDADOR: 40% de desconto enquanto a assinatura estiver ativa, para os 20 primeiros escritórios, até 31/12. Os 30 dias grátis continuam valendo.\n\n#advocacia #advogado #recessoforense #gestaojuridica #legaltech'),
    'amigo-secreto': ('2026-12-22', 'Amigo secreto do escritório: o Carlos ganhou um Vade Mecum de 2019. A Ana deu um presente melhor.\n\nCupom FUNDADOR: 40% de desconto enquanto a assinatura estiver ativa, para os 20 primeiros escritórios, até 31/12. Os 30 dias grátis continuam valendo.\n\nMarque o amigo secreto que precisa desse presente.\n\n#advocacia #advogado #amigosecreto #legaltech #escritoriodeadvocacia'),
    'honorarios-erros': ('2026-12-23', 'Ganhou a causa e não recebeu os honorários? Três erros comuns:\n\n1. Contratar só pelo WhatsApp. O contrato escrito de honorários é título executivo (Estatuto da OAB, art. 24).\n2. Perder de vista a sucumbência, que pertence ao advogado (Estatuto da OAB, art. 23; CPC, art. 85, § 14).\n3. Não registrar as parcelas a receber.\n\nNo financeiro do JC Jurídico, você vê o que entrou, o que vai vencer e o que está atrasado.\n\nEnvie para o colega que ainda contrata pelo WhatsApp.\n\n#advocacia #advogado #honorarios #oab #gestaojuridica #financeiro'),
    'metas-2027': ('2026-12-28', 'Meta boa é meta que dá para medir: casos novos por mês, honorários a receber e prazos de janeiro.\n\nNo painel do JC Jurídico, você acompanha clientes, compromissos e o financeiro do escritório em uma tela.\n\nCupom FUNDADOR: 40% de desconto enquanto a assinatura estiver ativa, para os 20 primeiros escritórios, até 31/12. Os 30 dias grátis continuam valendo.\n\nQual é a sua meta para o escritório em 2027? Conta nos comentários.\n\n#advocacia #advogado #metas2027 #gestaojuridica #legaltech'),
    'ultima-chamada': ('2026-12-29', 'Última chamada da turma de fundadores.\n\nCupom FUNDADOR: 40% de desconto enquanto a assinatura estiver ativa, para os 20 primeiros escritórios, até 31/12. Os 30 dias grátis continuam valendo.\n\n18 cálculos, agenda, clientes, financeiro, modelos de petição e a AdvogAI. Depois do dia 31, o preço volta ao normal.\n\nLink na bio.\n\n#advocacia #advogado #legaltech #gestaojuridica #escritoriodeadvocacia'),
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
