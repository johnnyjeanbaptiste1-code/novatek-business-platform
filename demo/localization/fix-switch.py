from pathlib import Path
p=Path('dist/workflow-language.js');s=p.read_text();needle="new MutationObserver(queue).observe"
s=s.replace(needle,"window.addEventListener('storage',e=>{if(e.key!=='novatek-ui-language'||!['en','fr','ht','es'].includes(e.newValue))return;lang=e.newValue;window.nvUiLanguage=lang;const picker=document.querySelector('#language,#landing-language,#workflow-language');if(picker){picker.value=lang;picker.dispatchEvent(new Event('change',{bubbles:true}))}queue()});\n"+needle)
p.write_text(s)
