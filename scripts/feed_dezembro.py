"""Posts do feed de dezembro/2026 (público: advogados), no estilo v2 da marca, publicados pelo agendador próprio.

Volume moderado (cerca de 2 por semana, fora dos horários dos Reels), para não repetir a queda de alcance de novembro.
Saída em v31/ (JPEG) e itens na agenda (agendador/agenda.json), cada post com o story 2 minutos depois.
"""
import json
import os
import sys

sys.path.insert(0, '/home/cardozo/.claude/skills/jc-juridico-posts/scripts')
import jc_post2 as P
from PIL import Image

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
O = os.path.join(RAIZ, 'v31')
TMP = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'feed_dez')
TELA = lambda n: os.path.join(RAIZ, 'video', 'projeto', 'public', 'telas', n)
os.makedirs(O, exist_ok=True)
os.makedirs(TMP, exist_ok=True)
FUND = ('Cupom FUNDADOR: 40% de desconto enquanto a assinatura estiver ativa, para os 20 primeiros escritórios que assinarem até 31/12. '
        'Os 30 dias de teste grátis continuam valendo.')


def png(nome):
    return os.path.join(TMP, nome + '.png')


def jpg(nome):
    Image.open(png(nome)).convert('RGB').save(os.path.join(O, nome + '.jpg'), 'JPEG', quality=90, optimize=True, progressive=True)
    return f'v31/{nome}.jpg'


POSTS = []


def post(pid, quando, nomes, legenda, fundo='claro'):
    midia = [jpg(n) for n in nomes]
    st = png(pid + '_story')
    P.story(png(nomes[0]), st, fundo)
    POSTS.append((pid, quando, midia, jpg(pid + '_story'), legenda))


# 12/12 (sáb) 10h · antes do recesso
P.checklist(dict(kicker='Antes de 20 de dezembro', title='Recesso chegando: **4 pontos** para revisar no escritório',
                 sub='Prazos ficam suspensos de **20/12 a 20/01**, mas o escritório não para.',
                 items=[('calendar', 'Prazos em curso', 'Anote quanto falta de cada um'), ('clock', 'Urgências', 'Defina quem atende no período'),
                        ('users', 'Clientes', 'Avise sobre o funcionamento'), ('chart', 'Honorários', 'Revise o que está a receber')], bg='white'), png('recesso_check'))
post('2026-12-12-recesso-checklist', '2026-12-12T10:00:00-03:00', ['recesso_check'],
     "O recesso forense começa em 20 de dezembro. Os prazos processuais ficam suspensos até 20 de janeiro (CPC, art. 220), mas o escritório não para.\n\n"
     "Antes de sair, vale revisar:\n• os prazos em curso e quanto falta de cada um;\n• quem atende as urgências no período;\n"
     "• o aviso aos clientes sobre o funcionamento;\n• os honorários a receber.\n\n"
     "No JC Jurídico, prazos, clientes e financeiro ficam no mesmo sistema, o que facilita essa revisão.\n\n"
     "Salve e compartilhe com a equipe.\n\n#advocacia #advogado #recessoforense #prazos #cpc #gestaojuridica")

# 15/12 (ter) 18h · carrossel fundadores
P.hero_number(dict(number='40%', unit='TURMA DE FUNDADORES', title='Só **20 vagas** até 31 de dezembro',
                   sub='Desconto **enquanto a assinatura estiver ativa.** Deslize e veja como funciona.', dark=True, swipe=True), png('fund_01'))
P.pricing(dict(title='Preço de **fundador**', sub='Com o cupom **FUNDADOR**, por mês. Também vale no plano anual.',
               plans=[('Básico', 'R$ 71,40', 'de R$ 119 · 2 usuários', False), ('Profissional', 'R$ 107,40', 'de R$ 179 · 5 usuários e IA', True),
                      ('Avançado', 'R$ 173,40', 'de R$ 289 · 10 usuários', False)], periodo='/mês · plano mensal', cta='CUPOM FUNDADOR · ATÉ 31/12'), png('fund_02'))
P.checklist(dict(kicker='Como garantir', title='Três passos para **entrar na turma**', sub='Os **30 dias grátis** continuam valendo.',
                 items=[('users', 'Crie sua conta', 'Pelo link na bio'), ('calc', 'Teste o sistema', 'Cálculos, agenda, clientes e IA'),
                        ('check', 'Assine com o cupom', 'FUNDADOR, até 31/12')], bg='white'), png('fund_03'))
P.statement(dict(bg='dark', title='Cupom **FUNDADOR**', sub='40% de desconto enquanto a assinatura estiver ativa. **Até 31/12 ou até acabarem as 20 vagas.**',
                 icon='check', icon_r=105, cta='CRIE SUA CONTA · LINK NA BIO'), png('fund_04'))
post('2026-12-15-fundadores', '2026-12-15T18:00:00-03:00', ['fund_01', 'fund_02', 'fund_03', 'fund_04'],
     "Turma de fundadores do JC Jurídico: 20 vagas, até 31 de dezembro.\n\n" + FUND + "\n\n"
     "Com o cupom, por mês:\n• Básico: de R$ 119 por R$ 71,40\n• Profissional: de R$ 179 por R$ 107,40\n• Avançado: de R$ 289 por R$ 173,40\n\n"
     "Cálculos, agenda, clientes, financeiro, modelos e a AdvogAI em um só sistema.\n\n"
     "Crie sua conta pelo link na bio, teste e assine com o cupom FUNDADOR.\n\n#advocacia #advogado #legaltech #gestaojuridica #escritoriodeadvocacia",
     fundo='navy')

# 17/12 (qui) 18h · 18 cálculos
P.showcase(dict(kicker='Cálculos jurídicos', title='**18 cálculos** em 6 áreas do direito', sub='Previdenciário, trabalhista, cível, tributário, bancário e penal, **com relatório em PDF.**',
                chips=['Rescisão', 'BPC/LOAS', 'Horas extras', 'Atualização'], shot=TELA('calculos.jpg'), shape='bordo', bg='pearl'), png('calculos18'))
post('2026-12-17-calculos', '2026-12-17T18:00:00-03:00', ['calculos18'],
     "São 18 cálculos no JC Jurídico, em seis áreas do direito: previdenciário, trabalhista, cível, tributário, bancário e penal.\n\n"
     "Cada um gera um relatório em PDF com a marca do seu escritório, pronto para o cliente ou para instruir o processo.\n\n"
     "Qual cálculo mais toma tempo na sua semana? Conte nos comentários.\n\n" + FUND + "\n\n"
     "#advocacia #advogado #calculosjuridicos #direitoprevidenciario #direitotrabalhista #legaltech")

# 19/12 (sáb) 10h · começa o recesso
P.hero_number(dict(number='20/12', unit='COMEÇA O RECESSO', title='Prazos **suspensos** até 20 de janeiro',
                   sub='Sem audiências nem sessões de julgamento. No penal, **réu preso e urgências seguem.**', dark=False, num_size=300), png('recesso_20'))
post('2026-12-19-recesso-comeca', '2026-12-19T10:00:00-03:00', ['recesso_20'],
     "Amanhã começa o recesso forense.\n\n"
     "• De 20/12 a 20/01, o curso dos prazos processuais fica suspenso (CPC, art. 220; CLT, art. 775-A; CPP, art. 798-A).\n"
     "• Não há audiências nem sessões de julgamento.\n"
     "• No penal, seguem os processos com réu preso, os da Lei Maria da Penha e as medidas urgentes.\n"
     "• Os prazos voltam a correr em 21/01, pelo tempo que faltava (CPC, art. 221).\n\n"
     "Confira também as portarias do seu tribunal.\n\nBom descanso!\n\n#advocacia #advogado #recessoforense #prazos #cpc")

# 22/12 (ter) 18h · preço de fundador (lembrete)
P.statement(dict(bg='pearl', kicker='Faltam 9 dias', title='Ainda dá tempo de ser **fundador**',
                 sub='Cupom **FUNDADOR**: 40% de desconto enquanto a assinatura estiver ativa. Só para os **20 primeiros.**',
                 icon='calendar', icon_r=110, cta='CRIE SUA CONTA · LINK NA BIO'), png('fund_lembrete'))
post('2026-12-22-fundadores-lembrete', '2026-12-22T18:00:00-03:00', ['fund_lembrete'],
     "Faltam 9 dias para o fim da turma de fundadores.\n\n" + FUND + "\n\n"
     "Use o recesso para testar com calma: cálculos, agenda, clientes, financeiro, modelos e a AdvogAI.\n\n"
     "Link na bio.\n\n#advocacia #advogado #legaltech #gestaojuridica #escritoriodeadvocacia")

# 24/12 (qui) 10h · Natal
P.statement(dict(bg='dark', kicker='24 de dezembro', title='Feliz **Natal**', sub='Que o fim de ano traga **descanso, saúde e boas conquistas** a você e à sua família.',
                 icon='users', icon_r=110), png('natal'))
post('2026-12-24-natal', '2026-12-24T10:00:00-03:00', ['natal'],
     "A equipe do JC Jurídico deseja a você e à sua família um Feliz Natal, com descanso, saúde e boas conquistas.\n\n#feliznatal #advocacia #advogado",
     fundo='navy')

# 30/12 (qua) 18h · prazos voltam
P.hero_number(dict(number='21/01', unit='PRAZOS VOLTAM A CORRER', title='Planeje **janeiro** antes de o recesso acabar',
                   sub='O prazo suspenso volta **pelo tempo que faltava** (CPC, art. 221).', dark=True, num_size=300), png('prazos_21'))
post('2026-12-30-prazos-janeiro', '2026-12-30T18:00:00-03:00', ['prazos_21'],
     "Em 21 de janeiro, os prazos voltam a correr pelo tempo que faltava quando o recesso começou (CPC, art. 221).\n\n"
     "Dica: lance agora na agenda o novo vencimento de cada prazo em curso. No JC Jurídico, prazos, audiências e consultas ficam no mesmo calendário, ligados a cada cliente.\n\n"
     "Último dia do cupom FUNDADOR: amanhã, 31/12.\n\n#advocacia #advogado #prazos #cpc #recessoforense #gestaojuridica", fundo='navy')

# 31/12 (qui) 10h · Ano-Novo
P.statement(dict(bg='pearl', kicker='31 de dezembro', title='Feliz **2027**', sub='Obrigado por acompanhar o JC Jurídico. Que o novo ano seja de **organização e crescimento** para o seu escritório.',
                 icon='calendar', icon_r=110), png('ano_novo'))
post('2026-12-31-ano-novo', '2026-12-31T10:00:00-03:00', ['ano_novo'],
     "Obrigado por acompanhar o JC Jurídico em 2026. Que 2027 seja de organização e crescimento para o seu escritório.\n\n"
     "Hoje é o último dia do cupom FUNDADOR (40% enquanto a assinatura estiver ativa). Link na bio.\n\n#felizanonovo #advocacia #advogado")


def mais2(q):
    return q[:14] + f'{int(q[14:16]) + 2:02d}' + q[16:]


if __name__ == '__main__':
    p = os.path.join(RAIZ, 'agendador', 'agenda.json')
    ag = json.load(open(p, encoding='utf-8'))
    novos = []
    for pid, q, midia, story, leg in POSTS:
        assert len(leg) <= 2200 and leg.count('#') <= 30, pid
        novos.append({'id': pid, 'quando': q, 'tipo': 'imagem' if len(midia) == 1 else 'carrossel', 'midia': midia, 'legenda': leg, 'ativo': True})
        novos.append({'id': pid + '-story', 'quando': mais2(q), 'tipo': 'story', 'midia': [story], 'ativo': True})
    ids = {n['id'] for n in novos}
    ag['posts'] = sorted([x for x in ag['posts'] if x['id'] not in ids] + novos, key=lambda a: a['quando'])
    json.dump(ag, open(p, 'w'), ensure_ascii=False, indent=2)
    print(len(POSTS), 'posts;', len(novos), 'itens na agenda')
