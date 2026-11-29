from pathlib import Path
s=Path('dist/landing/index.html').read_text(encoding='utf-8')
for key in ['Proposed launch pricing','Give $10','General business software']:
 i=s.index(key);print(s[max(0,i-70):i+850])
