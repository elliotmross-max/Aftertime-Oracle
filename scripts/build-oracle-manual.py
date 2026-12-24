#!/usr/bin/env python3
"""Build the browser manual and PDF from the canonical Markdown. Requires reportlab."""
from pathlib import Path
from html import escape
import re, shutil, subprocess, tempfile
try:
    from reportlab.lib import colors
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.pagesizes import A4
    from reportlab.platypus import SimpleDocTemplate, Paragraph
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    HAVE_REPORTLAB=True
except ModuleNotFoundError:
    HAVE_REPORTLAB=False

root=Path(__file__).resolve().parents[1]
source=root/'docs/AFTERTIME_ORACLE_MANUAL.md'
module=root/'src/overtake/aftertime_oracle'
site=root/'docs/oracle-site'
site.mkdir(exist_ok=True)
version=__import__('json').loads((module/'module.json').read_text())['version']
lines=source.read_text().splitlines()
sections=[]
for line in lines:
    if line.startswith('## '):
        sections.append([line[3:],[]])
    elif line.strip() and not line.startswith('#') and sections:
        sections[-1][1].append(line.strip())

pdf=module/'manual.pdf'
if HAVE_REPORTLAB:
    font='Helvetica'; bold='Helvetica-Bold'
    for regular,heavy in [
        ('/System/Library/Fonts/Supplemental/Arial.ttf','/System/Library/Fonts/Supplemental/Arial Bold.ttf'),
        ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')]:
        if Path(regular).exists() and Path(heavy).exists():
            pdfmetrics.registerFont(TTFont('OracleSans',regular))
            pdfmetrics.registerFont(TTFont('OracleBold',heavy))
            font='OracleSans';bold='OracleBold';break
    ink=colors.HexColor('#182526'); teal=colors.HexColor('#176c69')
    styles={
     'title':ParagraphStyle('title',fontName=bold,fontSize=29,leading=34,textColor=ink,spaceAfter=12),
     'sub':ParagraphStyle('sub',fontName=font,fontSize=11,leading=15,textColor=teal,spaceAfter=20),
     'head':ParagraphStyle('head',fontName=bold,fontSize=16,leading=20,textColor=teal,spaceBefore=15,spaceAfter=7,keepWithNext=True),
     'body':ParagraphStyle('body',fontName=font,fontSize=10,leading=15,textColor=ink,spaceAfter=9),
    }
    doc=SimpleDocTemplate(str(pdf),pagesize=A4,rightMargin=48,leftMargin=48,topMargin=52,bottomMargin=48,
                          title='AFTERTIME ORACLE Performance Manual',author='Moongriffin')
    story=[Paragraph('AFTERTIME ORACLE',styles['title']),Paragraph(f'Performance manual · Moongriffin · {version}',styles['sub'])]
    intro=next((x for x in lines if x.startswith('AFTERTIME ORACLE combines')),'')
    if intro:story.append(Paragraph(escape(intro),styles['body']))
    for i,(title,paragraphs) in enumerate(sections):
        if title=='Performance manual':continue
        story.append(Paragraph(f'{i:02d} / {escape(title)}',styles['head']))
        for para in paragraphs:story.append(Paragraph(escape(para),styles['body']))
    def footer(canvas,doc):
        canvas.setStrokeColor(teal);canvas.line(48,34,A4[0]-48,34)
        canvas.setFont(font,8);canvas.setFillColor(ink)
        canvas.drawString(48,22,'AFTERTIME ORACLE / MOONGRIFFIN')
        canvas.drawRightString(A4[0]-48,22,str(doc.page))
    doc.build(story,onFirstPage=footer,onLaterPages=footer)

def slug(s):return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
sections=[x for x in sections if x[0]!='Performance manual']
nav=''.join(f'<a href="#{slug(t)}">{escape(t)}</a>' for t,_ in sections)
body=''.join(f'<section id="{slug(t)}"><h2>{escape(t)}</h2>'+''.join(f'<p>{escape(p)}</p>' for p in ps)+'</section>' for t,ps in sections)
html=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AFTERTIME ORACLE Performance Manual</title><style>
*{{box-sizing:border-box}}body{{margin:0;background:#101818;color:#dce8e1;font:16px/1.65 system-ui,sans-serif}}a{{color:#81dfd0}}header{{padding:24px 5%;border-bottom:1px solid #354744;background:#142120}}h1,h2{{line-height:1.2}}h1{{margin:4px 0}}small{{color:#a6bbb3;letter-spacing:.12em}}.layout{{display:grid;grid-template-columns:250px minmax(0,800px);gap:32px;margin:auto;max-width:1200px;padding:24px}}nav{{position:sticky;top:14px;max-height:92vh;overflow:auto;align-self:start}}nav a{{display:block;padding:5px 0;font-size:14px;text-decoration:none}}section{{border-top:1px solid #354744;padding:12px 0 20px;scroll-margin-top:12px}}section h2{{color:#81dfd0}}p{{margin:0 0 13px}}@media(max-width:720px){{.layout{{display:block;padding:16px}}nav{{position:static;max-height:210px;border-bottom:1px solid #354744;margin-bottom:20px}}}}
</style><style>@media print{{body{{background:#fff;color:#182526}}header{{background:#fff;border-bottom:1px solid #176c69}}a{{color:#176c69}}.layout{{display:block;max-width:none}}nav{{display:none}}section{{break-inside:avoid}}section h2{{color:#176c69}}}}</style></head><body><header><small>MOONGRIFFIN / FIELD DOCUMENTATION</small><h1>AFTERTIME ORACLE</h1><div>Performance manual · {version}</div><a href="manual.pdf" download>Download PDF</a></header>
<div class="layout"><nav aria-label="Contents">{nav}</nav><main>{body}</main></div></body></html>'''
(module/'manual.html').write_text(html)
(site/'manual.html').write_text(html)
if not HAVE_REPORTLAB:
    soffice=shutil.which('soffice')
    if not soffice:raise SystemExit('PDF build requires ReportLab or LibreOffice (soffice).')
    with tempfile.TemporaryDirectory(prefix='aftertime-manual-') as tmp:
        subprocess.run([soffice,'--headless','--convert-to','pdf','--outdir',tmp,str(module/'manual.html')],check=True,capture_output=True,text=True)
        generated=Path(tmp)/'manual.pdf'
        if not generated.exists():raise SystemExit('LibreOffice did not create the manual PDF.')
        shutil.copy2(generated,pdf)
(site/'manual.pdf').write_bytes(pdf.read_bytes())
