from pathlib import Path
import re
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH as Align
from docx.enum.table import WD_TABLE_ALIGNMENT as TableAlign, WD_CELL_VERTICAL_ALIGNMENT as VAlign
from docx.shared import Inches,Pt,RGBColor
from docx.oxml import OxmlElement as E
from docx.oxml.ns import qn
# Run from the repository root with Python 3, python-docx, Node and the project dependencies installed.
import subprocess
folder=Path('.work/kanto/docs')
folder.mkdir(exist_ok=True,parents=True)
subprocess.run(['node','--input-type=module','-e',"""
import sharp from 'sharp'
await sharp('art/kanto/kanto.png').resize(2100).png().toFile('.work/kanto/docs/map.png')
await sharp('assets/cast.webp').png().toFile('.work/kanto/docs/cast.png')
"""],check=True)
doc=Document()
prop=doc.core_properties
prop.title='Pokémon Tactics — The Kanto Journey · Combat update'
prop.subject='Game design document'
prop.author='Pokémon Tactics'
s=doc.sections[0]
s.page_width=Inches(8.5);s.page_height=Inches(11)
s.left_margin=s.top_margin=s.right_margin=s.bottom_margin=Inches(1)
s.header_distance=s.footer_distance=Inches(.42)
def el(name,**attrs):
 x=E('w:'+name)
 for k,v in attrs.items():x.set(qn('w:'+k),str(v))
 return x
def font(o,size=12,bold=False,color='111111'):
 f=o.font
 f.name='Times New Roman';f.size=Pt(size);f.bold=bold;f.color.rgb=RGBColor.from_string(color)
 rpr=o._element.get_or_add_rPr();fonts=rpr.rFonts
 for key in list(fonts.attrib):
  if 'theme' in key.lower():del fonts.attrib[key]
 for k in ['ascii','hAnsi','eastAsia','cs']:fonts.set(qn('w:'+k),'Times New Roman')
def para(p,before=0,after=6,spacing=1.1,keep=False):
 f=p.paragraph_format
 f.space_before=Pt(before);f.space_after=Pt(after);f.line_spacing=spacing
 f.keep_with_next=keep; f.widow_control=True
for n,pt in [('Normal',12),('Title',19),('Heading 1',15),('Heading 2',13),('List Bullet',12),('Footer',10),('Caption',10)]:
 st=doc.styles[n];ishead=n in ['Title','Heading 1','Heading 2'];font(st,pt,ishead,'000000' if ishead else '171717')
 para(st,10 if n=='Heading 2' else 0,6,1.1,ishead)
 for border in st.element.xpath('./w:pPr/w:pBdr'):border.getparent().remove(border)
p=s.footer.paragraphs[0];p.alignment=Align.CENTER
font(p.add_run('Pokémon Tactics    /    Kanto combat update      '),10,False,'566575')
p._p.append(el('fldSimple',instr='PAGE'))
def inline(p,t):
 # The printable edition travels independently of the repository.
 t=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',t)
 for part in re.split(r'(\*\*.*?\*\*)',t):
  if not part:continue
  if part.startswith('**'):p.add_run(part[2:-2]).bold=True
  else:p.add_run(part)
def table(rows):
 widths={2:[1.45,2.39,2.66],3:[1.35,5.15],5:[1.64,4.86],6:[1.71,1.89,2.9],7:[1.75,4.75],8:[.69,2.07,1.9,1.84],9:[1.62,4.88],10:[2,4.5],11:[1.72,4.78],12:[1.02,2.20,3.28],13:[1,1.76,3.74],14:[1.4,1.06,4.04],16:[1.55,4.95],17:[1.05,1.34,4.11],18:[1.79,4.71],19:[1.78,4.72],20:[1.38,5.12],21:[1.6,4.9],22:[1.55,4.95],23:[1.5,5],24:[1.82,4.68],25:[1.74,4.76],26:[1.57,4.93],27:[1.42,5.08],28:[1.45,5.05],29:[1.48,5.02],30:[1.64,4.86],31:[1.8,4.7],32:[1.6,4.90]}
 n=len(rows[0]); ws=([1.55]+[.55]*9) if n==10 else widths[page]
 assert len(ws)==n,(page,ws,n)
 tbl=doc.add_table(rows=0,cols=n)
 tbl.autofit=False;tbl.alignment=TableAlign.CENTER
 for c,w in zip(tbl.columns,ws):c.width=Inches(w)
 props=tbl._tbl.tblPr;b=el('tblBorders')
 for edge in ['top','bottom','left','right','insideH','insideV']:b.append(el(edge,val='single',sz='4',color='D9D9D9'))
 props.append(b)
 pad=el('tblCellMar')
 for edge in ['top','bottom','left','right']:pad.append(el(edge,w=68 if edge in ['top','bottom'] else 94,type='dxa'))
 props.append(pad)
 for r,line in enumerate(rows):
  assert len(line)==n
  row=tbl.add_row()
  tr=row._tr.get_or_add_trPr()
  tr.append(el('cantSplit'))
  if not r:tr.append(el('tblHeader'))
  for j,(cell,t,w) in enumerate(zip(row.cells,line,ws)):
   cell.width=Inches(w);cell.vertical_alignment=VAlign.TOP
   cell._tc.get_or_add_tcPr().append(el('shd',fill='173D59' if not r else 'F0F5F7' if r%2==1 else 'FFFFFF'))
   p=cell.paragraphs[0];para(p,0,0,1.03,not r)
   if (n==10 and j>0) or (page==8 and j==0):p.alignment=Align.RIGHT
   font(p.add_run(t),10.5 if page in (2,5,6,8,9,15) or n==10 else 11,not r or not j,'FFFFFF' if not r else '153850' if not j else '161F28')
 p=doc.add_paragraph();para(p,0,0,1);p.paragraph_format.line_spacing=Pt(5)
texts=Path('GAME_DESIGN.md').read_text(encoding='utf-8').split('\n---\n')
for page,chapter in enumerate(texts):
 lines=chapter.strip().splitlines()
 i=0
 while i<len(lines):
  t=lines[i].strip();i+=1
  if not t:continue
  if t.startswith('# '):doc.add_paragraph(t[2:],style='Title')
  elif t.startswith('## '):
   p=doc.add_paragraph(t[3:],style='Heading 1')
   if page:p.paragraph_format.page_break_before=True
  elif t.startswith('### '):doc.add_paragraph(t[4:],style='Heading 2')
  elif t.startswith('!['):
   desc=t[2:t.index(']')]
   source=t[t.index('](')+2:-1]
   img={'art/kanto/kanto.png':folder/'map.png','assets/cast.webp':folder/'cast.png'}.get(source,Path(source))
   p=doc.add_paragraph();p.alignment=Align.CENTER;para(p,0,5,1)
   pic=p.add_run().add_picture(str(img),width=Inches(6.24 if page==0 else 5.42 if page==15 else 5.4))
   pic._inline.docPr.set('descr',desc)
  elif t.startswith('|'):
   cells=lambda line:[v.strip() for v in line.strip().strip('|').split('|')]
   rows=[cells(t)]
   i+=1
   while i<len(lines) and lines[i].startswith('|'):rows.append(cells(lines[i]));i+=1
   table(rows)
  elif t.startswith('- '):inline(doc.add_paragraph(style='List Bullet'),t[2:])
  else:inline(doc.add_paragraph(),t)
out=Path('Pokemon_Tactics_Game_Design.docx')
doc.save(out)
print(len(texts),'sections,',len(doc.tables),'tables,',out.stat().st_size,'bytes')
