"""Optional tool to refresh the self-hosted Chinese heading subset.
Usage: python scripts/serif.py /path/to/NotoSerifSC-VF.ttf
Needs fonttools. Original typeface by Adobe, SIL OFL 1.1.
"""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib import TTFont

text = '第一章·有限的尽头当前自然数目标归零执行下步万物皆有终点，哪怕它看起来正在走向无穷。演算台定理树成就数学手册'
for file in Path('src').rglob('*'):
    if file.suffix in ['.vue', '.ts']:
        text += file.read_text(encoding='utf-8')
text = ''.join(sorted({c for c in text if 0x3000 <= ord(c) <= 0x9fff or 0xff01 <= ord(c) <= 0xff5e or c == '·'}))
font = TTFont(sys.argv[1])
options = subset.Options()
options.name_IDs = ['*']
options.layout_features = []
sub = subset.Subsetter(options=options)
sub.populate(text=text)
sub.subset(font)
font = instantiateVariableFont(font, {'wght': 550})
for r in font['name'].names:
    for number, label in [(1,'Lake Serif'),(3,'Lake Serif 1.0'),(4,'Lake Serif Regular'),(6,'LakeSerif-Regular'),(16,'Lake Serif')]:
        if r.nameID == number:
            r.string = label.encode(r.getEncoding())
font.flavor = 'woff'
font.save('public/fonts/lake-serif.woff')
print('CJK heading glyphs:', len(text))
