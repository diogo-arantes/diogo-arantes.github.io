"""
LADO B — mais cinco músicas prontas: piseiro, synthwave lento, rock pesado, trap e eletrônica.
Garante: o mesmo que faixas.py — frase de oito compassos que pergunta e responde, refrão anunciado, final na tônica; cada uma dura de 75 a 90 s, sem precisar de corte.
Uso: por faixas.py (python3 faixas.py poeira farol motor_aberto fume freio).
"""
from motor import Mesa, midi
from faixas import T4, acorde, cantar, final, notas, subida


def cama_de(M, acordes, meio, timbre='cama', oitava=0):
    """Acordes longos; o sétimo compasso troca de acorde na metade."""
    def toca(c, h, v):
        for m in acordes[h]:
            M.nota(timbre, m + 12 * oitava, c, 0, 8 if h == 6 else 15.8, v)
        if h == 6:
            for m in meio:
                M.nota(timbre, m + 12 * oitava, c, 8, 7.8, v)
    return toca


# ------------------------------------------------------------------ 6. POEIRA NO RETÃO: piseiro de sanfona e triângulo
def poeira():
    M = Mesa('Poeira no Retão', 90, 9, True, 31)
    AC = [acorde(x) for x in ('A3 C4 E4', 'A3 C4 F4', 'G3 C4 E4', 'G3 B3 D4', 'A3 C4 E4', 'A3 C4 F4', 'A3 D4 F4', 'A3 C4 E4')]
    E7 = acorde('G#3 B3 E4')
    RZ = [midi(x) for x in ('A1', 'F1', 'C2', 'G1', 'A1', 'F1', 'D2', 'A1')]
    REF = ['0E5:2 2E5:1 3A5:3 6G5:2 8E5:3 11D5:1 12C5:2 14D5:2', '0C5:3 3A4:3 6C5:2 8F5:3 11E5:3 14D5:2',
           '0E5:2 2E5:1 3G5:3 6E5:2 8D5:3 11E5:1 12C5:4', '0D5:3 3B4:3 6D5:2 8G5:3 11F5:3 14D5:2',
           '0E5:2 2E5:1 3A5:3 6G5:2 8A5:3 11B5:1 12C6:4', '0A5:3 3F5:3 6A5:2 8C6:3 11B5:3 14A5:2',
           '0A5:3 3F5:3 6D5:2 8G#5:3 11B5:3 14E5:2', '0A5:6 8E5:2 10C5:2 12A4:4']
    EST = ['0A4:2 3C5:2 6E5:4', '8D5:2 10C5:2 12A4:4', '0G4:2 3C5:2 6E5:4', '8D5:2 10B4:2 12G4:4',
           '0A4:2 3C5:2 6E5:4', '8F5:2 10E5:2 12C5:4', '0D5:3 3F5:3 6D5:2 8E5:4 12G#4:4', '0A4:8']
    cama = cama_de(M, AC, E7)

    def pisada(c, cheia, corta=16):
        """Bumbo de baião com a caixa caindo depois do tempo: é ela que faz o corpo pular."""
        for s, v in ((0, 1), (3, .85), (8, 1), (11, .85)):
            if s < corta:
                M.bate('bumbo', c, s, v)
        for s, p, v in ((4, 'palma', .55), (6, 'caixa', .95), (12, 'palma', .55), (14, 'caixa', .95)):
            if s < corta:
                M.bate(p, c, s, v)
        for s in range(corta):
            M.bate('triabre' if s % 4 == 2 else 'triangulo', c, s, .5 if s % 4 == 2 else .3, .35)
            if cheia:
                M.bate('ganza', c, s, .5 if s % 2 else .25, -.4)
        if cheia:
            for s, k in ((2, 1), (5, 2), (10, 1), (13, 2)):
                if s < corta:
                    M.bate(f'atabaque{k}', c, s, .4, -.3)

    def baixo(c, h, v=1.):
        r = RZ[h]
        for s, d, q in ((0, 2.6, 0), (3, 2.6, 7), (6, 1.8, 0), (8, 2.6, 0), (11, 2.6, 7), (14, 1.8, 12)):
            M.nota('baixo', (midi('E1') if h == 6 and s >= 8 else r) + q, c, s, d, v, conta=.1)

    def teclado(c, h, v=1.):
        for s in (2, 6, 10, 14):
            for m in (E7 if h == 6 and s >= 8 else AC[h]):
                M.nota('metal', m + 12, c, s, 1.1, v, conta=.03)

    c = 0
    M.secao(c, 'Abertura', .4)
    for i in range(3):
        cantar(M, 'sanfona', c, REF[[0, 1, 7][i]], .85, .5)
        cama(c, [0, 1, 7][i], .4)
        for s in range(16):
            M.bate('triabre' if s % 4 == 2 else 'triangulo', c, s, .5 if s % 4 == 2 else .3, .35)
        c += 1
    M.repique(c - 1, 12, 16, 1, ['caixa', 'caixa', 'tom2', 'tom3'], .6)
    M.secao(c, 'Estrofe', .6)
    for i in range(8):
        cantar(M, 'gota', c, EST[i], 1., .5)
        baixo(c, i, .9)
        teclado(c, i, .6)
        pisada(c, False, 12 if i in (3, 7) else 16)
        if i in (3, 7):
            M.repique(c, 12, 16, 1 if i == 3 else 2, ['caixa', 'tom1', 'tom2', 'tom3'], .6)
        c += 1
    subida(M, c, 2, lambda k, i: (cama(k, [5, 6][i], .6), teclado(k, [5, 6][i], .7)))
    c += 2

    def refrao(c, dobra):
        M.impacto(c)
        for h in range(8):
            cantar(M, 'sanfona', c, REF[h], 1., .6)
            if dobra:
                cantar(M, 'leadfino', c, REF[h], .4, 0, oitava=1)
            baixo(c, h)
            teclado(c, h, .8)
            cama(c, h, .3)
            pisada(c, True, 12 if h in (3, 7) else 16)
            if h == 1:
                M.bate('grito', c, 12, .6)
            if h == 3:
                M.repique(c, 12, 16, 2, ['caixa', 'repi1', 'repi2', 'caixa'], .5)
            if h == 7:
                M.repique(c, 12, 16, 1, T4, .65)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, False)
    M.secao(c, 'Subida', .55)
    cama(c, 6, .8)
    cantar(M, 'leadfino', c, REF[6], .7, .4)
    M.subida(c, 1)
    M.repique(c, 8, 16, 1, ['caixa'], .4, 1.)
    M.inverso(c + 1)
    c += 1
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, True)
    M.secao(c - 2, 'Chegada', .6)  # onde o salto final pousa
    final(M, c, acorde('A2 E3 A3 C4 E4'), midi('A1'), midi('A5'))
    M.nota('sanfona', midi('A4'), c, 0, 10, .8)
    vol = dict(bateria=.95, baixo=.72, sanfona=.72, gota=.9, metal=.4, cama=.42, leadfino=.55, lead=.5, sino=.6, baixao=.4, efeitos=.3)
    return M, vol, dict(baixo=.4, cama=.5, metal=.2), dict(sanfona=.14, gota=.25, leadfino=.25, metal=.1), dict(sanfona=.16, gota=.2, metal=.15, cama=.25, bateria=.06), None, 60 / 90 / 2


# ------------------------------------------------------------------ 7. FAROL AZUL: synthwave lento, para dirigir de noite
def farol():
    M = Mesa('Farol Azul', 100, 6, True, 34)
    AC = [acorde(x) for x in ('F#3 A3 C#4 E4', 'F#3 A3 D4 F#4', 'E3 A3 C#4 E4', 'E3 G#3 B3 E4', 'F#3 A3 C#4 E4', 'F#3 A3 D4 F#4', 'F#3 B3 D4 F#4', 'F#3 A3 C#4 F#4')]
    C7 = acorde('F3 G#3 C#4 F4')
    RZ = [midi(x) for x in ('F#1', 'D2', 'A1', 'E2', 'F#1', 'D2', 'B1', 'F#1')]
    REF = ['0C#5:6 6F#5:2 8A5:6 14G#5:2', '0F#5:8 8E5:4 12F#5:4', '0E5:6 6C#5:2 8E5:4 12A5:4', '0G#5:8 8B5:4 12G#5:4',
           '0A5:6 6G#5:2 8F#5:4 12C#6:4', '0B5:6 6A5:2 8F#5:8', '0D5:4 4F#5:4 8F5:4 12G#5:4', '0F#5:12']
    EST = ['0F#4:4 4A4:4 8C#5:8', '4D5:4 8C#5:4 12A4:4', '0E4:4 4A4:4 8C#5:8', '4B4:4 8G#4:4 12E4:4',
           '0F#4:4 4A4:4 8C#5:8', '4D5:4 8F#5:4 12D5:4', '0B4:4 4D5:4 8C#5:4 12G#4:4', '0F#4:12']
    cama = cama_de(M, AC, C7)

    def baixo(c, h, v=1.):
        for s in range(0, 16, 2):
            r = midi('C#2') if h == 6 and s >= 8 else RZ[h]
            M.nota('baixo', r + (12 if s % 8 == 6 else 0), c, s, 1.6, v * (1 if s % 4 == 0 else .85), conta=.08)

    def arpejo(c, h, v):
        for s in range(16):
            a = C7 if h == 6 and s >= 8 else AC[h]
            M.nota('arpejo', a[[0, 2, 1, 3, 2, 1, 3, 2][s % 8]] + 12, c, s, .8, v * (1 if s % 4 == 0 else .7))

    def bateria(c, cheia, corta=16):
        for s in ((0, 8, 10) if cheia else (0, 8)):
            if s < corta:
                M.bate('bumbo', c, s, 1 if s != 10 else .8)
        for s in (4, 12):
            if s < corta:
                M.bate('caixa', c, s, 1.)
                M.bate('caixa', c, s, .55, canal='estouro', conta=False)  # cauda longa dos anos 80
        for s in range(0, corta, 2):
            M.bate('prato', c, s, .5, .2)

    c = 0
    M.secao(c, 'Abertura', .3)
    for i in range(4):
        cama(c, i, .8)
        arpejo(c, i, .7)
        if i >= 2:
            baixo(c, i, .7)
        for s, k in ((0, 0), (8, 2)):
            M.sino(AC[i][k] + 24, c, s, 6, .4, conta=.4)
        c += 1
    M.repique(c - 1, 12, 16, 1, T4, .6)
    M.secao(c, 'Estrofe', .55)
    for i in range(8):
        cantar(M, 'veludo', c, EST[i], .8, .5)
        baixo(c, i)
        cama(c, i, .4)
        arpejo(c, i, .45)
        bateria(c, False, 12 if i in (3, 7) else 16)
        if i in (3, 7):
            M.repique(c, 12, 16, 1, T4, .6)
        c += 1
    subida(M, c, 3, lambda k, i: (cama(k, [1, 5, 6][i], .7), arpejo(k, [1, 5, 6][i], .8)), 'tom2')
    c += 3

    def refrao(c, dobra):
        M.impacto(c)
        for h in range(8):
            cantar(M, 'veludo', c, REF[h], 1., .6)
            cantar(M, 'leadfino', c, REF[h], .35, 0, oitava=1 if dobra else 0)
            baixo(c, h)
            arpejo(c, h, .6)
            cama(c, h, .55)
            bateria(c, True, 12 if h in (3, 7) else 16)
            if h == 3:
                M.repique(c, 12, 16, 1, T4, .65)
            if h == 7:
                M.repique(c, 12, 16, 2, ['tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom3', 'tom4', 'tom4'], .55)
            if h == 4:
                M.bate('ataque', c, 0, .6)
            c += 1
        return c

    M.secao(c, 'Refrão', .9, True)
    c = refrao(c, False)
    M.secao(c, 'Subida', .45)
    for i, h in enumerate((5, 6)):
        cama(c, h, .9)
        cantar(M, 'veludo', c, REF[h], .6, .4)
        arpejo(c, h, .8)
        c += 1
    M.subida(c - 2, 2)
    M.repique(c - 1, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom3', 'tom4', 'tom4'], .5)
    M.inverso(c)
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, True)
    M.secao(c - 2, 'Chegada', .6)  # onde o salto final pousa
    final(M, c, acorde('F#2 C#3 F#3 A3 C#4 E4'), midi('F#1'), midi('F#5'))
    vol = dict(bateria=.92, estouro=.5, baixo=.78, veludo=.8, leadfino=.55, arpejo=.62, cama=.55, lead=.4, sino=.8, baixao=.4, efeitos=.32)
    return M, vol, dict(baixo=.55, cama=.65, arpejo=.4), dict(veludo=.28, leadfino=.3, arpejo=.28, sino=.35), dict(estouro=1.6, veludo=.26, leadfino=.25, cama=.35, sino=.4, arpejo=.15, bateria=.06), None, 60 / 100


# ------------------------------------------------------------------ 8. MOTOR ABERTO: rock pesado, com duas guitarras e solo
def motor_aberto():
    M = Mesa('Motor Aberto', 144, 4, True, 43)
    AC = [acorde(x) for x in ('G3 B3 E4', 'G3 C4 E4', 'G3 B3 D4', 'F#3 A3 D4', 'G3 B3 E4', 'G3 C4 E4', 'A3 C4 E4', 'G3 B3 E4')]
    B7 = acorde('F#3 B3 D#4')
    RZ = [midi(x) for x in ('E1', 'C2', 'G1', 'D2', 'E1', 'C2', 'A1', 'E1')]
    GT = [midi(x) for x in ('E2', 'C3', 'G2', 'D3', 'E2', 'C3', 'A2', 'E2')]
    REF = ['0B4:3 3E5:3 6G5:2 8F#5:3 11E5:3 14D5:2', '0E5:6 6D5:2 8C5:4 12E5:4', '0D5:3 3G5:3 6B5:2 8A5:3 11G5:3 14F#5:2', '0F#5:6 6E5:2 8D5:4 12A4:4',
           '0B4:3 3E5:3 6G5:2 8B5:3 11A5:3 14G5:2', '0G5:6 6E5:2 8C6:4 12B5:4', '0A5:3 3E5:3 6C5:2 8B5:3 11F#5:3 14D#5:2', '0E5:12']
    RIFE = [(0, 'E2', 2), (2, 'E2', 1), (3, 'G2', 3), (6, 'E2', 2), (8, 'A2', 3), (11, 'G2', 3), (14, 'D2', 2)]
    RIFE2 = [(0, 'E2', 2), (2, 'E2', 1), (3, 'G2', 3), (6, 'A2', 2), (8, 'A#2', 2), (10, 'A2', 2), (12, 'G2', 4)]
    cama = cama_de(M, AC, B7)

    def rife(c, i, v=1.):
        for s, n, d in (RIFE2 if i % 2 else RIFE):
            M.guitarra(midi(n), c, s, d * .9, v, abafada=d == 1)
            M.nota('baixo', midi(n) - 12, c, s, d * .9, v)
            M._golpe(c, s, .42, midi(n) + 24, d * M.passo)

    def bateria(c, cheia, corta=16):
        for s in ((0, 2, 7, 8, 10) if cheia else (0, 3, 8, 11)):
            if s < corta:
                M.bate('bumbo', c, s, 1 if s in (0, 8) else .85)
        for s in (4, 12):
            if s < corta:
                M.bate('caixa', c, s, 1.)
        for s in range(0, corta, 2):
            M.bate('aberto' if cheia else 'prato', c, s, .5 if s % 4 == 0 else .35, .25)

    c = 0
    M.secao(c, 'Abertura', .45)
    for i in range(4):
        rife(c, i, .95)
        for s in (0, 8) if i < 2 else (0, 4, 8, 12):
            M.bate('bumbo', c, s, .8)
        if i == 0:
            M.bate('ataque', c, 0, .8)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
    M.secao(c, 'Estrofe', .65)
    for i in range(8):
        rife(c, i, .85)
        cantar(M, 'leadfino', c, ['0E4:4 6G4:2 8A4:4 12B4:4', '0B4:6 6A4:2 8G4:4 12E4:4'][i % 2] if i < 6 else ['0E5:4 4D5:4 8B4:8', '0E4:8'][i - 6], .65, .35)
        bateria(c, False, 12 if i == 3 else 8 if i == 7 else 16)
        if i == 3:
            M.repique(c, 12, 16, 1, ['caixa', 'tom1', 'tom2', 'tom4'], .65)
        if i == 7:
            M.repique(c, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
        c += 1

    def palhetada(c, h):
        for s in range(16):
            M.guitarra(midi('B2') if h == 6 and s >= 8 else GT[h], c, s, .9, .9 if s % 4 == 0 else .65, abafada=True)

    PS = [5, 6, 5, 6]
    subida(M, c, 4, lambda k, i: (palhetada(k, PS[i]), cama(k, PS[i], .4)))
    c += 4

    def refrao(c, dobra):
        M.impacto(c)
        for h in range(8):
            cantar(M, 'solo', c, REF[h], 1., .6)
            if dobra:
                cantar(M, 'solo', c, REF[h], .5, 0, oitava=-1)
            M.guitarra(GT[h], c, 0, 5.6)
            M.guitarra(GT[h], c, 6, 1.7, .9)
            M.guitarra(midi('B2') if h == 6 else GT[h], c, 8, 7.6)
            for s in range(0, 16, 2):
                M.nota('baixo', midi('B1') if h == 6 and s >= 8 else RZ[h], c, s, 1.8, 1. if s % 4 == 0 else .85, conta=.08)
            cama(c, h, .3)
            bateria(c, True, 8 if h == 7 else 12 if h == 3 else 16)
            if h % 2 == 0:
                M.bate('ataque', c, 0, .55)
            if h == 3:
                M.repique(c, 12, 16, 2, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .55)
            if h == 7:
                M.repique(c, 8, 16, 1, ['caixa', 'tom1', 'caixa', 'tom2', 'caixa', 'tom3', 'tom4', 'tom4'], .65)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, False)
    M.secao(c, 'Solo', .7)  # guitarra sozinha sobre o rife
    for i, f in enumerate(['0E5:1 1G5:1 2B5:2 4A5:1 5G5:1 6E5:2 8D5:2 10E5:2 12G5:4', '0B5:2 2A5:1 3G5:1 4A5:4 8E5:1 9G5:1 10A5:2 12B5:4',
                           '0E5:1 1G5:1 2B5:2 4D6:2 6B5:2 8A5:2 10G5:2 12E5:4', '0G5:2 2A5:2 4A#5:2 6A5:2 8G5:2 10E5:2 12D5:2 14D#5:2']):
        rife(c, i, .7)
        cantar(M, 'solo', c, f, 1., .5)
        bateria(c, False, 12 if i == 3 else 16)
        c += 1
    M.repique(c - 1, 12, 16, 1, T4, .65)
    subida(M, c, 4, lambda k, i: (palhetada(k, PS[i]), cama(k, PS[i], .5)))
    c += 4
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, True)
    M.secao(c, 'Chegada', .6)
    for h in (0, 5):
        cantar(M, 'solo', c, REF[h], .9, .5)
        M.guitarra(GT[h], c, 0, 15)
        M.nota('baixo', RZ[h], c, 0, 15, .9)
        bateria(c, True, 16 if h == 0 else 8)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .65)
    final(M, c, acorde('E3 B3 E4 G4'), midi('E1'), midi('E5'))
    M.guitarra(midi('E2'), c, 0, 14)
    vol = dict(bateria=1., baixo=.7, guitarra=.36, solo=.62, leadfino=.5, cama=.28, lead=.3, sino=.5, baixao=.35, efeitos=.3)
    return M, vol, dict(baixo=.35, guitarra=.15, cama=.4), dict(solo=.2, leadfino=.22), dict(solo=.2, leadfino=.2, cama=.2, bateria=.1), dict(solo=2.6, baixo=1.5), 60 / 144


# ------------------------------------------------------------------ 9. VIDRO FUMÊ: trap, meio-tempo, grave que escorrega
def fume():
    M = Mesa('Vidro Fumê', 140, 0, True, 47)
    AC = [acorde(x) for x in ('C4 Eb4 G4', 'C4 Eb4 G4', 'C4 Eb4 Ab4', 'B3 D4 G4', 'C4 Eb4 G4', 'C4 Eb4 Ab4', 'C4 F4 Ab4', 'C4 Eb4 G4')]
    G7 = acorde('B3 D4 G4')
    RZ = [midi(x) for x in ('C2', 'C2', 'Ab1', 'G1', 'C2', 'Ab1', 'F1', 'C2')]
    REF = ['0G4:3 3C5:3 6Eb5:4 10D5:2 12C5:4', '0G4:3 3C5:3 6Eb5:4 10F5:2 12Eb5:4', '0C5:3 3Eb5:3 6Ab5:4 10G5:2 12Eb5:4', '0D5:6 6B4:2 8G4:4 12B4:4',
           '0G4:3 3C5:3 6Eb5:4 10D5:2 12G5:4', '0Ab5:6 6G5:2 8Eb5:4 12C5:4', '0F5:4 4Ab5:4 8G5:4 12D5:4', '0C5:12']
    cama = cama_de(M, AC, G7, 'camasuja')

    def grave(c, i, h, v=1.):
        r = midi('G1') if h == 6 else RZ[h]
        for s, d, x, dl in (((0, 5, RZ[h], 1.), (7, 2.6, RZ[h], 1.), (10, 5.5, r, 1.5)) if i % 2 == 0 else ((0, 3, RZ[h], 1.), (3, 4, RZ[h], 1.), (10, 2.6, r, 1.), (13, 2.8, r + 12, .5))):
            M.nota('baixao', x, c, s, d, v, conta=.16, desliza=dl, tdesl=.12 if dl != 1 else 0.)

    def bateria(c, i, cheia, corta=16):
        for s in ((0, 7, 10) if i % 2 == 0 else (0, 3, 10, 13)):
            if s < corta:
                M.bate('bumbao', c, s, 1 if s == 0 else .85)
        if corta > 8:
            M.bate('caixa', c, 8, 1.)
            M.bate('palma', c, 8, .8)
        for s in range(0, corta, 2):
            M.bate('prato', c, s, .7 if s % 4 == 0 else .5, .2)
        if cheia and corta == 16:  # chimbau que gagueja
            de, n, seg = [(12, 6, 2 / 3), (4, 8, .5), (14, 6, 1 / 3), (6, 6, 1 / 3)][i % 4]
            for k in range(n):
                M.bate('prato', c, de + k * seg, .35 + .07 * k, -.3, conta=False)
            if i % 2 == 1:
                M.bate('aberto', c, 6, .6, .3)

    def sinos(c, h, v=1., oitava=1, conta=.5):
        for p, m, d in notas(REF[h]):
            M.sino(m + 12 * oitava, c, p, d, v, conta=conta)

    c = 0
    M.secao(c, 'Abertura', .3)
    for i in range(4):
        sinos(c, i, .8)
        cama(c, i, .7)
        c += 1
    M.repique(c - 1, 12, 16, 1, ['palma'], .5)
    M.secao(c, 'Estrofe', .6)
    for i in range(8):
        sinos(c, i, .55, 1, .4)
        grave(c, i, i, .9)
        cama(c, i, .35)
        bateria(c, i, i >= 4, 12 if i in (3, 7) else 16)
        if i in (3, 7):
            M.repique(c, 12, 16, 1 if i == 3 else 2, ['caixa', 'caixinha'], .55)
        c += 1
    PS = [1, 2, 5, 6]
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .9), sinos(k, PS[i], .7)), 'palma')
    M.bate('grito', c + 3, 14, .8)
    c += 4

    def refrao(c, dobra):
        M.impacto(c)
        for h in range(8):
            sinos(c, h, .8, 1, .55)
            cantar(M, 'gota', c, REF[h], .9, 0)
            if dobra:
                cantar(M, 'leadfino', c, REF[h], .5, 0, oitava=1)
            grave(c, h, h)
            cama(c, h, .55)
            bateria(c, h, True, 12 if h in (3, 7) else 16)
            if h in (1, 5):
                M.bate('grito2', c, 12, .5)
            if h == 3:
                M.repique(c, 12, 16, 2, ['caixinha', 'caixa'], .5)
            if h == 7:
                M.repique(c, 12, 16, 1, ['caixa', 'palma', 'tom3', 'tom4'], .6)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, False)
    M.secao(c, 'Ponte', .4)
    for i, h in enumerate((0, 2, 5, 7)):
        cama(c, h, .9)
        cantar(M, 'veludo', c, REF[h], .6, .45)
        if i >= 2:
            M.bate('bumbao', c, 0, .8)
            M.bate('palma', c, 8, .7)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['caixinha', 'caixa'], .5)
    subida(M, c, 2, lambda k, i: (cama(k, [5, 6][i], .9), sinos(k, [5, 6][i], .8)), 'palma')
    M.bate('grito', c + 1, 14, .8)
    c += 2
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, True)
    c = refrao(c, True)
    M.secao(c - 2, 'Chegada', .6)  # onde o salto final pousa
    final(M, c, acorde('C3 G3 C4 Eb4 G4'), midi('C2'), midi('C5'))
    vol = dict(bateria=.95, baixao=.44, sino=.72, gota=.7, camasuja=.42, cama=.25, leadfino=.5, veludo=.75, lead=.35, efeitos=.32)
    return M, vol, dict(baixao=.45, camasuja=.6), dict(sino=.3, gota=.25, leadfino=.28, veludo=.28), dict(sino=.32, gota=.2, camasuja=.35, veludo=.3, bateria=.07), dict(baixao=2.6, bateria=1.2), 60 / 140


# ------------------------------------------------------------------ 10. LUZ DE FREIO: eletrônica de pista, bumbo em todos os tempos
def freio():
    M = Mesa('Luz de Freio', 128, 7, True, 45)
    AC = [acorde(x) for x in ('G3 Bb3 D4', 'G3 Bb3 Eb4', 'F3 Bb3 D4', 'F3 A3 C4', 'G3 Bb3 D4', 'G3 Bb3 Eb4', 'G3 C4 Eb4', 'G3 Bb3 D4')]
    D7 = acorde('F#3 A3 D4')
    RZ = [midi(x) for x in ('G1', 'Eb2', 'Bb1', 'F1', 'G1', 'Eb2', 'C2', 'G1')]
    REF = ['0D5:2 3D5:2 6F5:2 8G5:3 11F5:3 14D5:2', '0Eb5:2 3Eb5:2 6G5:2 8Bb5:3 11A5:3 14G5:2', '0F5:2 3F5:2 6D5:2 8F5:3 11G5:3 14F5:2', '0C5:2 3C5:2 6F5:2 8A5:3 11G5:3 14F5:2',
           '0D5:2 3D5:2 6F5:2 8G5:3 11A5:3 14Bb5:2', '0C6:3 3Bb5:3 6G5:2 8Eb5:4 12G5:4', '0G5:3 3Eb5:3 6C5:2 8F#5:3 11A5:3 14D5:2', '0G5:12']
    cama = cama_de(M, AC, D7, oitava=1)

    def baixo(c, h, v=1.):
        for s in (2, 3, 6, 7, 10, 11, 14, 15):
            r = midi('D2') if h == 6 and s >= 8 else RZ[h]
            M.nota('baixo', r + (12 if s % 4 == 3 else 0), c, s, .9, v * (1 if s % 4 == 2 else .7), conta=.06)

    def facada(c, h, v=1.):
        for s in (0, 3, 6, 10, 13):
            for m in (D7 if h == 6 and s >= 8 else AC[h]):
                M.nota('esfaqueia', m + 12, c, s, 1.6, v, conta=.06)

    def dedilha(c, h, v=1.):
        for s, k in ((0, 0), (2, 1), (3, 2), (5, 1), (6, 2), (8, 0), (10, 1), (11, 2), (13, 1), (14, 2)):
            M.nota('gota', (D7 if h == 6 and s >= 8 else AC[h])[k] + 12, c, s, 1.2, v, conta=.12)

    def bateria(c, cheia, corta=16):
        for s in range(0, corta, 4):
            M.bate('bumbo', c, s)
            M.bate('aberto', c, s + 2, .8, .15)
        for s in (4, 12):
            if s < corta:
                M.bate('palma', c, s, .95)
                if cheia:
                    M.bate('caixa', c, s, .55)
        for s in range(corta):
            M.bate('ganza', c, s, .5 if s % 2 else .25, -.3)

    c = 0
    M.secao(c, 'Abertura', .4)
    for i in range(4):
        dedilha(c, i, .8)
        for s in range(0, 16, 4):
            M.bate('bumbo', c, s, .85)
        if i >= 2:
            for s in range(2, 16, 4):
                M.bate('aberto', c, s, .7, .15)
        c += 1
    M.repique(c - 1, 12, 16, 1, ['palma'], .5)
    M.secao(c, 'Estrofe', .65)
    for i in range(8):
        dedilha(c, i, 1.)
        baixo(c, i)
        cama(c, i, .3)
        bateria(c, False, 12 if i in (3, 7) else 16)
        if i >= 4:
            cantar(M, 'leadfino', c, REF[i], .45, .3, oitava=-1)
        if i in (3, 7):
            M.repique(c, 12, 16, 1 if i == 3 else 2, ['caixa', 'palma'], .55)
        c += 1
    PS = [1, 2, 5, 6]
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .8), dedilha(k, PS[i], .9)), 'palma')
    c += 4

    def refrao(c, dobra):
        M.impacto(c)
        for h in range(8):
            cantar(M, 'lead', c, REF[h], 1., .6)
            if dobra:
                cantar(M, 'leadfino', c, REF[h], .45, 0, oitava=1)
            facada(c, h, .85)
            baixo(c, h)
            bateria(c, True, 8 if h == 7 else 12 if h == 3 else 16)
            if h == 3:
                M.repique(c, 12, 16, 2, ['caixa'], .5)
            if h == 7:
                M.repique(c, 8, 16, 1, ['palma', 'palma', 'caixa', 'caixa', 'tom1', 'tom2', 'tom3', 'tom4'], .6)
            if h == 4:
                M.bate('ataque', c, 0, .6)
            c += 1
        return c

    M.secao(c, 'Refrão', .95, True)
    c = refrao(c, False)
    M.secao(c, 'Ponte', .35)
    for i, h in enumerate((0, 1, 5, 7)):
        cama(c, h, 1.)
        cantar(M, 'veludo', c, REF[h], .7, .45)
        if i >= 2:
            for s in range(0, 16, 4):
                M.bate('bumbo', c, s, .7)
        c += 1
    subida(M, c, 4, lambda k, i: (cama(k, PS[i], .9), dedilha(k, PS[i], .9)), 'palma')
    c += 4
    M.secao(c, 'Refrão final', 1., True)
    c = refrao(c, True)
    M.secao(c, 'Saída', .8)
    for h in (0, 1, 5, 6):
        cantar(M, 'lead', c, REF[h], .9, .5)
        facada(c, h, .8)
        baixo(c, h)
        bateria(c, True, 8 if h == 6 else 16)
        c += 1
    M.repique(c - 1, 8, 16, 1, ['caixa', 'caixa', 'tom1', 'tom1', 'tom2', 'tom2', 'tom3', 'tom4'], .6)
    M.secao(c - 2, 'Chegada', .6)  # onde o salto final pousa
    final(M, c, acorde('G2 D3 G3 Bb3 D4'), midi('G1'), midi('G5'))
    vol = dict(bateria=.95, baixo=.78, lead=.56, leadfino=.55, esfaqueia=.55, gota=.85, cama=.42, veludo=.75, sino=.6, baixao=.4, efeitos=.33)
    return M, vol, dict(baixo=.45, cama=.8, esfaqueia=.55, gota=.35, lead=.2), dict(lead=.2, leadfino=.28, gota=.28, veludo=.28, esfaqueia=.12), dict(lead=.18, leadfino=.22, gota=.18, veludo=.3, cama=.3, esfaqueia=.15, bateria=.05), None, 60 / 128


LADO_B = dict(poeira=poeira, farol=farol, motor_aberto=motor_aberto, fume=fume, freio=freio)
