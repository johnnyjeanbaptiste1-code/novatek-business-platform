from pathlib import Path
root=Path(__file__).resolve().parents[1]
extra='''Quote|Devis|Devi|Cotización
Discount|Remise|Rabè|Descuento
Tax|Taxe|Taks|Impuesto
Awaiting signature|En attente de signature|Ap tann siyati|Pendiente de firma
Sign in with a verified account.|Connectez-vous avec un compte vérifié.|Konekte ak yon kont verifye.|Inicia sesión con una cuenta verificada.
Portal unavailable for this account.|Portail indisponible pour ce compte.|Pòtay la pa disponib pou kont sa a.|Portal no disponible para esta cuenta.
Portal unavailable.|Portail indisponible.|Pòtay la pa disponib.|Portal no disponible.
Could not complete this operation. Refresh and retry.|Impossible de terminer. Actualisez et réessayez.|Nou pa kapab fini. Rafrechi epi eseye ankò.|No se pudo completar. Actualiza y vuelve a intentarlo.
Rules changed. Refresh before saving.|Les règles ont changé. Actualisez avant d’enregistrer.|Règ yo chanje. Rafrechi anvan ou sove.|Las reglas cambiaron. Actualiza antes de guardar.
Review the current unexpired quote before accepting.|Vérifiez le devis actuel non expiré avant d’accepter.|Revize devi aktyèl ki poko ekspire anvan ou aksepte.|Revisa la cotización vigente antes de aceptar.
The portal or quote changed. Refresh before accepting.|Le portail ou le devis a changé. Actualisez avant d’accepter.|Pòtay oswa devi a chanje. Rafrechi anvan ou aksepte.|El portal o la cotización cambió. Actualiza antes de aceptar.'''
p=root/'localization/ui.tsv';s=p.read_text(encoding='utf-8');keys={l.split('|')[0] for l in s.splitlines()};s=s.rstrip()+'\n'+'\n'.join(l for l in extra.splitlines() if l.split('|')[0] not in keys)+'\n';p.write_text(s,encoding='utf-8')
p=root/'dist/sign-package.js';s=p.read_text(encoding='utf-8').replace("localStorage.getItem('novatek-language')","localStorage.getItem('novatek-ui-language')");p.write_text(s,encoding='utf-8')
for p in (root/'dist').glob('*.js'):
    if p.name in ['sw.js','offline.js','offline-session.js']:
        s=p.read_text(encoding='utf-8');p.write_text(s.replace('novatek-shell-v69','novatek-shell-v70'),encoding='utf-8')
