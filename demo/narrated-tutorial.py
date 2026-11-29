from pathlib import Path
import sys,json,math,subprocess,wave
sys.path.insert(0,str(Path('.video-tools').resolve()))
import imageio_ffmpeg
from piper import PiperVoice
from PIL import Image,ImageDraw,ImageFont
out=Path('../deliverables/narrated-tutorials');out.mkdir(parents=True,exist_ok=True)
data=json.loads(Path('dist/tutorials/scripts.json').read_text(encoding='utf-8'))
def font(n,b=False):return ImageFont.truetype('C:/Windows/Fonts/'+('arialbd.ttf' if b else 'arial.ttf'),n)
def wrap(d,text,x,y,width,n=24,color='#173858',bold=False):
 line=''
 for word in text.split():
  nextline=(line+' '+word).strip()
  if d.textlength(nextline,font=font(n,bold))>width and line:
   d.text((x,y),line,font=font(n,bold),fill=color);y+=n+7;line=word
  else:line=nextline
 d.text((x,y),line,font=font(n,bold),fill=color)
 return y+n+7
def picture(lang,i,j,progress):
 fr=lang=='fr';title,route,example,steps=data[lang][i]
 im=Image.new('RGB',(1280,720),'#eef4fa');d=ImageDraw.Draw(im)
 d.rectangle((0,0,1280,78),fill='#0b3047');d.text((34,20),'NovaTek AI',font=font(32,True),fill='white')
 d.text((920,27),'FRANÇAIS' if fr else 'ENGLISH',font=font(21,True),fill='#76e0d2')
 d.text((34,99),f'{i+1:02d} / 08',font=font(22,True),fill='#087e75');wrap(d,title,162,94,1065,30,bold=True)
 d.rounded_rectangle((28,151,1250,522),radius=16,fill='white',outline='#b9ccdc',width=2)
 d.rectangle((29,171,249,501),fill='#123b52')
 labels=['Aujourd’hui','Clients','Travail','Finances','Paramètres'] if fr else ['Today','Clients','Work','Money','Settings']
 active=[0,4,1,0,3,3,1,0][i]
 for k,label in enumerate(labels):
  y=188+k*56
  if k==active:d.rounded_rectangle((40,y-4,237,y+39),radius=7,fill='#087e75')
  d.text((55,y+4),label,font=font(21,True),fill='white')
 wrap(d,route,275,165,920,23,bold=True)
 def row(y,label,value,selected=False):
  d.rounded_rectangle((278,y,1215,y+49),radius=7,fill='#e4f5f0' if selected else '#f1f5f9',outline='#098572' if selected else '#d2dfea',width=3 if selected else 1)
  d.text((294,y+13),label,font=font(19,True),fill='#23475f');d.text((650,y+13),value,font=font(20),fill='#173858')
 def button(text,x=955,y=460):
  d.rounded_rectangle((x,y,x+248,y+43),radius=9,fill='#087e75');d.text((x+16,y+10),text,font=font(19,True),fill='white')
  cx=x+224;cy=y+26;d.ellipse((cx-19,cy-19,cx+19,cy+19),outline='#e7a426',width=3);d.polygon([(cx,cy),(cx+20,cy+10),(cx+7,cy+15),(cx+4,cy+27)],fill='#ffcc61',outline='#6e4d13')
 if i==0:
  row(224,'DÉMO' if fr else 'DEMO','Données fictives' if fr else 'Fictional business records',j==0)
  row(289,'Aujourd’hui → Clients' if fr else 'Today → Clients','Travail → Finances' if fr else 'Work → Money',j==1)
  row(354,'Secteur et rôle' if fr else 'Industry and role','Menus adaptés' if fr else 'Relevant menus',j==2)
  button('Explorer' if fr else 'Explore demo')
 elif i==1:
  row(224,'Entreprise' if fr else 'Business name','Alex Consulting',j==0)
  row(289,'Secteur / catégorie' if fr else 'Industry / category','Services / Consulting  ▾',j==1)
  row(354,'Devise / fuseau' if fr else 'Currency / time zone','USD / America–New York  ▾',j==2)
  button('Enregistrer' if fr else 'Save profile')
 elif i==2:
  row(224,'Rechercher' if fr else 'Search existing clients','Alex Martin',j==0)
  row(289,'Nom / e-mail' if fr else 'Name / email','Alex · alex@example.test',j==1)
  row(354,'Client sélectionné' if fr else 'Selected customer','Alex Martin  ▾',j==2)
  button('Enregistrer' if fr else 'Save contact')
 elif i==3:
  row(224,'Priorité' if fr else 'Priority','Facture en retard' if fr else 'Overdue invoice',j==0)
  row(289,'Alex Martin','Documents · Messages · '+('Paiements' if fr else 'Payments'),j==1)
  row(354,'Prochaine action' if fr else 'Next action','Préparer une relance' if fr else 'Prepare follow-up',j==2)
  button('Vérifier' if fr else 'Review source')
 elif i==4:
  row(224,'Consultation × 2','$125 × 2 = $250',j==0)
  row(289,'Remise / total HT' if fr else 'Discount / before tax','−$25 → $225',j==1)
  row(354,'Devis → Facture' if fr else 'Quote → Invoice','Alex Martin · $225',j==2)
  button(('Vérifier la facture' if fr else 'Review invoice') if j==2 else ('Enregistrer devis' if fr else 'Save quote'))
 elif i==5:
  row(224,'Facture / paiement' if fr else 'Invoice / payment','$225 − $100',j==0)
  row(289,'Solde restant' if fr else 'Remaining balance','$125',j==1)
  row(354,'Rapports' if fr else 'Reports','Sources → '+('Vérifier' if fr else 'Review'),j==2)
  button('Ouvrir les rapports' if fr else 'Open reports')
 elif i==6:
  row(224,'Destinataire' if fr else 'Recipient','Alex · alex@example.test',j==0)
  row(289,'Langue du message' if fr else 'Message language','Français  ▾',j==1)
  row(354,'Canal' if fr else 'Channel','Email · SMS · WhatsApp  ▾',j==2)
  button('Vérifier le message' if fr else 'Review message')
 else:
  row(224,'Appareil personnel' if fr else 'Trusted personal device','Prêt hors connexion' if fr else 'Ready for offline use',j==0)
  row(289,'Alex Martin','Modification locale' if fr else 'Saved local change',j==1)
  row(354,'Synchronisation' if fr else 'Synchronization','Vérifier après retour' if fr else 'Check after reconnecting',j==2)
  button('Vérifier le statut' if fr else 'Check sync status')
 d.text((35,537),'ILLUSTRATION • DONNÉES FICTIVES • VOIX SYNTHÉTIQUE' if fr else 'ILLUSTRATION • FICTIONAL DATA • SYNTHETIC VOICE',font=font(15,True),fill='#4a687f')
 d.text((35,570),('ÉTAPE ' if fr else 'STEP ')+str(j+1)+'/3',font=font(21,True),fill='#087e75')
 wrap(d,steps[j],185,566,1025,25,bold=True)
 d.rectangle((0,710,int(progress*1280),719),fill='#087e75')
 return im
ff=imageio_ffmpeg.get_ffmpeg_exe()
metadata={}
for lang,model in [('en','en_US-ljspeech-medium'),('fr','fr_FR-siwis-medium')]:
 voice=PiperVoice.load(str(Path('.video-tools/voices')/(model+'.onnx')))
 segments=[];chunks=[];rate=22050;start=0;chapters=[]
 for i,scene in enumerate(data[lang]):
  chapters.append({'title':scene[0],'start':start})
  for j,text in enumerate(scene[3]):
   spoken=(scene[0]+'. ' if j==0 else '')+text
   spoken=spoken.replace('NovaTek','Nova Tek')
   p=out/f'{lang}-{i}-{j}.wav'
   if not p.exists():
    with wave.open(str(p),'wb') as w:voice.synthesize_wav(spoken,w)
   with wave.open(str(p),'rb') as w:
    rate=w.getframerate();pcm=w.readframes(w.getnframes());assert w.getnchannels()==1
   pcm=b'\0\0'*int(rate*.25)+pcm+b'\0\0'*int(rate*.65)
   frames=math.ceil(len(pcm)/2/rate*8);length=frames/8
   pcm+=b'\0\0'*(int(length*rate)-len(pcm)//2)
   chunks.append(pcm);segments.append((i,j,frames,start,length));start+=length
 with wave.open(str(out/f'narration-{lang}.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(b''.join(chunks))
 print(lang,'narration generated',round(start,1),'seconds',flush=True)
 target=out/f'NovaTek-tutorial-{lang}-voiceover.mp4'
 proc=subprocess.Popen([ff,'-y','-f','rawvideo','-vcodec','rawvideo','-s','1280x720','-pix_fmt','rgb24','-r','8','-i','-','-i',str(out/f'narration-{lang}.wav'),'-c:v','libx264','-preset','fast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',str(target)],stdin=subprocess.PIPE,stderr=(out/f'encode-{lang}.log').open('w'))
 for i,j,frames,begin,length in segments:
  for f in range(frames):proc.stdin.write(picture(lang,i,j,(begin+f/8)/start).tobytes())
 proc.stdin.close();assert proc.wait()==0
 picture(lang,4,0,.5).save(out/f'poster-{lang}.jpg',quality=92)
 def stamp(s):
  ms=round(s*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
 (out/f'captions-{lang}.srt').write_text('\n\n'.join(f'{n+1}\n{stamp(begin)} --> {stamp(begin+length)}\n{data[lang][i][3][j]}' for n,(i,j,frames,begin,length) in enumerate(segments)),encoding='utf-8')
 (out/f'script-{lang}.txt').write_text('\n\n'.join(s[0]+'\n'+'\n'.join(s[3]) for s in data[lang]),encoding='utf-8')
 metadata[lang]={'duration':start,'chapters':chapters,'file':target.name}
 subprocess.run([ff,'-v','error','-i',str(target),'-f','null','-'],check=True)
 print(lang,'video validated',target.stat().st_size,flush=True)
(out/'chapters.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf-8')
(out/'VOICE-CREDITS.txt').write_text('Synthetic narration generated locally with Piper TTS.\nEnglish: LJSpeech medium, public-domain LJ Speech dataset (Keith Ito; voice training Bryce Beattie). https://keithito.com/LJ-Speech-Dataset/\nFrench: SIWIS medium, SIWIS French speech dataset, CC BY 4.0. https://datashare.is.ed.ac.uk/handle/10283/2353\nVoice models: https://huggingface.co/rhasspy/piper-voices\nAudio is synthesized from these models; no endorsement by the speakers or dataset authors is implied.\n',encoding='utf-8')
