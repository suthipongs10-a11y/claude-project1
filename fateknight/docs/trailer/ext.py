import json,subprocess,os,shutil,sys
os.chdir('/tmp/claude-0/s/541197090187/scratchpad/t2')
R=json.loads(subprocess.check_output(['node','render.js','need']).decode().strip().split('\n')[-1]); jobs=[]
for n,a,b in R:
    if subprocess.run(['ffprobe','-v','error',f'cap/{n}.mp4'],stderr=-3).returncode: print('missing',n); continue
    N=int(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=nb_frames','-of','csv=p=0',f'cap/{n}.mp4']) or 0)
    open(f'cap/{n}.n','w').write(str(N)); os.makedirs(f'fr/{n}',exist_ok=True)
    f0=max(0,int(a*60)-2); f1=min(N,int(b*60)+9)
    if b*60>N+3: print('SHORT',n,b,N/60)
    if all(os.path.exists(f'fr/{n}/{k+1}.jpg') for k in (f0,f1-1)): continue
    jobs.append(['ffmpeg','-y','-v','error','-threads','1','-ss',f'{f0/60:.5f}','-i',f'cap/{n}.mp4','-frames:v',str(f1-f0),'-start_number',str(f0+1),'-q:v','3',f'fr/{n}/%d.jpg'])
from concurrent.futures import ThreadPoolExecutor
list(ThreadPoolExecutor(3).map(subprocess.run,jobs)); print(len(jobs)); os.system('du -sh fr; ls fr')
