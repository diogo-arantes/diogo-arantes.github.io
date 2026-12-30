"""
PROVAS — treze músicas curtas, em estilos que o jogo não traz, com gabarito exato: servem só para medir o motor que lê a música.
Garante: batida, "1", refrões, repiques e ataques anotados na hora em que o som é escrito; sempre as mesmas a cada geração.
Nunca: vai para o jogo. Uso: python3 testes/gabarito/provas.py PASTA  (gera PASTA/nome.f32, 22050 Hz mono, e PASTA/nome.json)
"""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'musicas'))
from motor import Mesa, SR  # noqa: E402
from faixas import acorde  # noqa: E402

AC = {'menor': ['A3 C4 E4', 'F3 A3 C4', 'C4 E4 G4', 'G3 B3 D4'], 'maior': ['G3 B3 D4', 'D4 F#4 A4', 'E4 G4 B4', 'C4 E4 G4'],
      'bossa': ['D4 F4 A4 C5', 'G3 B3 D4 F4', 'C4 E4 G4 B4', 'A3 C#4 E4 G4'], 'blues': ['A3 C#4 G4', 'A3 C#4 G4', 'D4 F#4 C5', 'E4 G#4 D5']}


def prova(nome, bpm, acordes, estilo, forma='i4 v8 p2 r8 v8 p2 r8 f2', semente=1, suingue=0.):
    """estilo: função (M, compasso, parte, i, acorde, rnd) que escreve um compasso; forma: letra da parte + compassos."""
    partes = [(p[0], int(p[1:])) for p in forma.split()]
    n = sum(k for _, k in partes) + 1
    M = Mesa(nome, bpm, 0, True, n)
    M.suingue = suingue
    rnd, c = np.random.RandomState(semente), 0
    en = dict(i=.35, v=.6, p=.7, r=1., q=.3, f=.4)
    for p, k in partes:
        M.secao(c, dict(i='Abertura', v='Estrofe', p='Subida', r='Refrão', q='Ponte', f='Fim')[p], en[p], p == 'r')
        for i in range(k):
            estilo(M, c, p, i, acorde(AC[acordes][(c if p != 'p' else i + 2) % 4]), rnd)
            if p == 'p' and i == k - 1:
                M.repique(c, 8, 16, 1, ['caixa', 'caixa', 'tom2', 'tom3'], .5)
            elif p in 'vr' and i % 8 == 7:
                M.repique(c, 12, 16, 1, ['caixa', 'tom1', 'tom2', 'tom4'], .6)
            c += 1
    for m in acorde(AC[acordes][0]):
        M.nota('cama', m, c, 0, 12, .8, conta=.3)
    M.bate('bumbo', c, 0)
    return M


def sw(M, s):
    """Atrasa as semicolcheias (ou colcheias) fracas: suingue."""
    return s + (M.suingue if s % 2 else 0) if M.suingue < 1 else s


def canto(M, c, p, h, rnd, v=.9, timbre='solo'):
    """Voz: frases longas que entram antes ou depois do tempo, como gente cantando."""
    if p in 'iqf':
        return
    s = int(rnd.choice([0, 2, 3, 6]))
    while s < 14:
        d = int(rnd.choice([2, 3, 4, 6]))
        M.nota(timbre, h[rnd.randint(len(h))] + 12, c, sw(M, s) + rnd.uniform(-.12, .12), d * .9, v, desliza=.94, tdesl=.05)
        M._golpe(c, s, .5)
        s += d + int(rnd.choice([0, 1, 2]))


def harmonia(M, c, h, timbre, passos, dur, v=.6, conta=.12):
    for s in passos:
        for m in h:
            M.nota(timbre, m, c, sw(M, s), dur, v, conta=conta)


def grave(M, c, h, passos, v=1., timbre='baixo', quintas=()):
    for s in passos:
        M.nota(timbre, h[0] - 24 + (7 if s in quintas else 0), c, sw(M, s), 1.8, v, conta=.15)


def samba(M, c, p, i, h, r):
    cheio = p in 'vr'
    M.ritmo('ganza', c, 'xoox' * 4, .5)
    if cheio or p == 'p':
        M.bate('surdo', c, 4, 1.); M.bate('surdo', c, 12, 1.); M.bate('surdo', c, 0, .45); M.bate('surdo', c, 8, .45)
        M.ritmo('tamborim', c, 'x.x.xx.x.x.xx.x.' if c % 2 else '.x.xx.x.x.x.xx.x', .8, .3)
    if p == 'r':
        M.ritmo('caixinha', c, 'x-ox-ox-x-ox-oxo', .9, -.2); M.ritmo('agogo1', c, 'x...x.x...x.x...', .5)
        grave(M, c, h, (0, 3, 4, 7, 8, 11, 12, 15), .8, quintas=(4, 7, 12, 15))
    harmonia(M, c, h, 'gota', (0, 3, 5, 8, 11, 13), 1.2, .8 if cheio else .5, .1)
    canto(M, c, p, h, r)


def reggae(M, c, p, i, h, r):
    harmonia(M, c, h, 'metal', (2, 6, 10, 14), 1, .8)
    if p in 'vrp':
        M.bate('bumbo', c, 8); M.bate('caixinha', c, 8, 1.2)
        M.ritmo('prato', c, 'x.x.x.x.x.x.x.x.', .7)
        grave(M, c, h, (0, 3, 6, 10) if i % 2 else (2, 4, 7, 12), 1.1, quintas=(6, 7, 12))
    if p == 'r':
        harmonia(M, c, h, 'cama', (0,), 15, .5); M.bate('bumbo', c, 0, .8); M.bate('bumbo', c, 4, .8)
    canto(M, c, p, h, r)


def bossa(M, c, p, i, h, r):
    harmonia(M, c, h, 'gota', (0, 3, 6, 10, 13) if c % 2 else (0, 4, 7, 10, 14), 1.6, .9, .15)
    grave(M, c, h, (0, 6, 8, 14), .8, quintas=(6, 8))
    if p != 'i':
        M.ritmo('ganza', c, 'x-o-x-o-x-o-x-o-', .5); M.ritmo('agogo2', c, 'x..x..x...x..x..' if c % 2 else '..x...x..x..x...', .2)
    if p == 'r':
        harmonia(M, c, h, 'veludo', (0,), 15, .6); M.bate('bumbo', c, 0, .7); M.bate('bumbo', c, 8, .7)
    canto(M, c, p, h, r, .8, 'veludo')


def balada(M, c, p, i, h, r):
    for k, s in enumerate(range(0, 16, 2)):
        M.nota('gota', (list(h) + [h[0] + 12])[[0, 1, 2, 3, 2, 1, 2, 1][k]], c, s + r.uniform(-.06, .06), 3, .8, conta=.2)
        M._golpe(c, s, .2)
    M.nota('gota', h[0] - 12, c, 0, 8, 1., conta=.4)
    if p == 'r':
        M.bate('bumbo', c, 0); M.bate('caixa', c, 8); M.bate('bumbo', c, 10, .7); M.ritmo('prato', c, 'x.x.' * 4, .6)
        harmonia(M, c, h, 'cama', (0,), 15, .8)
    canto(M, c, p, h, r)


def dnb(M, c, p, i, h, r):
    if p in 'vrp':
        for s in (0, 10):
            M.bate('bumbo', c, s)
        for s in (4, 12):
            M.bate('caixa', c, s)
        M.ritmo('caixinha', c, '.......-.-....--', .9); M.ritmo('prato', c, 'x.x.x.x.x.x.x.x.', .7)
    harmonia(M, c, h, 'cama', (0,), 15, .6 if p != 'i' else .9)
    if p == 'r':
        for s, d in ((0, 5), (6, 3), (10, 5)):
            M.nota('reese', h[0] - 24, c, s, d, 1.1, conta=.3)
        M.ritmo('aberto', c, '..x...x...x...x.', .7)
    if p in 'iq':
        M.ritmo('prato', c, 'x...x...x...x...', .5)


def house(M, c, p, i, h, r):
    if p in 'vr':
        for s in (0, 4, 8, 12):
            M.bate('bumbo', c, s)
        M.ritmo('aberto', c, '..x...x...x...x.', 1.2); M.ritmo('palma', c, '....x.......x...', .9)
        grave(M, c, h, (2, 3, 6, 7, 10, 11, 14, 15), 1.)
    harmonia(M, c, h, 'esfaqueia', (0, 3, 6, 10, 13) if p in 'rp' else (3, 6, 11), 1.3, .9 if p != 'q' else .4, .2)
    if p in 'qi':
        harmonia(M, c, h, 'cama', (0,), 15.5, .9)
    if p == 'r':
        harmonia(M, c, [x + 12 for x in h], 'lead', (0, 3, 6, 8, 11, 14), 1.5, .6, .2)


def shuffle(M, c, p, i, h, r):
    T = 4 / 3
    for b in range(4):
        M.bate('conducao', c, b * 4, .8); M.bate('conducao', c, b * 4 + 2 * T, .6)
        for m in (h[0] - 12, h[0] - 5 if b % 2 == 0 else h[0] - 3):
            M.nota('guitarra' if False else 'metal', m, c, b * 4, 2, .8, conta=.15); M.nota('metal', m, c, b * 4 + 2 * T, 1.2, .6)
        grave(M, c, h, (b * 4,), 1., quintas=(8,))
    if p != 'i':
        M.bate('bumbo', c, 0); M.bate('bumbo', c, 8); M.bate('caixa', c, 4); M.bate('caixa', c, 12)
    if p == 'r':
        M.bate('ataque', c, 0, .5) if i % 4 == 0 else None
        harmonia(M, c, h, 'lead', (0, 8), 6, .7)
    canto(M, c, p, h, r)


def rap(M, c, p, i, h, r):
    if p != 'i':
        for s in (0, 7, 10):
            M.bate('bumbao', c, sw(M, s), 1 if s != 7 else .7)
        for s in (4, 12):
            M.bate('caixa', c, s)
        for s in range(0, 16, 2):
            M.bate('prato', c, sw(M, s) + (.5 if s % 4 == 2 else 0), .8)
    harmonia(M, c, h, 'gota', (0, 6, 11), 3, .9, .3)
    if p in 'r':
        harmonia(M, c, h, 'camasuja', (0,), 15, .9); M.ritmo('agogo1', c, 'x..x..x.x..x..x.', .4)
    canto(M, c, p, h, r)


def metal(M, c, p, i, h, r):
    g = h[0] - 24
    if p in 'vrp':
        for s in range(0, 16, 1 if p == 'r' else 2):
            M.bate('bumbo', c, s, .7)
        for s in (4, 12):
            M.bate('caixa', c, s, 1.2)
        M.ritmo('ataque' if i % 4 == 0 else 'conducao', c, 'x...............' if i % 4 == 0 else 'x...x...x...x...', .7)
    for s in range(0, 16, 2):
        M.guitarra(g + 12 + (0 if s % 8 else 0), c, s, 1.6, .8, abafada=p != 'r')
    if p == 'r':
        M.guitarra(g + 12, c, 0, 15, .8); M.guitarra(g + 19, c, 0, 15, .8)
    canto(M, c, p, h, r)


def rock(M, c, p, i, h, r):
    if p != 'i':
        for s in (0, 6, 8) if i % 2 else (0, 8, 10):
            M.bate('bumbo', c, s)
        for s in (4, 12):
            M.bate('caixa', c, s)
        M.ritmo('aberto' if p == 'r' else 'prato', c, 'x.o.' * 4, .8)
        grave(M, c, h, range(0, 16, 2), .8)
    for s in (0, 3, 6, 8, 11, 14) if p != 'i' else (0, 6, 10):
        M.guitarra(h[0] - 12, c, s, 2, .8); M.guitarra(h[0] - 5, c, s, 2, .7)
    if p == 'r' and i % 4 == 0:
        M.bate('ataque', c, 0, .8)
    canto(M, c, p, h, r)


def tambor(M, c, p, i, h, r):
    """Funk de tamborzão: quase sem harmonia, bumbo fora do tempo."""
    for s, v in ((0, 1), (3, .9), (6, .7), (11, .9)):
        M.bate('bumbao', c, s, v)
    if p != 'i':
        for s in (4, 7, 10, 12, 14):
            M.bate('atabaque1' if s % 4 else 'palma', c, s, .9)
    if p == 'r':
        M.ritmo('atabaque2', c, '..x..x..x.x..x.x', .9); M.ritmo('ganza', c, 'xoxo' * 4, .6)
        M.nota('lead', h[0], c, 0, 2, .8, conta=.3); M.nota('lead', h[0] + 3, c, 6, 2, .8, conta=.3); M.nota('lead', h[0] - 2, c, 11, 3, .8, conta=.3)
    canto(M, c, p, [h[0]], r, 1.)


def violao(M, c, p, i, h, r):
    """Voz e violão: batida de dedos, nada de bateria até o refrão, que entra só com palmas."""
    d = 'x..x.xx.x..x.xx.' if p != 'i' else 'x...x...x..x..x.'
    for s, ch in enumerate(d):
        if ch == 'x':
            for k, m in enumerate(h):
                M.nota('gota', m, c, s + k * .06, 1.6, .9 if s % 8 == 0 else .6, conta=.1)
    M.nota('gota', h[0] - 12, c, 0, 4, 1., conta=.3); M.nota('gota', h[0] - 5, c, 8, 4, .9, conta=.2)
    if p == 'r':
        M.ritmo('palma', c, '....x.......x...', .8); M.bate('surdo', c, 0, .7); M.bate('surdo', c, 8, .6)
    canto(M, c, p, h, r, 1.)


def pop(M, c, p, i, h, r):
    """Pop que empurra o acorde: a harmonia de cada compasso entra uma colcheia antes do "1"; a bateria, não."""
    seg = acorde(AC['maior'][(c + 1) % 4]) if p != 'p' else h
    for s in (0, 3, 6, 8, 11):
        for m in h:
            M.nota('gota' if p in 'ip' else 'metal', m, c, s, 2, .8, conta=.1)
    for m in seg:
        M.nota('gota' if p in 'ip' else 'metal', m, c, 14, 2, 1., conta=.15)
    grave(M, c, h, (0, 6, 8, 10), .9); M.nota('baixo', seg[0] - 24, c, 14, 2, 1.)
    if p != 'i':
        for s in (0, 7, 8) if p != 'r' else (0, 4, 8, 12):
            M.bate('bumbo', c, s)
        M.bate('palma', c, 4); M.bate('palma', c, 12); M.ritmo('prato', c, 'x.x.' * 4, .8)
    if p == 'r':
        for m in h:
            M.nota('lead', m + 12, c, 0, 6, .4); M.nota('lead', m + 12, c, 8, 5, .4)
    canto(M, c, p, h, r)


PROVAS = dict(
    samba=lambda: prova('samba', 104, 'maior', samba), reggae=lambda: prova('reggae', 78, 'menor', reggae, 'i2 v8 p2 r8 q2 r8 f1'),
    bossa=lambda: prova('bossa', 132, 'bossa', bossa), balada=lambda: prova('balada', 70, 'maior', balada, 'i2 v8 r8 q2 r8 f1'),
    dnb=lambda: prova('dnb', 174, 'menor', dnb, 'i8 v8 p4 r16 q8 p2 r16 f2'), house=lambda: prova('house', 124, 'menor', house, 'i4 v8 q8 p2 r8 q4 p2 r8 f2'),
    shuffle=lambda: prova('shuffle', 112, 'blues', shuffle), rap=lambda: prova('rap', 88, 'menor', rap, 'i2 v8 p2 r8 v6 r8 f1', suingue=.28),
    pop=lambda: prova('pop', 108, 'maior', pop, 'i4 v8 p4 r8 v8 p4 r8 q4 r8 f2'), metal=lambda: prova('metal', 168, 'menor', metal, 'i4 v8 p4 r8 v8 p4 r16 f2'), rock=lambda: prova('rock', 118, 'maior', rock),
    tambor=lambda: prova('tambor', 130, 'menor', tambor), violao=lambda: prova('violao', 96, 'maior', violao))


def torcer(y, g, fundo, periodo):
    """Banda sem metrônomo: o andamento respira `fundo` para mais e para menos; o gabarito é torcido junto."""
    n = y.shape[-1]
    t = np.arange(n) / SR
    passo = 1 + fundo * np.sin(2 * np.pi * t / periodo)
    novo = np.cumsum(passo) / SR  # instante novo de cada amostra antiga
    alvo = np.arange(int(novo[-1] * SR)) / SR
    z = np.interp(alvo, novo, y)
    f = lambda v: float(np.interp(v, t, novo))  # noqa: E731
    return z, dict(batidas=[f(v) for v in g['batidas']], uns=[f(v) for v in g['uns']], quedas=[f(v) for v in g['quedas']],
                   golpes=[[f(a), b] for a, b in g['golpes']], repiques=[[f(a), f(b), n] for a, b, n in g['repiques']])


def gabarito(M):
    return dict(batidas=[M.t(c, 4 * b) for c in range(M.n_comp) for b in range(4)], uns=[M.t(c) for c in range(M.n_comp)], quedas=M.quedas,
                golpes=[[M.t(c, s), round(min(1., g[0]), 3)] for (c, s), g in sorted(M.golpes.items())],
                repiques=[[r['toques'][0], r['fim'], len(r['toques'])] for r in M.repiques])


if __name__ == '__main__':
    pasta = sys.argv[1]
    os.makedirs(pasta, exist_ok=True)
    for nome in sys.argv[2:] or PROVAS:
        M = PROVAS[nome]()
        vol = dict(bateria=.9, solo=.75, veludo=.6, baixo=.7, reese=.6, cama=.5, metal=.5, gota=.9, guitarra=.3, efeitos=.3)
        y = M.mixar(vol, dict(baixo=.3, cama=.4), dict(solo=.15, gota=.1), dict(solo=.25, gota=.2, metal=.15, bateria=.05)).mean(axis=0)
        g = gabarito(M)
        for sufixo, (z, q) in [('', (y, g))] + ([('~', torcer(y, g, .035, 23))] if nome in ('rock', 'balada', 'samba', 'violao', 'shuffle') else []):
            r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '22050', '-f', 'f32le', f'{pasta}/{nome}{sufixo}.f32'], input=z.astype('<f4').tobytes())
            assert r.returncode == 0
            json.dump(q, open(f'{pasta}/{nome}{sufixo}.json', 'w'))
        print(nome, round(len(y) / SR, 1), 's')
