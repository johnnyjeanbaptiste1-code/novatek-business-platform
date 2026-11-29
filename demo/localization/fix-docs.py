from pathlib import Path
p=Path('dist/document-picker.js');s=p.read_text().replace('${esc(d.group)}','${esc(t(d.group))}');p.write_text(s)
