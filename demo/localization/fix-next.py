from pathlib import Path
p=Path('dist/next-step.js');s=p.read_text().replace("title:'Follow up on '+invoice.id","title:t('Follow up on')+' '+invoice.id").replace("reason:'Invoice is recorded as '+invoice.status.toLowerCase()+'. Payment has not been independently verified here.'","reason:t('Invoice status')+': '+t(invoice.status)+'. '+t('Payment has not been independently verified here.')")
p.write_text(s)
