# roda os testes de tela em ordem e diz se cada um deu o esperado; a saída completa fica em testes/resultados/
import os,re,subprocess,sys,time
CASOS=[
 ('primeira-fuga',r"fita confere: \{'ok': True.*'motivo': ''[\s\S]*tentar de novo[\s\S]*código ruim: Este código não é válido[\s\S]*métricas gravadas: None[\s\S]*endereço limpo: True[\s\S]*endereço estragado: True False[\s\S]*pedidos para fora: \[\] \| erros: 0",'um toque até a corrida, fim, replay, revanche, desafio, métricas'),
 ('toque',r"fora dos lados: \[\][\s\S]*zonas acesas: \['esq', 'dir'.*nitro pelo botão: [1-9].*fora: \[\][\s\S]*#desafiar \[\]\n#quadro \[\]\nescolha \[\]",'celular só com toque, nada fora da tela'),
 ('musica-propria',r"Samba lento[\s\S]*marcado: False \| som do vídeo: \['efeitos'\]\nautorizada: \['efeitos', 'tudo'\]\ndesafio: Esta corrida usou",'música da pessoa na Fuga Perfeita, no vídeo e no desafio'),
 ('latencia',r"atraso 180 ms -> \{'ajuste_ms': 1[678]\d|atraso 180 ms -> \{'ajuste_ms': 19\d",'sincronia alcança atraso de 0, 90 e 180 ms'),
 ('corrida',r"'explode', False[\s\S]*fim: Pegaram você[\s\S]*recomeço com R \(ms, estado, tempo da música\): \[\d+, 'jogando'",'campanha: salto do refrão, vibração, captura e recomeço'),
 ('mudo-setas-voo',r"mais +Mais \d+[\s\S]*X \+1,5 s.*'ar': True[\s\S]*pousou.*'ar': False[\s\S]*pausa +\['pausa'",'som, quantidade de setas, voo e pausa'),
 ('carros-menu',r"'romeira'\]\n\['garagem', 'Romeira'\]\nCarro: Maresia[\s\S]*\['jogando', 'jatoba', 'jatoba'\]",'troca dos 15 carros'),
 ('personalizar',r"placa: \['DIOGO-7 '[\s\S]*própria: \['sua'[\s\S]*desligada: 0",'placa, buzina, rastro e vibração'),
 ('estante',r"subiu +\{.*Samba lento[\s\S]*jogando +\{'estado': 'jogando'[\s\S]*recarregou .*removeu|removeu",'subir, guardar, trocar e remover músicas'),
 ('youtube',r"erro da grade ms: início (\d|1\d) fim (\d|1\d)'[\s\S]*fim: \['fim', True, [\s\S]*recarregou: \['Canção de Teste \(Clipe\)', 117\]",'vídeo do YouTube (player simulado)'),
 ('youtube-som',r"Ouvindo\. Falta[^\n]*\['0', \[True\]\][\s\S]*'bpm': 148, 'de': 148, 'erro_ms_comeco': -?[12]?\d, 'erro_ms_fim': -?[12]?\d, 'padrao': True, 'som_solto': True[\s\S]*ocultou: \{'opaco': '0'[\s\S]*parado, reaparece: 1[\s\S]*'bpm': 148, 'de': 148[\s\S]*'som_solto': True[\s\S]*negado: Sem a permissão",'batida do vídeo detectada sozinha, pela aba e pelo microfone; mostrar e ocultar'),
 ('video-telas',r"(sobreposições: \[\][\s\S]*){6}",'painel com o vídeo à vista e oculto, em três tamanhos'),
 ('migracao',r"'Antiga'|Antiga",'dados salvos por versões antigas'),
 ('fim-e-video',r"filme: \['pronto'[\s\S]*width=720\nheight=1280[\s\S]*prêmio: ",'vídeo 9:16 com som, caixa e volta ao menu')]
os.makedirs('testes/resultados',exist_ok=True); subprocess.run([sys.executable,'testes/navegador/sons.py']); ruins=0; linhas=[]
for nome,certo,diz in CASOS:
    if len(sys.argv)>1 and nome not in sys.argv[1:]: continue
    t=time.time()
    try: r=subprocess.run([*(['xvfb-run','-a','-s','-screen 0 1280x900x24'] if nome=='youtube-som' else []),sys.executable,f'testes/navegador/{nome}.py'],capture_output=True,text=True,timeout=560); s=r.stdout+r.stderr
    except subprocess.TimeoutExpired as e: s='TEMPO ESGOTADO\n'+str(e.stdout)
    ok=bool(re.search(certo,s)) and 'ERRO' not in s and 'Traceback' not in s; ruins+=not ok; open(f'testes/resultados/{nome}.txt','w').write(s)
    l=f"{'ok   ' if ok else 'FALHA'} {nome:16s} {diz} ({time.time()-t:.0f} s)"; linhas.append(l); print(l,flush=True)
R='testes/resultados/resumo.txt'; antes=open(R).read().split('\n') if len(sys.argv)>1 and os.path.exists(R) else []
novo={l[6:22].strip():l for l in antes+linhas if l}; open(R,'w').write('\n'.join(novo[n] for n,_,_ in CASOS if n in novo)+'\n'); sys.exit(1 if ruins else 0)
