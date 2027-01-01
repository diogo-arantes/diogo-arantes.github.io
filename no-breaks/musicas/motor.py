"""
MOTOR — sintetizador e mesa de som usados para produzir as músicas prontas do jogo.
Garante: tudo é sintetizado aqui (nenhuma amostra de terceiros); mesmo arranjo => mesmo áudio; todo ataque fica registrado em `golpes` e `repiques` com o tempo exato.
Nunca: decide melodia, harmonia ou estrutura (isso é de faixas.py).
"""
import json
import numpy as np
from numba import njit
from scipy import signal

SR = 44100
NOTAS = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(nome):
    """'G#4' -> 68"""
    base = NOTAS[nome[0]] + (1 if '#' in nome else -1 if 'b' in nome else 0)
    return 12 * (int(nome[-1]) + 1) + base


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


# ---------------------------------------------------------------- osciladores

@njit(cache=True, fastmath=True)
def _blep(t, dt):
    if t < dt:
        t /= dt
        return t + t - t * t - 1.0
    if t > 1.0 - dt:
        t = (t - 1.0) / dt
        return t * t + t + t + 1.0
    return 0.0


@njit(cache=True, fastmath=True)
def _voz(f, n, solta, vozes, cents, semente, c0, c1, tc, cs, q, a, d, s, r, desliza, tdesl, vib, pulso, sub, largura):
    """Onda serra (ou pulso) em uníssono, com filtro passa-baixas ressonante e envelope próprio. Saída estéreo."""
    out = np.zeros((2, n), dtype=np.float32)
    np.random.seed(semente)
    fase = np.random.random(vozes)
    fsub = 0.0
    det = np.zeros(vozes)
    panL = np.zeros(vozes)
    panR = np.zeros(vozes)
    for v in range(vozes):
        x = 0.0 if vozes == 1 else 2.0 * v / (vozes - 1) - 1.0
        det[v] = 2.0 ** (x * abs(x) ** 0.4 * cents / 1200.0)
        p = 0.5 + 0.5 * largura * x * (1 if v % 2 else -1)
        panL[v] = np.sqrt(1 - p)
        panR[v] = np.sqrt(p)
    l1 = l2 = r1 = r2 = 0.0
    g = k = a1 = a2 = a3 = 0.0
    norma = 1.0 / np.sqrt(vozes) * 0.9
    for i in range(n):
        t = i / SR
        if t < a:
            e = t / a
        elif t < a + d:
            e = 1 - (1 - s) * (1 - (1 - (t - a) / d) ** 2)
        else:
            e = s
        if i >= solta:
            e *= np.exp(-(i - solta) / SR / r * 4.0)
        fi = f * (1 + (desliza - 1) * max(0.0, 1 - t / tdesl) ** 2 if tdesl > 0 else 1.0)
        if vib > 0 and t > 0.16:
            fi *= 1 + vib * min(1.0, (t - 0.16) * 5) * np.sin(2 * np.pi * 5.8 * t)
        L = R = 0.0
        for v in range(vozes):
            dt = fi * det[v] / SR
            x = fase[v]
            y = 2 * x - 1 - _blep(x, dt)
            if pulso > 0:
                x2 = x + pulso
                if x2 >= 1:
                    x2 -= 1
                y = (y - (2 * x2 - 1 - _blep(x2, dt))) * 0.8
            fase[v] = x + dt if x + dt < 1 else x + dt - 1
            L += y * panL[v]
            R += y * panR[v]
        L *= norma
        R *= norma
        if sub > 0:
            fsub += fi / SR
            z = sub * np.sin(2 * np.pi * fsub)
            L += z
            R += z
        if i % 16 == 0:
            corte = cs + (c0 + (c1 - c0) * (1 - np.exp(-t / tc)) - cs)
            corte = min(corte, 18000.0)
            g = np.tan(np.pi * corte / SR)
            k = 1.0 / q
            a1 = 1.0 / (1.0 + g * (g + k))
            a2 = g * a1
            a3 = g * a2
        v3 = L - l2
        v1 = a1 * l1 + a2 * v3
        v2 = l2 + a2 * l1 + a3 * v3
        l1 = 2 * v1 - l1
        l2 = 2 * v2 - l2
        out[0, i] = v2 * e
        v3 = R - r2
        v1 = a1 * r1 + a2 * v3
        v2 = r2 + a2 * r1 + a3 * v3
        r1 = 2 * v1 - r1
        r2 = 2 * v2 - r2
        out[1, i] = v2 * e
    return out


@njit(cache=True, fastmath=True)
def _corda(f, n, solta, brilho, dura, semente):
    """Corda pulsada (Karplus-Strong) com afinação fracionária: matéria-prima da guitarra."""
    np.random.seed(semente)
    atraso = SR / f - 0.5
    N = int(atraso)
    fr = atraso - N
    buf = np.zeros(N + 2)
    y = 0.0
    for i in range(N + 2):
        y += brilho * ((np.random.random() * 2 - 1) - y)
        buf[i] = y
    m = np.mean(buf)
    buf -= m
    out = np.zeros(n, dtype=np.float32)
    p = 0
    ant = 0.0
    M = N + 2
    for i in range(n):
        a = buf[p]
        b = buf[(p + 1) % M]
        x = a * (1 - fr) + b * fr if fr > 0 else a
        out[i] = a
        perda = dura if i < solta else dura * 0.93
        buf[p] = perda * (0.5 * x + 0.5 * ant)
        ant = x
        p = (p + 1) % M
    return out


@njit(cache=True, fastmath=True)
def _fm(f, n, razao, indice, dec_i, dec_a, r2):
    out = np.zeros(n, dtype=np.float32)
    for i in range(n):
        t = i / SR
        m = indice * np.exp(-t / dec_i) * np.sin(2 * np.pi * f * razao * t)
        out[i] = np.exp(-t / dec_a) * min(1.0, t / 0.002) * (np.sin(2 * np.pi * f * t + m) + 0.35 * np.exp(-t / dec_a * 2) * np.sin(2 * np.pi * f * r2 * t))
    return out


# ---------------------------------------------------------------- percussão

RNG = np.random.default_rng(7)


def _t(s):
    return np.arange(int(s * SR)) / SR


def _ruido(n):
    return RNG.standard_normal(n)


def _filtro(x, tipo, f, ordem=2):
    return signal.sosfilt(signal.butter(ordem, f, tipo, fs=SR, output='sos'), x)


def _varre(f0, f1, tau, t):
    """Seno que cai de f0 a f1."""
    return np.sin(2 * np.pi * (f1 * t + (f0 - f1) * tau * (1 - np.exp(-t / tau))))


def _metal(t, base=1.0):
    fs = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0]
    return sum(signal.square(2 * np.pi * f * 5.1 * base * t + i) for i, f in enumerate(fs)) / 6


def _fecha(x, s=.004):
    """Fim sem estalo."""
    n = int(s * SR)
    x = np.array(x, dtype=np.float64)
    x[-n:] *= np.linspace(1, 0, n)
    return x


def kit():
    """Todas as peças de percussão, normalizadas em 1."""
    K = {}
    t = _t(.42)
    b = _varre(270, 56, .022, t) * np.exp(-t / .15) + .5 * _varre(1900, 160, .004, t) * np.exp(-t / .012)
    K['bumbo'] = np.tanh(b * 2.1) + .16 * _filtro(_ruido(len(t)), 'highpass', 3000) * np.exp(-t / .004)
    b = _varre(300, 53, .028, t) * np.exp(-t / .19)
    K['bumbao'] = np.tanh(b * 5) * np.exp(-t / .3) + .2 * _filtro(_ruido(len(t)), 'highpass', 2500) * np.exp(-t / .005)
    t = _t(.36)
    corpo = _varre(330, 196, .012, t) * np.exp(-t / .07) + .5 * _varre(520, 330, .01, t) * np.exp(-t / .045)
    chiado = _filtro(_ruido(len(t)), 'bandpass', [900, 11000])
    K['caixa'] = np.tanh(1.5 * (corpo * .9 + chiado * .42 * np.exp(-t / .085) + .5 * _filtro(_ruido(len(t)), 'highpass', 4000) * np.exp(-t / .006)))
    K['caixinha'] = _varre(420, 262, .008, t) * np.exp(-t / .035) * .7 + _filtro(_ruido(len(t)), 'bandpass', [1800, 9000]) * .34 * np.exp(-t / .035)
    t = _t(.4)
    r = _filtro(_ruido(len(t)), 'bandpass', [850, 6500])
    env = sum(np.where(t >= d, np.exp(-(t - d) / .006), 0) for d in (0, .011, .021)) * .7 + np.where(t >= .03, np.exp(-(t - .03) / .075), 0)
    K['palma'] = r * env
    t = _t(.09)
    K['prato'] = (_filtro(_metal(t), 'highpass', 7500, 4) * .8 + _filtro(_ruido(len(t)), 'highpass', 9000) * .5) * np.exp(-t / .018)
    t = _t(.34)
    K['aberto'] = (_filtro(_metal(t), 'highpass', 7000, 4) * .7 + _filtro(_ruido(len(t)), 'highpass', 8000) * .5) * np.exp(-t / .11)
    t = _t(.7)
    K['conducao'] = (_filtro(_metal(t, .83), 'highpass', 5200, 4) * .6 + _filtro(_ruido(len(t)), 'highpass', 9000) * .2) * np.exp(-t / .2) + .2 * np.sin(2 * np.pi * 3150 * t) * np.exp(-t / .12)
    t = _t(2.2)
    c = _filtro(_ruido(len(t)), 'highpass', 3600) * .6 + _filtro(_metal(t, .71), 'highpass', 4200, 4) * .6
    K['ataque'] = c * (np.exp(-t / .55) * .75 + np.exp(-t / .06) * .5)
    t = _t(.09)
    K['ganza'] = _filtro(_ruido(len(t)), 'bandpass', [5200, 13000]) * np.minimum(1, t / .012) * np.exp(-t / .024)
    for nome, f in (('tom1', 236), ('tom2', 188), ('tom3', 146), ('tom4', 108), ('surdo', 74)):
        t = _t(.5)
        K[nome] = np.tanh(1.7 * (_varre(f * 1.9, f, .028, t) * np.exp(-t / (.16 if f > 100 else .24)))) + .25 * _filtro(_ruido(len(t)), 'bandpass', [900, 5000]) * np.exp(-t / .012)
    for nome, f in (('repi1', 395), ('repi2', 520)):  # repinique: pele aguda e estalada
        t = _t(.2)
        K[nome] = _varre(f * 1.6, f, .008, t) * np.exp(-t / .05) + .5 * _filtro(_ruido(len(t)), 'bandpass', [1500, 9000]) * np.exp(-t / .016)
    t = _t(.1)
    K['tamborim'] = _varre(1500, 960, .005, t) * np.exp(-t / .02) + .5 * _filtro(_ruido(len(t)), 'bandpass', [2500, 11000]) * np.exp(-t / .01)
    for nome, f in (('atabaque1', 310), ('atabaque2', 216)):
        t = _t(.3)
        K[nome] = np.tanh(1.4 * (_varre(f * 1.45, f, .014, t) * np.exp(-t / .085))) + .3 * _filtro(_ruido(len(t)), 'bandpass', [1200, 6000]) * np.exp(-t / .01)
    for nome, f in (('agogo1', 905), ('agogo2', 1270)):
        t = _t(.35)
        K[nome] = (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.71 * t) + .3 * np.sin(2 * np.pi * f * 4.1 * t)) * np.exp(-t / .09)
    for nome in ('grito', 'grito2'):  # "hey!" de coro: serras desafinadas por formantes
        t = _t(.34)
        f0 = 262 if nome == 'grito' else 330
        f = f0 * (1 + .12 * np.exp(-t / .03)) * (1 - .18 * (t / .34) ** 2)
        x = sum(signal.sawtooth(2 * np.pi * np.cumsum(f * d) / SR + i) for i, d in enumerate((.985, 1, 1.012, 1.5, .75))) + _ruido(len(t)) * .5
        y = sum(g * signal.lfilter(*signal.iirpeak(c, q, fs=SR), x) for c, q, g in ((560, 5, 1), (1750, 7, .8), (2550, 9, .5), (3600, 9, .25)))
        K[nome] = y * np.minimum(1, t / .015) * np.exp(-np.maximum(0, t - .1) / .06)
    for nome, seg, tau in (('triangulo', .12, .022), ('triabre', .5, .16)):  # triângulo de forró, preso e solto
        t = _t(seg)
        K[nome] = sum(g * np.sin(2 * np.pi * f * t + f) for f, g in ((4180, 1), (6930, .8), (9740, .55), (12650, .3))) * np.minimum(1, t / .0008) * np.exp(-t / tau)
    return {k: _fecha(v / np.max(np.abs(v))).astype(np.float32) for k, v in K.items()}


KIT = kit()

# ---------------------------------------------------------------- timbres: (função, volume)

TIMBRES = {
    # nome: vozes, cents, corte inicial, corte final, tempo do corte, ressonância, A, D, S, R, vibrato, pulso, sub, largura
    'lead':     dict(vozes=7, cents=19, c0=9500, c1=5600, tc=.25, q=.8, a=.004, d=.22, s=.78, r=.16, vib=.004, largura=.75),
    'leadfino': dict(vozes=3, cents=9, c0=8000, c1=4200, tc=.2, q=1.1, a=.004, d=.2, s=.7, r=.14, vib=.006, pulso=.32, largura=.4),
    'metal':    dict(vozes=5, cents=13, c0=1200, c1=5200, tc=.03, q=1.2, a=.008, d=.14, s=.6, r=.08, largura=.5),
    'cama':     dict(vozes=7, cents=24, c0=900, c1=3400, tc=.8, q=.7, a=.06, d=.4, s=.85, r=.5, largura=1.),
    'camasuja': dict(vozes=5, cents=30, c0=500, c1=1500, tc=.8, q=.8, a=.09, d=.4, s=.85, r=.6, largura=1.),
    'esfaqueia': dict(vozes=7, cents=22, c0=9000, c1=1600, tc=.09, q=.9, a=.002, d=.16, s=.25, r=.12, largura=.9),
    'arpejo':   dict(vozes=2, cents=8, c0=6500, c1=900, tc=.05, q=1.8, a=.002, d=.13, s=.12, r=.1, pulso=.5, largura=.6),
    'gota':     dict(vozes=2, cents=6, c0=5200, c1=700, tc=.06, q=2.6, a=.002, d=.16, s=.05, r=.12, largura=.5),
    'baixo':    dict(vozes=2, cents=5, c0=2600, c1=420, tc=.07, q=1.5, a=.003, d=.18, s=.62, r=.05, sub=.75, largura=0.),
    'baixao':   dict(vozes=3, cents=11, c0=900, c1=520, tc=.3, q=1.1, a=.004, d=.2, s=.9, r=.07, sub=.95, largura=.25),
    'sanfona':  dict(vozes=3, cents=15, c0=4200, c1=5200, tc=.12, q=.9, a=.018, d=.12, s=.9, r=.07, vib=.005, pulso=.42, largura=.5),
    'solo':     dict(vozes=2, cents=7, c0=7000, c1=5200, tc=.3, q=1., a=.006, d=.25, s=.85, r=.12, vib=.011, largura=.2),
    'veludo':   dict(vozes=5, cents=16, c0=3600, c1=5200, tc=.5, q=.8, a=.03, d=.3, s=.85, r=.35, vib=.005, largura=.7),
    'reese':    dict(vozes=4, cents=34, c0=700, c1=1500, tc=.25, q=1.2, a=.006, d=.2, s=.95, r=.07, sub=.85, largura=.45),
}
PADRAO = dict(vozes=1, cents=0, c0=4000, c1=2000, tc=.2, q=.8, a=.004, d=.2, s=.8, r=.1, vib=0., pulso=0., sub=0., largura=0.)

PESO = {  # quanto cada peça chama a atenção do ouvido: base da escolha das curvas do jogo
    'bumbo': .3, 'bumbao': .34, 'caixa': .5, 'caixinha': .12, 'palma': .42, 'ataque': .45, 'tom1': .5, 'tom2': .5, 'tom3': .5, 'tom4': .52, 'surdo': .4,
    'repi1': .42, 'repi2': .42, 'tamborim': .16, 'atabaque1': .3, 'atabaque2': .3, 'agogo1': .2, 'agogo2': .2, 'grito': .5, 'grito2': .4, 'aberto': .06, 'prato': .02, 'conducao': .03, 'ganza': .02, 'triangulo': .03, 'triabre': .08,
}


class Mesa:
    """Uma música em produção: canais estéreo, grade de tempo e registro dos ataques."""

    def __init__(self, titulo, bpm, tom, menor, compassos, rabo=2.4):
        self.titulo, self.bpm, self.tom, self.menor = titulo, bpm, tom, menor
        self.passo = 60 / bpm / 4
        self.ini = .06  # folga antes do primeiro ataque: referência para achar o começo depois da compressão
        self.n_comp = compassos
        self.n = int((self.ini + compassos * 16 * self.passo + rabo) * SR)
        self.canais, self.bumbos, self.golpes, self.repiques, self.secoes, self.quedas, self.viradas = {}, [], {}, [], [], [], {}
        self._cache = {}
        self.niveis = {}  # canal -> sinal já com volume, para conferir a mixagem (conferir.py)

    def t(self, comp, passo=0.):
        return self.ini + (comp * 16 + passo) * self.passo

    def canal(self, nome):
        if nome not in self.canais:
            self.canais[nome] = np.zeros((2, self.n), dtype=np.float32)
        return self.canais[nome]

    def _soma(self, canal, x, t, v, pan=0.):
        i = int(round(t * SR))
        if i >= self.n:
            return
        c = self.canal(canal)
        x = x[..., :self.n - i]
        if x.ndim == 1:
            c[0, i:i + x.shape[-1]] += x * v * np.sqrt((1 - pan) / 2) * 1.414
            c[1, i:i + x.shape[-1]] += x * v * np.sqrt((1 + pan) / 2) * 1.414
        else:
            c[:, i:i + x.shape[-1]] += x * v

    def _golpe(self, comp, passo, forca, altura=None, dur=0.):
        """Registra um ataque audível na semicolcheia mais próxima; o que cai entre passos fica só no repique."""
        if abs(passo - round(passo)) > .01:
            return
        k = (comp + int(round(passo)) // 16, int(round(passo)) % 16)
        g = self.golpes.setdefault(k, [0., None, 0.])
        g[0] += forca
        if altura is not None and (g[1] is None or altura > g[1]):
            g[1], g[2] = altura, dur

    # ---- percussão
    def bate(self, peca, comp, passo, v=1., pan=0., canal='bateria', conta=True):
        self._soma(canal, KIT[peca], self.t(comp, passo), v, pan)
        if peca in ('bumbo', 'bumbao'):
            self.bumbos.append((self.t(comp, passo), v))
        if conta:
            self._golpe(comp, passo, PESO[peca] * min(1., v))

    def ritmo(self, peca, comp, desenho, v=1., pan=0., canal='bateria'):
        """desenho: 16 caracteres; x forte, o médio, - fantasma, . silêncio"""
        for s, ch in enumerate(desenho):
            if ch != '.':
                self.bate(peca, comp, s, v * {'x': 1, 'o': .66, '-': .32}[ch], pan)

    def repique(self, comp, de, ate, div, pecas, v0=.5, v1=1.):
        """Repique: toques iguais de `de` a `ate` (passos), `div` por passo, em crescendo; anotado para o jogo pôr a sequência em cima."""
        n = int(round((ate - de) * div))
        tq = []
        for i in range(n):
            s, v = de + i / div, v0 + (v1 - v0) * (i / max(1, n - 1)) ** 1.2
            p = pecas[min(len(pecas) - 1, i * len(pecas) // n)]
            self.bate(p, comp, s, v * (1 if i % div == 0 or div == 1 else .82), (i / max(1, n - 1) - .5) * .7 if p.startswith('tom') else 0., conta=False)
            self._golpe(comp, s, .5 * v)
            tq.append(round(self.t(comp, s), 4))
        self.repiques.append(dict(toques=tq, fim=round(self.t(comp, ate), 4)))
        self.viradas[comp] = min(self.viradas.get(comp, 16), int(de))

    # ---- notas
    def nota(self, timbre, m, comp, passo, dur, v=1., canal=None, desliza=1., tdesl=0., conta=0., **muda):
        """m em MIDI; dur em passos; desliza = razão da frequência de onde a nota parte."""
        ch = (timbre, m, round(dur, 3), round(desliza, 4), round(tdesl, 4), tuple(sorted(muda.items())))
        if ch not in self._cache:
            p = {**PADRAO, **TIMBRES[timbre], **muda}
            solta = int(dur * self.passo * SR)
            n = solta + int(p['r'] * 1.6 * SR) + 200
            x = _voz(hz(m), n, solta, p['vozes'], float(p['cents']), 11 + m, float(p['c0']), float(p['c1']), float(p['tc']), 0., float(p['q']), p['a'], p['d'], p['s'], p['r'], float(desliza), float(tdesl), float(p['vib']), float(p['pulso']), float(p['sub']), float(p['largura']))
            x[:, -200:] *= np.linspace(1, 0, 200, dtype=np.float32)
            self._cache[ch] = x
        self._soma(canal or timbre, self._cache[ch], self.t(comp, passo), v)
        if conta:
            self._golpe(comp, passo, conta, m, dur * self.passo)

    def sino(self, m, comp, passo, dur, v=1., canal='sino', razao=3.5, conta=0.):
        n = int((dur * self.passo + .7) * SR)
        x = _fm(hz(m), n, razao, 2.2, .12, .1 + dur * self.passo * .5, 2.) * np.linspace(1, 0, n, dtype=np.float32)
        self._soma(canal, x, self.t(comp, passo), v)
        if conta:
            self._golpe(comp, passo, conta, m, dur * self.passo)

    def campana(self, m, comp, passo, v=1., canal='campana', conta=0.):
        """Cowbell afinado do phonk: dois quadrados, filtro estreito e saturação."""
        ch = ('campana', m)
        if ch not in self._cache:
            t = _t(.5)
            f = hz(m)
            x = signal.square(2 * np.pi * f * t) * .6 + signal.square(2 * np.pi * f * 1.482 * t) * .45
            x = _filtro(x, 'bandpass', [f * .9, min(16000, f * 6.5)])
            x *= np.exp(-t / .03) * .55 + np.exp(-t / .16) * .6
            self._cache[ch] = _fecha(np.tanh(x * 2.4) * .7, .05).astype(np.float32)
        self._soma(canal, self._cache[ch], self.t(comp, passo), v)
        if conta:
            self._golpe(comp, passo, conta, m, .2)

    def guitarra(self, m, comp, passo, dur, v=1., abafada=False, canal='guitarra'):
        """Power chord (tônica, quinta, oitava) dobrado nos dois lados; a distorção entra na mixagem do canal."""
        ch = ('gtr', m, round(dur, 3), abafada)
        if ch not in self._cache:
            solta = int(dur * self.passo * SR)
            n = solta + int(.06 * SR)
            lados = []
            for lado in range(2):
                x = sum(_corda(hz(m + i) * (1.0015 if lado else .9988), n, solta, .5 if abafada else .85, .985 if abafada else .9985, 100 * lado + i + m) * g for i, g in ((0, 1), (7, .8), (12, .5)))
                if abafada:
                    x = x * np.exp(-_t(n / SR + .01)[:n] / .07)
                x[-int(.02 * SR):] *= np.linspace(1, 0, int(.02 * SR))
                lados.append(x)
            self._cache[ch] = np.array(lados, dtype=np.float32)
        self._soma(canal, self._cache[ch], self.t(comp, passo), v)

    def subida(self, comp, n_comp, v=1.):
        """Ruído e tom que sobem até o compasso seguinte."""
        dur = n_comp * 16 * self.passo
        t = _t(dur)
        x = _ruido(len(t))
        saida = np.zeros((2, len(t)))
        bl = 2048
        z = [np.zeros((1, 2)), np.zeros((1, 2))]
        for i in range(0, len(t), bl):
            p = i / len(t)
            sos = signal.butter(1, [300 * 18 ** p, min(17000, 900 * 18 ** p)], 'bandpass', fs=SR, output='sos')
            for c in range(2):
                saida[c, i:i + bl], z[c] = signal.sosfilt(sos, np.roll(x, c * 977)[i:i + bl], zi=z[c])
        f = 220 * 2 ** (t / dur * 2)
        tom = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * .12
        env = (t / dur) ** 2.2
        self._soma('efeitos', (saida + tom) * env, self.t(comp), v * .5)

    def impacto(self, comp, v=1.):
        t = _t(1.8)
        x = np.tanh(3 * _varre(150, 34, .12, t) * np.exp(-t / .5)) + .3 * _filtro(_ruido(len(t)), 'lowpass', 2500) * np.exp(-t / .25)
        self._soma('efeitos', _fecha(x, .1), self.t(comp), v * .8)
        self.bate('ataque', comp, 0, v)

    def inverso(self, comp, v=1.):
        """Prato ao contrário que suga até o começo do compasso."""
        x = KIT['ataque'][:int(1.1 * SR)][::-1]
        self._soma('efeitos', x, self.t(comp) - 1.1, v * .5)

    # ---- estrutura
    def secao(self, comp, nome, energia, queda=False):
        self.secoes.append(dict(t=0. if comp == 0 else round(self.t(comp), 4), nome=nome, energia=energia))
        if queda:
            self.quedas.append(round(self.t(comp), 4))

    # ---- mixagem
    def mixar(self, volumes, bombeia, eco, sala, distorce=None, alvo_lufs=-10.5):
        """volumes: canal -> ganho; bombeia: canal -> quanto cede ao bumbo; eco e sala: canal -> envio."""
        n = self.n
        abre = np.ones(n, dtype=np.float32)
        tc = _t(.26)
        forma = 1 - np.exp(-((tc / .26) * 2.1) ** 2)
        for tb, v in self.bumbos:
            i = int(tb * SR)
            m = min(len(forma), n - i)
            abre[i:i + m] = np.minimum(abre[i:i + m], 1 - (1 - forma[:m]) * min(1, v))
        distorce = distorce or {}
        total, env_eco, env_sala = np.zeros((2, n)), np.zeros((2, n)), np.zeros((2, n))
        for nome, c in self.canais.items():
            x = c.astype(np.float64)
            if nome == 'guitarra':
                x = _filtro(x, 'highpass', 120)
                x = np.tanh(x * 14) * .5 + np.tanh(x * 4) * .3
                x = _filtro(_filtro(x, 'highpass', 95), 'lowpass', 5200, 4)
                x = x + .7 * signal.lfilter(*signal.iirpeak(2300, 1.2, fs=SR), x)
            if nome in distorce:
                g = distorce[nome]
                x = np.tanh(x * g) / np.tanh(g) * .8
            x *= volumes.get(nome, 1.) * (1 - bombeia.get(nome, 0.) * (1 - abre))
            if nome in ('cama', 'camasuja', 'lead', 'leadfino', 'arpejo', 'sino', 'esfaqueia', 'metal', 'campana', 'gota'):
                x = _filtro(x, 'highpass', 170)
            self.niveis[nome] = x
            total += x
            env_eco += x * eco.get(nome, 0.)
            env_sala += x * sala.get(nome, 0.)
        # eco de três semicolcheias, cruzando os lados
        d = int(self.passo * 3 * SR)
        e = _filtro(_filtro(env_eco, 'highpass', 400), 'lowpass', 5200)
        for k in range(1, 5):
            y = e[::(-1 if k % 2 else 1)]
            total[:, k * d:] += y[:, :n - k * d] * .5 ** k * 1.15
        # sala: ruído decrescente, com agudos que morrem antes
        tr = _t(1.5)
        ir = np.array([_filtro(_ruido(len(tr)), 'lowpass', 7000) * np.exp(-tr / .3) + _filtro(_ruido(len(tr)), 'lowpass', 2400) * np.exp(-tr / .42) for _ in range(2)])
        ir[:, :int(.012 * SR)] = 0
        ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
        env_sala = _filtro(env_sala, 'highpass', 260)
        total += np.array([signal.fftconvolve(env_sala[c], ir[c])[:n] for c in range(2)]) * .9
        # mestre: graves em mono, cola, teto
        total = _filtro(total, 'highpass', 36)
        lado = _filtro((total[0] - total[1]) / 2, 'highpass', 130)
        meio = (total[0] + total[1]) / 2
        total = np.array([meio + lado, meio - lado])
        total = _colar(total / (np.sqrt(np.mean(total ** 2)) + 1e-9) * .17)
        ganho = 1.
        for _ in range(6):
            y = _teto(np.tanh(total * ganho * .9) / .9)
            ganho *= 10 ** ((alvo_lufs - _lufs(y)) / 20)
        y = _teto(np.tanh(total * ganho * .9) / .9)
        fim = int(.9 * SR)
        y[:, -fim:] *= np.linspace(1, 0, fim) ** 1.5
        return y

    def grade(self, pulso):
        """Tudo o que o jogo precisa saber sobre o ritmo, em segundos do arquivo."""
        comp = []
        ini_sec = [s['t'] for s in self.secoes]
        for c in range(self.n_comp):
            t0 = self.t(c)
            base = max([round((s - self.ini) / self.passo / 16) for s in ini_sec if s <= t0 + .01] or [0])
            gs = [[p, round(min(1., g[0]), 2), g[1] or 60, round(g[2] or self.passo, 3)] for (k, p), g in sorted(self.golpes.items()) if k == c and g[0] >= .15]
            comp.append([(c - base) % 4, self.viradas.get(c, 16), gs])
        return dict(titulo=self.titulo, bpm=self.bpm, ini=self.ini, raiz=self.tom, menor=self.menor, pulso=pulso, secoes=self.secoes, quedas=self.quedas, compassos=comp, repiques=self.repiques, duracao=round(self.t(self.n_comp) + .6, 3))


@njit(cache=True, fastmath=True)
def _colar(x):
    """Compressor de barramento lento, 2:1, que dá liga ao conjunto."""
    y = np.empty_like(x)
    e = 0.
    ka, kr = np.exp(-1 / (.012 * SR)), np.exp(-1 / (.18 * SR))
    for i in range(x.shape[1]):
        p = max(abs(x[0, i]), abs(x[1, i]))
        k = ka if p > e else kr
        e = k * e + (1 - k) * p
        g = 1. if e < .28 else (.28 / e) ** .5
        y[0, i] = x[0, i] * g
        y[1, i] = x[1, i] * g
    return y


@njit(cache=True, fastmath=True)
def _teto(x, lim=.93, frente=180):
    """Limitador com antecipação: nenhum pico passa de `lim`."""
    n = x.shape[1]
    y = np.empty_like(x)
    alvo = np.ones(n)
    for i in range(n):
        p = max(abs(x[0, i]), abs(x[1, i]))
        if p > lim:
            alvo[i] = lim / p
    m = np.ones(n)  # menor ganho pedido nos próximos `frente` quadros
    g = 1.
    for i in range(n - 1, -1, -1):
        g = min(alvo[i], g + (1 - g) * 0 + 1. / frente * .5)
        m[i] = g
    g = 1.
    k = np.exp(-1 / (.09 * SR))
    for i in range(n):
        g = min(m[i], 1 - (1 - g) * k)
        y[0, i] = x[0, i] * g
        y[1, i] = x[1, i] * g
    return y


def _lufs(x):
    """Volume percebido (BS.1770 simplificado: filtro K e média com porta)."""
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]
    y = signal.lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], signal.lfilter(b1, a1, x))
    bl = int(.4 * SR)
    p = np.array([np.mean(y[:, i:i + bl] ** 2, axis=1).sum() for i in range(0, y.shape[1] - bl, bl // 4)])
    l = -.691 + 10 * np.log10(p + 1e-12)
    p = p[l > -70]
    r = -.691 + 10 * np.log10(p.mean()) - 10
    return -.691 + 10 * np.log10(p[-.691 + 10 * np.log10(p + 1e-12) > r].mean())


def primeiro_som(y, limiar=.04):
    """Instante em que a música passa do limiar. O jogo mede o mesmo no arquivo decodificado e corrige o atraso que cada navegador acrescenta."""
    return round(int(np.argmax(np.abs(y).max(axis=0) > limiar)) / SR, 5)


def gravar(nome, y, grade, taxa=112):
    """Escreve <nome>.mp3 e <nome>.json."""
    import subprocess
    pcm = (np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{taxa}k', '-joint_stereo', '1', f'{nome}.mp3'], input=pcm, check=True)
    json.dump(grade, open(f'{nome}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
