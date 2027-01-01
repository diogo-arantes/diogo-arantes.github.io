"""
FAIXAS — as cinco primeiras músicas prontas (as outras cinco estão em lado_b.py): melodia, harmonia, bateria e mixagem de cada uma.
Garante: toda frase de oito compassos pergunta e responde, e termina na tônica; todo refrão é anunciado por virada ou repique; a música acaba resolvida.
Uso: python3 faixas.py [nome ...]   (sem nomes, produz todas) -> <nome>.mp3 e <nome>.json
"""
import re
import sys
import time
from motor import Mesa, midi, gravar, primeiro_som

T4 = ['tom1', 'tom2', 'tom3', 'tom4']


def notas(s):
    """'0A4:3 3C5:3' -> [(passo, midi, duração)]"""
    return [(int(p), midi(n), int(d)) for p, n, d in re.findall(r'(\d+)([A-G][#b]?\d):(\d+)', s)]


def cantar(M, timbre, c, frase, v=1., conta=.55, oitava=0, tom=0, **k):
    for p, m, d in notas(frase):
        M.nota(timbre, m + 12 * oitava + tom, c, p, d * .94, v, conta=conta, **k)


def acorde(s):
    return [midi(n) for n in s.split()]


# ------------------------------------------------------------------ 1. RETROVISOR: rock de sintetizador, reto e brilhante
def retrovisor():
    M = Mesa('Retrovisor', 148, 9, True, 54)
    AC = [acorde(x) for x in ('A3 C4 E4 A4', 'A3 C4 F4 A4', 'G3 C4 E4 G4', 'G3 B3 D4 G4', 'A3 C4 E4 A4', 'A3 C4 F4 A4', 'A3 D4 F4 A4', 'A3 C4 E4 A4')]
    B7 = acorde('G#3 B3 E4 G#4')  # dominante que resolve o compasso 7 no 8
    RZ = [midi(x) for x in ('A1', 'F1', 'C2', 'G1', 'A1', 'F1', 'D2', 'A1')]
    REF = ['0A4:3 3C5:3 6E5:2 8D5:3 11C5:3 14B4:2', '0C5:6 6A4:2 8C5:4 12F5:4', '0E5:3 3D5:3 6C5:2 8G4:4 12C5:2 14D5:2', '0D5:6 6B4:2 8G4:4 12B4:4',
           '0A4:3 3C5:3 6E5:2 8A5:3 11G5:3 14E5:2', '0F5:6 6E5:2 8C5:4 12A5:4', '0A5:3 3F5:3 6D5:2 8G#5:3 11E5:3 14B4:2', '0A5:6 6E5:2 8C5:2 10B4:2 12A4:4']
    EST = ['0E4:4 6A4:2 8B4:4 12C5:4', '0C5:6 6A4:2 8F4:8', '0E4:4 6G4:2 8C5:4 12B4:4', '0B4:6 6G4:2 8D4:8',
           '0E4:4 6A4:2 8B4:4 12C5:4', '0C5:4 4D5:4 8C5:4 12A4:4', '0D5:4 4A4:4 8B4:4 12G#4:4', '0A4:12']

    def baixo(c, h, v=1.):
        for s in range(16):
            r = RZ[h] if not (h == 6 and s >= 8) else midi('E1')
            if s % 4:
                M.nota('baixo', r + (12 if s % 8 == 7 else 0), c, s, .9, v * (.95 if s % 2 == 0 else .8), conta=.05)
            else:
                M.nota('baixo', r, c, s, .9, v * .7, conta=.12)

    def guitarra(c, h, cheia):
        r = RZ[h] + 12
        r2 = midi('E2') if h == 6 else r
        if cheia:
            M.guitarra(r, c, 0, 7.6)
            M.guitarra(r2, c, 8, 7.6)
        else:
            for s in (0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15):
                M.guitarra(r2 if s >= 8 else r, c, s, .9, .9 if s % 4 == 0 else .7, abafada=True)

    def bateria(c, cheia, corta=16):
        for s in (0, 4, 8, 12):
            if s < corta:
                M.bate('bumbo', c, s)
        for s in (4, 12):
            if s < corta:
                M.bate('caixa', c, s, .95)
        if cheia and corta == 16:
            M.bate('bumbo', c, 14, .8)
        for s in range(0, 16, 2):
            if s < corta or s % 4 == 0:
                M.bate('aberto' if s % 4 == 2 and cheia else 'prato', c, s, .55 if s % 4 == 2 else .42, .25)
        if cheia:
            for s in range(1, 16, 2):
                M.bate('prato', c, s, .22, -.25)

    def arpejo(c, h, v):
        a = AC[h]
        for s in range(16):
            x = B7 if h == 6 and s >= 8 else a
            M.nota('arpejo', x[[0, 1, 2, 3, 2, 1, 2, 3][s % 8]] + 12, c, s, .8, v * (1 if s % 4 == 0 else .75))

    def cama(c, h, v, timbre='cama'):
        for m in AC[h]:
            M.nota(timbre, m, c, 0, 8 if h == 6 else 15.8, v)
        if h == 6:
            for m in B7:
                M.nota(timbre, m, c, 8, 7.8, v)

    c = 0
    M.secao(c, 'Abertura', .3)
    for i in range(4):
        arpejo(c, i, .8)
        cama(c, i, .5)
        if i >= 2:
            baixo(c, i, .7)
            for s in (0, 4, 8, 12):
                M.bate('bumbo', c, s, .8)
        c += 1
    M.repique(3, 12, 16, 1, T4, .6)
    M.secao(c, 'Estrofe', .55)
    for i in range(8):
        cantar(M, 'leadfino', c, EST[i], .8, .45)
        baixo(c, i)
        guitarra(c, i, False)
        cama(c, i, .32)
        bateria(c, False, 12 if i == 3 else 8 if i == 7 else 16)
        if i == 3:
            M.repique(c, 12, 16, 1, ['caixa', 'caixa', 'tom2', 'tom3'], .6)
        if i == 7:
            M.repique(c, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .55)
        c += 1
    subida(M, c, 4, lambda k, i: (cama(k, [5, 6, 5, 6][i], .55), arpejo(k, [5, 6, 5, 6][i], .8), baixo(k, [5, 6, 5, 6][i], .8)))
    c += 4

    def refrao(c, n, dobra, tom=0):
        M.impacto(c)
        for i in range(n):
            h = i % 8
            cantar(M, 'lead', c, REF[h], 1., .6)
            if dobra:
                cantar(M, 'leadfino', c, REF[h], .4, 0, oitava=1)
            guitarra(c, h, True)
            baixo(c, h)
            arpejo(c, h, .55)
            cama(c, h, .5)
            fim8, fim4 = h == 7, h == 3
            bateria(c, True, 8 if fim8 else 12 if fim4 else 16)
            if fim4:
                M.repique(c, 12, 16, 2, ['caixa', 'caixa', 'tom1', 'tom2', 'tom3', 'tom3', 'tom4', 'tom4'], .5)
            if fim8:
                M.repique(c, 8, 16, 1, ['caixa', 'tom1', 'tom1', 'caixa', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
            if h == 4:
                M.bate('ataque', c, 0, .7)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, 8, False)
    M.secao(c, 'Ponte', .4)
    for i in range(8):
        cama(c, i, .75)
        cantar(M, 'leadfino', c, REF[i], .55, .4)
        if i % 2 == 0:
            M.bate('ataque', c, 0, .4)
        for m, s in ((0, 0), (1, 6), (2, 10)):
            M.sino(AC[i][m] + 12, c, s, 4, .5)
        if i >= 4:
            baixo(c, i, .7)
            for s in (0, 8):
                M.bate('bumbo', c, s, .9)
            M.bate('caixa', c, 12, .7)
        c += 1
    M.repique(c - 1, 12, 16, 1, T4, .6)
    subida(M, c, 4, lambda k, i: (cama(k, [5, 6, 5, 6][i], .55), arpejo(k, [5, 6, 5, 6][i], .9), guitarra(k, [5, 6, 5, 6][i], False)))
    c += 4
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, 16, True)
    M.secao(c, 'Chegada', .5)  # resolução: subdominante, dominante e tônica
    cama(c, 6, .8)
    M.guitarra(midi('D2'), c, 0, 7.5)
    M.guitarra(midi('E2'), c, 8, 7.5)
    cantar(M, 'lead', c, '0F5:4 4D5:4 8E5:4 12G#5:4', 1., .6)
    for s in (0, 8):
        M.bate('bumbo', c, s)
        M.bate('ataque', c, s, .6)
    M.repique(c, 12, 16, 2, T4, .6)
    c += 1
    final(M, c, acorde('A2 E3 A3 C4 E4 A4'), midi('A1'), midi('A5'))
    M.guitarra(midi('A2'), c, 0, 14)
    vol = dict(bateria=0.92, baixo=0.75, guitarra=0.27, lead=0.76, leadfino=0.68, arpejo=0.68, cama=0.35, sino=0.75, efeitos=0.32)
    return M, vol, dict(baixo=.6, guitarra=.35, cama=.7, arpejo=.45, lead=.2), dict(lead=.22, leadfino=.3, arpejo=.25, sino=.35), dict(lead=.16, leadfino=.22, cama=.25, sino=.35, bateria=.06), None, 60 / 148


def subida(M, c, n, harmonia, peca='caixa'):
    """Preparação do refrão: caixa que dobra de velocidade a cada compasso, ruído subindo e um respiro no fim."""
    M.secao(c, 'Subida', .7)
    M.subida(c, n)
    for i in range(n):
        harmonia(c + i, i)
        falta = n - i
        if falta > 2:
            for s in range(0, 16, 4):
                M.bate(peca, c + i, s, .55 + .1 * i)
                M.bate('bumbo', c + i, s, .9)
        elif falta == 2:
            for s in range(0, 8, 2):
                M.bate(peca, c + i, s, .6)
            for s in (0, 4, 8, 12):
                M.bate('bumbo', c + i, s, .9)
            M.repique(c + i, 8, 16, 1, [peca], .45, .8)
        else:
            M.repique(c + i, 0, 8, 1, [peca], .5, .8)
            M.repique(c + i, 8, 14, 2, [peca], .5, 1.)
    M.inverso(c + n)


def final(M, c, ac, raiz, topo):
    """Último acorde: tudo junto, soando até sumir."""
    M.impacto(c)
    M.bate('bumbo', c, 0)
    for m in ac:
        M.nota('cama', m, c, 0, 15, .9, r=1.2)
    M.nota('baixao', raiz, c, 0, 12, 1., r=.8)
    M.nota('lead', topo, c, 0, 12, .7, conta=.6, r=1.)
    M.sino(topo, c, 0, 14, .6)


# ------------------------------------------------------------------ 2. GIRO VERMELHO: drum and bass
def giro():
    M = Mesa('Giro Vermelho', 174, 5, True, 65)
    AC = [acorde(x) for x in ('F3 Ab3 C4 Eb4', 'F3 Ab3 C4 Db4', 'Eb3 Ab3 C4 Eb4', 'Eb3 G3 Bb3 Eb4', 'F3 Ab3 C4 Eb4', 'F3 Ab3 C4 Db4', 'F3 Bb3 Db4 F4', 'F3 Ab3 C4 F4')]
    C7 = acorde('E3 G3 Bb3 C4')
    RZ = [midi(x) for x in ('F1', 'Db2', 'Ab1', 'Eb2', 'F1', 'Db2', 'Bb1', 'F1')]
    REF = ['0C5:6 6Eb5:2 8F5:8', '0Ab5:4 4G5:2 6F5:4 10Eb5:2 12C5:4', '0C5:6 6Eb5:2 8G5:6 14Ab5:2', '0Bb5:6 6G5:4 10Eb5:6',
           '0C5:6 6Eb5:2 8F5:6 14Ab5:2', '0C6:6 6Bb5:2 8Ab5:4 12F5:4', '0Db6:4 4Bb5:4 8C6:3 11Bb5:3 14G5:2', '0F5:12']
    RIFE = ['0F4:2 3Ab4:2 6C5:2 10Bb4:2 12Ab4:2', '0F4:2 3Ab4:2 6Db5:2 10C5:2 12Ab4:2', '0Eb4:2 3Ab4:2 6C5:2 10Eb5:2 12C5:2', '0Eb4:2 3G4:2 6Bb4:2 10Eb5:2 12Db5:2',
            '0F4:2 3Ab4:2 6C5:2 10Bb4:2 12Ab4:2', '0F4:2 3Ab4:2 6Db5:2 10F5:2 12Eb5:2', '0F4:2 3Bb4:2 6Db5:2 8E5:2 11C5:2 14Bb4:2', '0F4:4 6C5:2 8F5:4']
    QUEBRA = [('x.........x.....', '....x.......x...', '.......-.-.....-'), ('x.x.......x.....', '....x.......x...', '..-....-.-....-.')]

    def bateria(c, i, corta=16, v=1.):
        b, cx, f = QUEBRA[i % 2]
        for s in range(corta):
            if b[s] == 'x':
                M.bate('bumbo', c, s, v)
            if cx[s] == 'x':
                M.bate('caixa', c, s, v)
                M.bate('palma', c, s, .35 * v)
            if f[s] == '-':
                M.bate('caixinha', c, s, .55 * v)
        for s in range(0, 16, 2):
            if s < corta:
                M.bate('conducao' if s % 4 == 0 else 'prato', c, s, .5 if s % 4 == 0 else .6, .3)
        for s in range(1, 16, 2):
            if s < corta:
                M.bate('ganza', c, s, .4, -.3)

    def grave(c, h, v=1.):
        r = RZ[h]
        for s, d, o in ((0, 5.5, 0), (6, 3.5, 0), (10, 2.8, 12 if h % 2 else 0), (13, 2.6, 0)):
            x = midi('C2') if h == 6 and s >= 8 else r
            M.nota('reese', x + o, c, s, d, v, conta=.15, desliza=.84 if s == 13 else 1., tdesl=.05 if s == 13 else 0.)

    def cama(c, h, v):
        for m in AC[h]:
            M.nota('cama', m + 12, c, 0, 8 if h == 6 else 15.8, v)
        if h == 6:
            for m in C7:
                M.nota('cama', m + 12, c, 8, 7.8, v)

    def facada(c, h, v=1.):
        for s in (0, 3, 6, 11):
            for m in (C7 if h == 6 and s >= 8 else AC[h]):
                M.nota('esfaqueia', m + 12, c, s, 1.4, v * (.9 if s else 1), conta=.05)

    c = 0
    M.secao(c, 'Abertura', .3)
    for i in range(6):
        h = [0, 1, 2, 3, 6, 7][i]
        cama(c, h, .7)
        cantar(M, 'gota', c, RIFE[h], .8, .45)
        if i >= 2:
            for s in range(0, 16, 2):
                M.bate('prato', c, s, .5, .2)
            M.bate('bumbo', c, 0, .9)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['caixa'], .35, .9)
    M.secao(c, 'Estrofe', .62)
    for i in range(8):
        cantar(M, 'gota', c, RIFE[i], .9, .45)
        grave(c, i, .85)
        cama(c, i, .3)
        bateria(c, i, 12 if i == 3 else 8 if i == 7 else 16)
        if i == 3:
            M.repique(c, 12, 16, 1, ['caixa', 'caixa', 'tom1', 'tom3'], .6)
        if i == 7:
            M.repique(c, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'caixa', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
        c += 1
    PS = [5, 6, 5, 6]
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .6), cantar(M, 'gota', k, RIFE[PS[i]], .8, .35)))
    c += 4

    def refrao(c, n, dobra):
        M.impacto(c)
        for i in range(n):
            h = i % 8
            cantar(M, 'lead', c, REF[h], 1., .6)
            if dobra:
                cantar(M, 'lead', c, REF[h], .5, 0, oitava=-1)
                cantar(M, 'gota', c, RIFE[h], .55, .1, oitava=1)
            grave(c, h)
            facada(c, h, .8)
            cama(c, h, .35)
            bateria(c, i, 8 if h == 7 else 12 if h == 3 else 16)
            if h == 3:
                M.repique(c, 12, 16, 2, ['caixa', 'caixinha', 'caixa', 'caixinha', 'caixa', 'caixa', 'caixa', 'caixa'], .45)
            if h == 5:
                M.repique(c, 13, 16, 2, ['caixinha'], .5, .9)
            if h == 7:
                M.repique(c, 8, 16, 1, ['caixa', 'tom1', 'caixa', 'tom2', 'caixa', 'tom3', 'caixa', 'tom4'], .6)
            if h == 4:
                M.bate('ataque', c, 0, .6)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, 16, False)
    M.secao(c, 'Ponte', .35)
    for i in range(8):
        cama(c, i, .85)
        cantar(M, 'leadfino', c, REF[i], .6, .4)
        for s, k in ((0, 0), (4, 1), (8, 2), (12, 3)):
            M.sino((C7 if i == 6 and s >= 8 else AC[i])[k] + 24, c, s, 3, .35)
        if i >= 4:
            M.bate('bumbo', c, 0, .9)
            M.bate('caixa', c, 8, .7)
        c += 1
    M.repique(c - 1, 8, 16, 1, T4, .5)
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .6), cantar(M, 'gota', k, RIFE[PS[i]], .9, .35), grave(k, PS[i], .5) if i < 3 else None))
    c += 4
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, 16, True)
    M.secao(c, 'Chegada', .5)
    for i, h in enumerate((5, 6)):
        cama(c, h, .8)
        cantar(M, 'lead', c, REF[h], 1., .6)
        grave(c, h, .9)
        for s in (0, 8):
            M.bate('bumbo', c, s)
        M.bate('caixa', c, 4)
        c += 1
    M.repique(c - 1, 8, 16, 1, T4, .6)
    final(M, c, acorde('F2 C3 F3 Ab3 C4 F4'), midi('F1'), midi('F5'))
    vol = dict(bateria=0.95, reese=0.4, lead=0.54, gota=0.9, cama=0.44, esfaqueia=0.48, leadfino=0.65, sino=0.68, efeitos=0.32, baixao=0.4)
    return M, vol, dict(reese=.55, cama=.6, esfaqueia=.45, lead=.15), dict(lead=.24, gota=.3, leadfino=.3, esfaqueia=.15, sino=.3), dict(lead=.2, gota=.2, leadfino=.25, cama=.3, sino=.35, bateria=.05), dict(reese=1.9), 60 / 174 * 1.0


# ------------------------------------------------------------------ 3. ÚLTIMA VOLTA: eurobeat, com subida de tom no refrão final
def ultima():
    M = Mesa('Última Volta', 156, 4, True, 59)
    AC = [acorde(x) for x in ('G3 B3 E4 G4', 'G3 C4 E4 G4', 'F#3 A3 D4 F#4', 'F#3 B3 D4 F#4', 'G3 B3 E4 G4', 'G3 C4 E4 G4', 'F#3 A3 D4 F#4', 'G3 B3 E4 G4')]
    B7 = acorde('F#3 A3 B3 D#4')
    RZ = [midi(x) for x in ('E1', 'C2', 'D2', 'B1', 'E1', 'C2', 'D2', 'E1')]
    REF = ['0B4:2 2E5:2 4G5:3 7F#5:1 8E5:2 10B5:4 14A5:2', '0G5:3 3E5:3 6C5:2 8E5:2 10G5:2 12A5:2 14G5:2', '0F#5:3 3D5:3 6A5:4 10G5:2 12F#5:2 14E5:2', '0D5:3 3B4:3 6F#5:6 12D5:2 14D#5:2',
           '0B4:2 2E5:2 4G5:3 7F#5:1 8E5:2 10B5:4 14A5:2', '0C6:3 3B5:3 6G5:2 8A5:2 10B5:2 12G5:4', '0A5:3 3F#5:3 6D5:2 8B5:3 11A5:3 14F#5:2', '0E5:8 10B4:2 12D5:2 14D#5:2']
    RIFE = ['0E5:1 1E5:1 2B5:2 4E5:1 5E5:1 6G5:2 8F#5:1 9E5:1 10D5:2 12E5:4', '0E5:1 1E5:1 2C6:2 4E5:1 5E5:1 6G5:2 8A5:1 9G5:1 10E5:2 12G5:4', '0D5:1 1D5:1 2A5:2 4D5:1 5D5:1 6F#5:2 8G5:1 9F#5:1 10D5:2 12F#5:4', '0B4:1 1B4:1 2F#5:2 4B4:1 5B4:1 6D5:2 8F#5:1 9D5:1 10B4:2 12F#5:4']
    EST = ['0E4:3 3G4:3 6B4:6 12A4:2 14G4:2', '0G4:6 6E4:2 8C4:4 12E4:4', '0F#4:3 3A4:3 6D5:6 12C5:2 14A4:2', '0B4:8 8F#4:4 12B4:4',
           '0E4:3 3G4:3 6B4:6 12D5:2 14B4:2', '0C5:6 6B4:2 8G4:4 12C5:4', '0A4:3 3D5:3 6F#5:2 8D#5:4 12B4:4', '0E5:12']

    def baixo(c, h, t=0, v=1.):
        for b in range(4):
            r = (midi('B1') if h == 6 and b >= 2 else RZ[h]) + t
            for s, o, w in ((1, 0, .55), (2, 0, 1.), (3, 12, .8)):
                M.nota('baixo', r + o, c, b * 4 + s, .85, v * w, conta=.06)

    def cama(c, h, v, t=0):
        for m in AC[h]:
            M.nota('cama', m + t, c, 0, 8 if h == 6 else 15.8, v)
        if h == 6:
            for m in B7:
                M.nota('cama', m + t, c, 8, 7.8, v)

    def metais(c, h, t=0, v=1.):
        for s, d in ((0, 2), (3, 2), (6, 4), (12, 3)):
            for m in (B7 if h == 6 and s >= 8 else AC[h]):
                M.nota('metal', m + 12 + t, c, s, d * .8, v, conta=.04)

    def arpejo(c, h, v, t=0):
        for s in range(16):
            a = B7 if h == 6 and s >= 8 else AC[h]
            M.nota('arpejo', a[(s * 3) % 4] + 12 + 12 * (s % 4 == 3) + t, c, s, .7, v)

    def bateria(c, cheia, corta=16):
        for s in range(0, corta, 4):
            M.bate('bumbo', c, s)
            M.bate('aberto', c, s + 2, .8, .1)
        for s in (4, 12):
            if s < corta:
                M.bate('caixa', c, s, .8)
                M.bate('palma', c, s, .6)
        for s in range(corta):
            M.bate('prato', c, s, .4 if s % 2 == 0 else .25, -.2)
        if cheia:
            for s in (3, 6, 11, 14):
                if s < corta:
                    M.bate('tamborim', c, s, .4, .4)

    c = 0
    M.secao(c, 'Abertura', .5)
    for i in range(8):
        cantar(M, 'metal', c, RIFE[i % 4], .95, .5)
        if i >= 4:
            baixo(c, i % 4)
            bateria(c, False, 12 if i == 7 else 16)
            cantar(M, 'leadfino', c, RIFE[i % 4], .4, 0, oitava=1)
        else:
            cama(c, i % 4, .5)
            for s in (0, 4, 8, 12):
                M.bate('bumbo', c, s, .8)
        if i == 3:
            M.repique(c, 12, 16, 2, ['caixa'], .4)
        if i == 7:
            M.repique(c, 12, 16, 1, T4, .6)
        c += 1
    M.secao(c, 'Estrofe', .6)
    for i in range(8):
        cantar(M, 'leadfino', c, EST[i], .85, .5)
        baixo(c, i)
        arpejo(c, i, .4)
        cama(c, i, .35)
        bateria(c, False, 12 if i in (3, 7) else 16)
        if i == 3:
            M.repique(c, 12, 16, 1, ['caixa', 'caixa', 'tom1', 'tom2'], .6)
        if i == 7:
            M.repique(c, 12, 16, 2, ['tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom3', 'tom4', 'tom4'], .5)
        c += 1
    PS = [1, 2, 1, 6]
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .6), metais(k, PS[i], 0, .5), arpejo(k, PS[i], .6)))
    for i in range(3):
        M.bate('grito', c + i, 12, .5)
    c += 4

    def refrao(c, n, t, dobra):
        M.impacto(c)
        for i in range(n):
            h = i % 8
            cantar(M, 'lead', c, REF[h], 1., .6, tom=t)
            if dobra:
                cantar(M, 'leadfino', c, REF[h], .4, 0, oitava=1, tom=t)
            baixo(c, h, t)
            metais(c, h, t, .55)
            arpejo(c, h, .4, t)
            cama(c, h, .35, t)
            bateria(c, True, 12 if h in (3, 7) else 16)
            if h % 2 == 1 and h not in (3, 7):
                M.bate('grito', c, 12, .6)
                M.bate('grito2', c, 14, .5)
            if h == 3:
                M.repique(c, 12, 16, 1, ['caixa', 'tom1', 'tom2', 'tom4'], .6)
            if h == 7:
                M.repique(c, 12, 16, 2, ['caixa'], .5)
            if h == 4:
                M.bate('ataque', c, 0, .7)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, 8, 0, False)
    M.secao(c, 'Rife', .8)
    for i in range(4):
        cantar(M, 'metal', c, RIFE[i], 1., .5)
        cantar(M, 'leadfino', c, RIFE[i], .45, 0, oitava=1)
        baixo(c, i)
        bateria(c, True, 8 if i == 3 else 16)
        if i == 3:
            M.repique(c, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
        c += 1
    M.secao(c, 'Ponte', .4)
    for i in range(4):
        h = [1, 2, 0, 6][i]
        cama(c, h, .9)
        cantar(M, 'leadfino', c, REF[[1, 2, 4, 6][i]], .6, .4)
        for s in (0, 6, 12):
            M.sino(AC[h][s // 6] + 12, c, s, 4, .5)
        if i % 2 == 0:
            M.bate('ataque', c, 0, .4)
        c += 1
    PF = [1, 2, 1, 6]
    subida(M, c, 4, lambda k, i: (cama(k, PF[i], .6, 0 if i < 2 else 2), metais(k, PF[i], 0 if i < 2 else 2, .6), arpejo(k, PF[i], .7, 0 if i < 2 else 2)))  # sobe um tom no meio
    for i in range(3):
        M.bate('grito', c + i, 12, .6)
    c += 4
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, 16, 2, True)
    M.secao(c, 'Chegada', .5)
    for i, h in enumerate((5, 6, 6)):
        if i == 2:
            break
        cama(c, h, .8, 2)
        metais(c, h, 2, .8)
        cantar(M, 'lead', c, REF[h], 1., .6, tom=2)
        baixo(c, h, 2)
        for s in (0, 4, 8, 12) if i == 0 else (0, 4):
            M.bate('bumbo', c, s)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
    final(M, c, acorde('F#2 C#3 F#3 A3 C#4 F#4'), midi('F#1'), midi('F#5'))
    M.bate('grito', c, 0, .7)
    vol = dict(bateria=0.92, baixo=0.69, lead=0.63, leadfino=0.6, metal=0.6, arpejo=0.58, cama=0.48, sino=0.75, efeitos=0.32, baixao=0.4)
    return M, vol, dict(baixo=.5, cama=.65, arpejo=.4, metal=.3, lead=.15), dict(lead=.2, leadfino=.28, metal=.16, arpejo=.25, sino=.3), dict(lead=.18, leadfino=.22, metal=.2, cama=.25, sino=.35, bateria=.06), None, 60 / 156


# ------------------------------------------------------------------ 4. FUMAÇA DE PNEU: phonk de drift
def fumaca():
    M = Mesa('Fumaça de Pneu', 160, 1, True, 60)
    AC = [acorde(x) for x in ('C#3 E3 G#3', 'C#3 E3 G#3', 'A2 C#3 E3', 'G#2 B2 D#3', 'C#3 E3 G#3', 'C#3 E3 G#3', 'A2 C#3 E3', 'C#3 E3 G#3')]
    G7 = acorde('G#2 C3 D#3')
    RZ = [midi(x) for x in ('C#2', 'C#2', 'A1', 'G#1', 'C#2', 'C#2', 'A1', 'C#2')]
    SINO = ['0C#5:2 2C#5:2 4E5:2 6C#5:2 8B4:2 10C#5:4 14E5:2', '0F#5:2 2E5:2 4C#5:4 8B4:2 10G#4:2 12B4:4', '0A4:2 2A4:2 4C#5:2 6E5:2 8D5:2 10C#5:4 14B4:2', '0G#4:2 2B4:2 4D#5:4 8C#5:2 10B4:2 12G#4:4',
            '0C#5:2 2C#5:2 4E5:2 6C#5:2 8B4:2 10C#5:4 14E5:2', '0G#5:3 3F#5:3 6E5:2 8F#5:2 10E5:2 12C#5:4', '0A5:2 2G#5:2 4E5:4 8D#5:3 11C5:3 14G#4:2', '0C#5:4 4G#4:2 6C#5:2 8E5:2 10D#5:2 12C#5:4']

    def baixo(c, h, v=1.):
        r = RZ[h]
        r2 = midi('G#1') if h == 6 else r
        for s, d, x, dl in ((0, 3, r, 1.), (3, 2.6, r, 1.), (6, 1.8, r, 1.), (8, 2.6, r2, 1.), (11, 2.6, r2, 1.), (14, 1.8, r2, 1.335 if h % 2 else .75)):
            M.nota('baixao', x, c, s, d, v, conta=.14, desliza=dl, tdesl=.09 if dl != 1 else 0.)

    def coro(c, h, v):
        for m in AC[h]:
            M.nota('camasuja', m + 12, c, 0, 8 if h == 6 else 15.8, v)
        if h == 6:
            for m in G7:
                M.nota('camasuja', m + 12, c, 8, 7.8, v)

    def campana(c, h, v=1., oitava=0, conta=.5):
        for p, m, _ in notas(SINO[h]):
            M.campana(m + 12 * oitava, c, p, v * (1 if p % 4 == 0 else .85), conta=conta)

    def bateria(c, i, cheia, corta=16):
        for s in range(0, corta, 4):
            M.bate('bumbao', c, s)
        if cheia and corta == 16:
            M.bate('bumbao', c, 6 if i % 2 else 14, .75)
        for s in (4, 12):
            if s < corta:
                M.bate('caixa', c, s, .8)
                M.bate('palma', c, s, .8)
        for s in range(0, corta, 2):
            M.bate('aberto' if s % 4 == 2 else 'prato', c, s, .6, .2)
        if cheia and i % 2 == 0 and corta == 16:  # chimbau em tercina de semicolcheia
            for k in range(6):
                M.bate('prato', c, 12 + k * 2 / 3, .4 + .06 * k, -.3, conta=False)

    c = 0
    M.secao(c, 'Abertura', .3)
    for i in range(4):
        campana(c, i, .75)
        coro(c, i, .8)
        if i >= 2:
            for s in (0, 8):
                M.bate('bumbao', c, s, .8)
        c += 1
    M.repique(c - 1, 12, 16, 1, ['palma'], .5)
    M.secao(c, 'Estrofe', .6)
    for i in range(8):
        campana(c, i)
        baixo(c, i, .8)
        coro(c, i, .4)
        bateria(c, i, False, 12 if i == 3 else 8 if i == 7 else 16)
        if i == 3:
            M.repique(c, 12, 16, 1, ['caixa'], .6)
        if i == 7:
            M.repique(c, 8, 12, 1, ['caixa'], .5, .8)
            M.repique(c, 12, 16, 2, ['caixa'], .55)
        c += 1
    PS = [2, 3, 2, 6]
    subida(M, c, 4, lambda k, i: (campana(k, PS[i], .8), coro(k, PS[i], .9)), 'palma')
    M.bate('grito', c + 3, 14, .9)
    c += 4

    def refrao(c, n, dobra):
        M.impacto(c)
        for i in range(n):
            h = i % 8
            campana(c, h, 1., 0, .55)
            if dobra:
                campana(c, h, .5, 1, 0)
                cantar(M, 'leadfino', c, SINO[h], .35, 0, oitava=-1)
            baixo(c, h)
            coro(c, h, .6)
            bateria(c, i, True, 8 if h == 7 else 12 if h == 3 else 16)
            if h in (1, 5):
                M.bate('grito', c, 12, .55)
            if h == 3:
                M.repique(c, 12, 16, 2, ['caixa', 'palma'], .5)
            if h == 6:
                M.repique(c, 13, 16, 2, ['caixinha', 'caixa'], .6)
            if h == 7:
                M.repique(c, 8, 16, 1, ['palma', 'caixa', 'palma', 'caixa', 'tom2', 'tom3', 'tom3', 'tom4'], .6)
            if h == 4:
                M.bate('ataque', c, 0, .6)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, 16, False)
    M.secao(c, 'Ponte', .35)
    for i in range(6):
        h = [0, 1, 2, 3, 6, 7][i]
        coro(c, h, 1.)
        for p, m, d in notas(SINO[h]):
            M.sino(m, c, p, d, .6, conta=.4)
        if i >= 2:
            M.bate('bumbao', c, 0, .8)
            M.bate('palma', c, 8, .6)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['caixinha', 'caixa'], .5)
    subida(M, c, 4, lambda k, i: (campana(k, PS[i], .9), coro(k, PS[i], .9), baixo(k, PS[i], .5) if i < 3 else None), 'palma')
    M.bate('grito', c + 3, 14, .9)
    c += 4
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, 16, True)
    M.secao(c, 'Chegada', .5)
    for s, m in ((0, 'A4'), (3, 'E5'), (6, 'C#5')):
        M.campana(midi(m), c, s, 1., conta=.5)
    M.nota('baixao', midi('A1'), c, 0, 7.5, 1.)
    M.nota('baixao', midi('G#1'), c, 8, 7.5, 1.)
    coro(c, 6, 1.)
    M.bate('bumbao', c, 0)
    M.bate('bumbao', c, 4)
    M.repique(c, 8, 16, 1, ['caixa', 'palma', 'caixa', 'palma', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
    c += 1
    final(M, c, acorde('C#3 G#3 C#4 E4 G#4'), midi('C#2'), midi('C#5'))
    M.campana(midi('C#5'), c, 0, 1.)
    M.campana(midi('G#5'), c, 0, .7)
    vol = dict(bateria=0.95, baixao=0.4, campana=0.68, camasuja=0.4, cama=0.25, lead=0.45, leadfino=0.6, sino=0.85, efeitos=0.33)
    return M, vol, dict(baixao=.75, camasuja=.7, campana=.12), dict(campana=.16, sino=.35, leadfino=.2), dict(campana=.16, camasuja=.35, sino=.35, bateria=.06), dict(baixao=3.2, bateria=1.25), 60 / 160


# ------------------------------------------------------------------ 5. BAILE NO VIADUTO: funk 150 com repinique, tamborim e metais
def baile():
    M = Mesa('Baile no Viaduto', 150, 2, True, 57)
    AC = [acorde(x) for x in ('A3 D4 F4', 'A3 D4 F4', 'Bb3 D4 F4', 'A3 C#4 G4', 'A3 D4 F4', 'Bb3 D4 G4', 'Bb3 D4 F4', 'A3 D4 F4')]
    A7 = acorde('A3 C#4 G4')
    RZ = [midi(x) for x in ('D2', 'D2', 'Bb1', 'A1', 'D2', 'G1', 'Bb1', 'D2')]
    REF = ['0D5:3 3F5:3 6A5:2 8G5:2 10F5:2 12A5:4', '0D5:3 3F5:3 6G5:2 8F5:2 10E5:2 12D5:4', '0Bb5:3 3A5:3 6G5:2 8F5:2 10G5:2 12F5:4', '0E5:3 3G5:3 6Bb5:2 8A5:4 12C#5:4',
           '0D5:3 3F5:3 6A5:2 8G5:2 10F5:2 12A5:4', '0Bb5:3 3A5:3 6G5:2 8Bb5:2 10A5:2 12G5:4', '0F5:3 3D5:3 6F5:2 8E5:3 11G5:3 14C#5:2', '0D5:6 8A4:2 10C5:2 12D5:4']
    CHAMA = ['0D4:2 3D4:2 6F4:2', '8A4:2 10G4:2 12F4:4', '0D4:2 3D4:2 6G4:2', '8E4:2 10G4:2 12C#4:4', '0D4:2 3F4:2 6A4:2', '8Bb4:2 10A4:2 12G4:4', '0F4:3 3E4:3 6D4:2 8E4:4 12C#4:4', '0D4:8']

    def pancada(c, i, cheia, corta=16):
        """O tum-tchá-tchá, tum-tum-tchá do funk, com atabaques respondendo."""
        for s in (0, 8, 10):
            if s < corta:
                M.bate('bumbao', c, s, 1 if s != 10 else .8)
        for s in (3, 6, 12):
            if s < corta:
                M.bate('palma', c, s, .95)
                M.bate('caixinha', c, s, .9)
                M.bate('atabaque1', c, s, .6, .3)
        for s, p in ((2, 'atabaque2'), (5, 'atabaque2'), (11, 'atabaque1'), (14, 'atabaque2'), (15, 'atabaque1')):
            if s < corta:
                M.bate(p, c, s, .5, -.3)
        for s in range(corta):
            M.bate('ganza', c, s, .7 if s % 4 == 2 else .4, .4)
        if cheia:
            for s, ch in enumerate('x.x.xx.x.x.x.xx.'):  # teleco-teco
                if ch == 'x' and s < corta:
                    M.bate('tamborim', c, s, .6, -.45)
            for s, p in ((0, 1), (3, 2), (6, 1), (10, 2), (12, 1)):
                if s < corta:
                    M.bate(f'agogo{p}', c, s, .3, .5)

    def baixo(c, h, v=1.):
        r = RZ[h]
        for s, d in ((0, 2.6), (3, 2.6), (6, 1.8), (8, 1.8), (10, 1.8), (12, 3.6)):
            M.nota('baixao', midi('A1') if h == 6 and s >= 8 else r, c, s, d, v, conta=.14)

    def metais(c, h, v=1.):
        for s, d in ((0, 2), (3, 2), (6, 1.6), (12, 3)):
            for m in (A7 if h == 6 and s >= 8 else AC[h]):
                M.nota('metal', m + 12, c, s, d * .8, v, conta=.05)

    def cama(c, h, v):
        for m in AC[h]:
            M.nota('cama', m, c, 0, 8 if h == 6 else 15.8, v)
        if h == 6:
            for m in A7:
                M.nota('cama', m, c, 8, 7.8, v)

    REPI = ['repi1', 'repi1', 'repi2', 'repi1']
    c = 0
    M.secao(c, 'Abertura', .4)
    for i in range(4):
        for s, ch in enumerate('x.x.xx.x.x.x.xx.'):
            if ch == 'x':
                M.bate('tamborim', c, s, .8, -.3)
                M._golpe(c, s, .12)
        for s, p in ((0, 1), (3, 2), (6, 1), (10, 2), (12, 1)):
            M.bate(f'agogo{p}', c, s, .6, .4)
        cama(c, i, .5)
        if i >= 2:
            M.bate('surdo', c, 0, .8)
            M.bate('surdo', c, 8, 1.)
        c += 1
    M.repique(c - 1, 8, 12, 1, REPI, .5, .8)
    M.repique(c - 1, 12, 16, 2, REPI, .6)
    M.secao(c, 'Estrofe', .6)
    for i in range(8):
        cantar(M, 'gota', c, CHAMA[i], 1., .5)
        baixo(c, i, .85)
        cama(c, i, .3)
        pancada(c, i, False, 12 if i == 3 else 8 if i == 7 else 16)
        if i % 2 == 1:
            M.bate('grito', c, 4, .45)
        if i == 3:
            M.repique(c, 12, 16, 1, REPI, .6)
        if i == 7:
            M.repique(c, 8, 16, 1, ['repi1', 'repi1', 'repi2', 'repi1', 'repi1', 'repi2', 'tom2', 'tom4'], .6)
        c += 1
    PS = [2, 5, 2, 6]
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .7), metais(k, PS[i], .6), baixo(k, PS[i], .6) if i < 2 else None), 'repi1')
    c += 4

    def refrao(c, n, dobra):
        M.impacto(c)
        for i in range(n):
            h = i % 8
            cantar(M, 'lead', c, REF[h], 1., .6)
            if dobra:
                cantar(M, 'leadfino', c, REF[h], .4, 0, oitava=1)
            baixo(c, h)
            metais(c, h, .7)
            cama(c, h, .3)
            pancada(c, i, True, 8 if h == 7 else 12 if h == 3 else 16)
            if h == 1:
                M.repique(c, 12, 16, 1, ['repi2', 'repi1'], .5, .8)
            if h == 3:
                M.repique(c, 12, 16, 2, REPI, .5)
            if h == 5:
                M.repique(c, 13, 16, 2, ['repi1', 'repi2'], .55, .9)
            if h == 7:
                M.repique(c, 8, 12, 1, ['repi1', 'repi2'], .6, .9)
                M.repique(c, 12, 16, 2, ['repi1', 'repi1', 'repi2', 'repi2', 'tom1', 'tom2', 'tom3', 'tom4'], .6)
            if h == 4:
                M.bate('ataque', c, 0, .6)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, 8, False)
    M.secao(c, 'Batucada', .75)  # bateria sozinha: chamada e resposta de repinique
    for i in range(4):
        pancada(c, i, True, 8)
        M.bate('surdo', c, 0)
        M.repique(c, 8, 16, 1 if i % 2 == 0 else 1.5, REPI, .55)
        M.bate('grito', c, 4, .6)
        c += 1
    M.secao(c, 'Ponte', .35)
    for i in range(6):
        h = [2, 5, 0, 2, 6, 7][i]
        cama(c, h, .9)
        cantar(M, 'leadfino', c, REF[[2, 5, 0, 2, 6, 7][i]], .6, .4)
        for s in range(0, 16, 2):
            M.bate('ganza', c, s, .6, .3)
        if i >= 2:
            M.bate('surdo', c, 8, .9)
        c += 1
    M.repique(c - 1, 8, 16, 1, REPI, .45)
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .7), metais(k, PS[i], .7), baixo(k, PS[i], .6) if i < 2 else None), 'repi1')
    c += 4
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, 16, True)
    M.secao(c, 'Chegada', .5)
    for i, h in enumerate((5, 6)):
        cama(c, h, .8)
        metais(c, h, .9)
        baixo(c, h)
        cantar(M, 'lead', c, REF[h], 1., .6)
        pancada(c, i, True, 16 if i == 0 else 8)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['repi1', 'repi1', 'repi2', 'repi2', 'tom1', 'tom2', 'tom3', 'tom4'], .6)
    final(M, c, acorde('D3 A3 D4 F4 A4'), midi('D2'), midi('D5'))
    for m in acorde('A3 D4 F4'):
        M.nota('metal', m + 12, c, 0, 3, .8)
    vol = dict(bateria=0.92, baixao=0.37, gota=0.84, lead=0.58, leadfino=0.54, metal=0.4, cama=0.44, efeitos=0.32)
    return M, vol, dict(baixao=.5, cama=.5, metal=.2, lead=.1), dict(lead=.18, gota=.25, leadfino=.28, metal=.12), dict(lead=.16, gota=.16, leadfino=.22, metal=.2, cama=.25, bateria=.07), dict(baixao=1.6), 60 / 150


FAIXAS = dict(retrovisor=retrovisor, giro=giro, ultima=ultima, fumaca=fumaca, baile=baile)

if __name__ == '__main__':
    from lado_b import LADO_B  # as cinco seguintes; aqui dentro porque lado_b usa as ferramentas deste arquivo
    FAIXAS.update(LADO_B)
    for nome in sys.argv[1:] or FAIXAS:
        ini = time.time()
        M, vol, bombeia, eco, sala, distorce, pulso = FAIXAS[nome]()
        y = M.mixar(vol, bombeia, eco, sala, distorce)
        grade = M.grade(round(pulso, 5))
        grade['primeiro'] = primeiro_som(y)
        gravar(nome, y, grade)
        print(f'{M.titulo}: {y.shape[1] / 44100:.1f} s, {len(M.repiques)} repiques, {time.time() - ini:.0f} s para produzir')
