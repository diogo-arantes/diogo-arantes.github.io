"""CONFERIR — mede a mixagem de cada música: nível dos canais no refrão, equilíbrio do espectro, dinâmica, estéreo e resolução."""
import sys
import numpy as np
from scipy import signal
from faixas import FAIXAS
from lado_b import LADO_B
from motor import SR, _lufs

FAIXAS.update(LADO_B)
for nome in sys.argv[1:] or FAIXAS:
    M, vol, bom, eco, sala, dis, _ = FAIXAS[nome]()
    usados = max(k[0] for k in M.golpes) + 1
    y = M.mixar(vol, bom, eco, sala, dis)
    a = int(M.quedas[-1] * SR)
    b = a + int(8 * 16 * M.passo * SR)
    db = lambda x: 10 * np.log10(np.mean(x ** 2) + 1e-12)
    ref = db(M.niveis['bateria'][:, a:b])
    print(f'\n{M.titulo}: compassos {usados}/{M.n_comp}  LUFS {_lufs(y):.1f}  pico {np.abs(y).max():.2f}  crista no refrão {20*np.log10(np.abs(y[:,a:b]).max())-db(y[:,a:b]):.1f} dB')
    print('  canais (dB sobre a bateria):', ' '.join(f'{k}{db(v[:,a:b])-ref:+.0f}' for k, v in sorted(M.niveis.items(), key=lambda kv: -db(kv[1][:, a:b])) if np.any(v[:, a:b])))
    f, p = signal.welch(y[:, a:b].mean(axis=0), SR, nperseg=8192)
    oit = [(31, 62), (62, 125), (125, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]
    e = np.array([10 * np.log10(p[(f >= x) & (f < z)].sum()) for x, z in oit]); e -= e.max()
    print('  oitavas:', ' '.join(f'{x}:{v:.0f}' for (x, _), v in zip(oit, e)), '| lado/meio %.0f dB' % (db(y[0, a:b] - y[1, a:b]) - db(y[0, a:b] + y[1, a:b])))
    print('  seções:', ' '.join(f"{s['nome']}:{db(y[:, int(s['t']*SR):int((M.secoes[i+1]['t'] if i+1<len(M.secoes) else s['t']+3)*SR)]):.0f}" for i, s in enumerate(M.secoes)))
