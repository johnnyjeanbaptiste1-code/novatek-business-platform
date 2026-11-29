from pathlib import Path
import sys,json,subprocess,math
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,str(Path('.video-tools').resolve()))
import imageio_ffmpeg
out=Path('dist/tutorials');out.mkdir(exist_ok=True)
data={
'en':[
['Welcome to NovaTek','Your business. Your language. Online or offline.','Explore with fictional data.',['Start with the free fictional demo. No real messages or payments are created.','Use Today for priorities, Clients for relationships, and Money for finances.','This illustrated tour shows the workflow; your screen varies by industry and role.']],
['Set up your business','Settings → Company information','Choose your industry and category.',['Enter your business name, email, phone and addresses in Settings.','Choose an industry and business category. Review the suggested menus and catalog.','Save your profile. Check currency and time zone before preparing financial records.']],
['Add a customer once','Clients → New contact','Alex Martin · alex@example.test',['Search first to avoid duplicates. Then choose New contact.','Enter name, email and phone. Review any information extracted from a document.','Save Alex. Select this existing customer in later forms to prefill contact details.']],
['Know what needs attention','Today → Review','Urgent tasks and unpaid invoices first.',['Review urgent tasks and overdue invoices in Today. Expand the list when needed.','Open a customer profile to see linked work, documents, messages and payments.','Choose the next action. Shortcuts can be customized for your role and industry.']],
['Prepare a quote and invoice','Money → Sales & collections','2 × $125 − $25 = $225 before tax',['Select Alex and add two services at $125 each. Review the $25 discount and tax.','Save the quote. After acceptance, convert it to an invoice once and review it.','Check the due date, recipient and payment link before sharing. A quote is not payment.']],
['Record and review money','Money → Payments → Reports','Payment $100 · Remaining $125',['Record a $100 payment against the $225 invoice. The remaining balance is $125.','Review the recipient and prepare a confirmation message if needed. Avoid duplicate entries.','Open Accounting or Reports under Money. Recorded payments are not bank verification.']],
['Follow up in their language','Client → Message / Follow up','English interface · French message',['Choose the customer, a template and Email, SMS or WhatsApp.','Select the recipient language independently of your interface language. Review the signature.','Sending requires an available connection. A saved draft is not delivered; check status.']],
['Keep going through interruptions','Offline Center → Synchronization','Prepare online. Verify after reconnecting.',['Sign in online on your own device. Check offline readiness before relying on saved records.','During an interruption, supported records stay local. Sending and checkout require internet.','Reconnect and check synchronization and conflicts. Find this tutorial under More → User Guide.']]],
'fr':[
['Bienvenue dans NovaTek','Votre entreprise. Votre langue. En ligne ou hors connexion.','Explorez avec des données fictives.',['Commencez avec la démo fictive gratuite. Aucun message réel ni paiement réel n’est créé.','Utilisez Aujourd’hui pour les priorités, Clients pour les relations et Finances pour les comptes.','Ce parcours illustré présente les étapes. Les écrans varient selon votre secteur et votre rôle.']],
['Configurez votre entreprise','Paramètres → Informations de l’entreprise','Choisissez le secteur et la catégorie.',['Renseignez le nom, l’adresse, le téléphone et l’adresse e-mail de votre entreprise.','Choisissez votre secteur et votre catégorie. Examinez les menus et le catalogue proposés.','Enregistrez. Vérifiez la devise et le fuseau horaire avant de préparer des documents financiers.']],
['Ajoutez le client une seule fois','Clients → Nouveau contact','Alex Martin · alex@example.test',['Recherchez d’abord le client pour éviter les doublons. Choisissez ensuite Nouveau contact.','Saisissez le nom, l’adresse e-mail et le téléphone. Vérifiez toute information extraite d’un document.','Enregistrez Alex. Sélectionnez ce contact dans les formulaires suivants pour préremplir ses coordonnées.']],
['Repérez les priorités','Aujourd’hui → Examiner','Tâches urgentes et factures impayées.',['Consultez les tâches urgentes et les factures en retard. Développez la liste si nécessaire.','Ouvrez la fiche du client pour voir ses travaux, documents, messages et paiements liés.','Choisissez la prochaine action. Personnalisez les raccourcis selon votre rôle et votre secteur.']],
['Préparez le devis et la facture','Finances → Ventes et encaissements','2 × 125 $ − 25 $ = 225 $ avant taxe',['Sélectionnez Alex et deux services à 125 dollars chacun. Vérifiez la remise de 25 dollars et la taxe.','Enregistrez le devis. Après acceptation, convertissez-le une seule fois en facture, puis vérifiez-la.','Vérifiez l’échéance, le destinataire et le lien de paiement avant l’envoi. Un devis n’est pas un paiement.']],
['Enregistrez et vérifiez les montants','Finances → Paiements → Rapports','Paiement : 100 $ · Solde : 125 $',['Enregistrez un paiement de 100 dollars sur la facture de 225 dollars. Le solde est de 125 dollars.','Vérifiez le destinataire et préparez une confirmation si nécessaire. Évitez les écritures en double.','Ouvrez Comptabilité ou Rapports dans Finances. Un paiement enregistré ne constitue pas une vérification bancaire.']],
['Communiquez dans sa langue','Client → Message / Suivi','Interface anglaise · Message français',['Choisissez le client, un modèle et le canal : e-mail, SMS ou WhatsApp.','Sélectionnez la langue du destinataire, indépendamment de celle de l’interface. Vérifiez la signature.','L’envoi nécessite une connexion disponible. Un brouillon n’est pas un message livré : vérifiez le statut.']],
['Continuez malgré les interruptions','Centre hors connexion → Synchronisation','Préparez en ligne. Vérifiez au retour du réseau.',['Connectez-vous sur votre appareil personnel. Vérifiez la disponibilité hors connexion avant de vous y fier.','Pendant une coupure, les données prises en charge restent locales. Les envois et paiements nécessitent internet.','Au retour du réseau, vérifiez la synchronisation et les conflits. Retrouvez la vidéo dans Plus → Guide utilisateur.']]]}
fonts='C:/Windows/Fonts/'
def font(n,bold=False):return ImageFont.truetype(fonts+('arialbd.ttf' if bold else 'arial.ttf'),n)
def wrap(draw,text,x,y,width,size=26,color='#173d58',bold=False):
 f=font(size,bold);line=''
 for word in text.split():
  if draw.textlength(line+' '+word,font=f)>width and line:draw.text((x,y),line,font=f,fill=color);y+=size+9;line=word
  else:line=(line+' '+word).strip()
 draw.text((x,y),line,font=f,fill=color);return y+size+9
def frame(lang,idx,sec):
 title,route,example,steps=data[lang][idx];step=min(2,int(sec/6));im=Image.new('RGB',(1280,720),'#f0f5fa');d=ImageDraw.Draw(im)
 d.rectangle((0,0,1280,92),fill='#092d3d');d.text((42,25),'NovaTek AI',font=font(36,True),fill='white');d.text((860,34),'ENGLISH' if lang=='en' else 'FRANÇAIS',font=font(20,True),fill='#77ded0')
 d.text((44,117),f'{idx+1:02d} / 08',font=font(22,True),fill='#087e75');wrap(d,title,160,107,1070,36,bold=True)
 d.rounded_rectangle((42,180,1238,525),radius=20,fill='white',outline='#ccdae5',width=2)
 d.rectangle((43,200,280,505),fill='#0c3546')
 labels=['Today','Clients','Work','Money','Settings'] if lang=='en' else ['Aujourd’hui','Clients','Travail','Finances','Paramètres']
 active=[0,4,1,0,3,3,1,0][idx]
 for j,label in enumerate(labels):
  y=220+j*52
  if j==active:d.rounded_rectangle((55,y-5,265,y+36),radius=7,fill='#16877d')
  d.text((72,y),label,font=font(22),fill='white')
 wrap(d,route,315,205,865,25,bold=True)
 wrap(d,example,315,254,850,25,color='#087d75')
 for j in range(3):
  y=318+j*55;d.rounded_rectangle((315,y,1198,y+45),radius=8,fill='#e1f3ef' if j==step else '#f3f6f9',outline='#087e75' if j==step else '#e3e9ef',width=2)
  d.text((332,y+9),('STEP ' if lang=='en' else 'ÉTAPE ')+str(j+1),font=font(20,True),fill='#15526a')
  d.line((475,y+23,1070,y+23),fill='#9ab5c5',width=5)
 cx=1158+int(5*math.sin(sec*3));cy=340+step*55;d.polygon([(cx,cy),(cx+22,cy+13),(cx+8,cy+17),(cx+5,cy+30)],fill='#efaa32',outline='#734e16')
 d.text((49,540),'ILLUSTRATED WALKTHROUGH • FICTIONAL EXAMPLE' if lang=='en' else 'PARCOURS ILLUSTRÉ • EXEMPLE FICTIF',font=font(16,True),fill='#527084')
 wrap(d,steps[step],49,575,1175,26,bold=True)
 d.rectangle((0,709,int(1280*(idx*18+sec)/144),719),fill='#07877d')
 return im
(out/'scripts.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
for lang,scenes in data.items():
 args=[imageio_ffmpeg.get_ffmpeg_exe(),'-y','-f','rawvideo','-vcodec','rawvideo','-s','1280x720','-pix_fmt','rgb24','-r','8','-i','-','-an','-c:v','libx264','-preset','fast','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',str(out/f'novatek-start-{lang}.mp4')]
 proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
 for i in range(8):
  for f in range(144):proc.stdin.write(frame(lang,i,f/8).tobytes())
 proc.stdin.close();assert proc.wait()==0
 frame(lang,0,0).save(out/f'poster-{lang}.jpg',quality=90)
 text='\n\n'.join(f'{i+1}. {s[0]}\n'+ '\n'.join(s[3]) for i,s in enumerate(scenes))
 (out/f'narration-{lang}.txt').write_text(text,encoding='utf-8')
 print(lang,'video ready',flush=True)
