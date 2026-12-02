"""Writes the large real PDF used by the source-intelligence tests, and the ground truth it was made from.
   usage: PYTHONPATH=<dir with reportlab> python3 services/api/scripts/make-large-pdf.py
   150 pages: 25 tables of figures, 40 bar charts with their values printed on the bars, prose pages, one exact paragraph (page 12) and one deep fact (page 140).
   The outputs (src/sources/fixtures/large-report.pdf and .truth.json) are committed; rerun only to change them."""
import json, os, random
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, FrameBreak
from reportlab.graphics.shapes import Drawing, String
from reportlab.graphics.charts.barcharts import VerticalBarChart

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'sources', 'fixtures'); os.makedirs(OUT, exist_ok=True)
rnd = random.Random(20261202)
st = getSampleStyleSheet()
PAGES = 150
TABLE_PAGES = [6 + 5 * k for k in range(25)]            # 6, 11, ..., 126
CHART_PAGES = [p for p in range(7, PAGES) if (p - 7) % 3 == 0 and p not in TABLE_PAGES and p not in (12, 140)][:40]
VERBATIM = 'The board approved a three-year plan to open 48 new stores across Gujarat and Maharashtra, funded entirely from internal accruals, with a hard cap on borrowing of 250 crore.'
DEEP = 'The Zorvex retail division opened 3,417 new stores in fiscal 2025, the highest number in its history.'
REGIONS = ['North', 'South', 'East', 'West', 'Central', 'Islands']
truth = {'pages': PAGES, 'tables': [], 'charts': [], 'verbatim': {'page': 12, 'text': VERBATIM}, 'deep': {'page': 140, 'text': DEEP}}
story = []
def prose(n):
    return Paragraph(f'Page {n} discusses general operating conditions, customers and operations in some detail. ' * 6, st['BodyText'])
page_of = {}
for p in range(1, PAGES + 1):
    if p == 1:
        story += [Paragraph('Zorvex Group integrated annual report', st['Title']), prose(p)]
    elif p == 12:
        story += [Paragraph('Board decisions', st['Heading2']), Paragraph(VERBATIM, st['BodyText'])]
    elif p == 140:
        story += [Paragraph('Retail performance', st['Heading2']), Paragraph(DEEP, st['BodyText']), prose(p)]
    elif p in TABLE_PAGES:
        k = TABLE_PAGES.index(p) + 1
        title = f'Table {k}: Regional results, segment {k}'
        header = ['Region', 'FY2024', 'FY2025', 'Change']
        rows = []
        for r in REGIONS[: 4 + (k % 3)]:
            a = round(rnd.uniform(80, 900), 2); b = round(a * rnd.uniform(0.9, 1.3), 2)
            rows.append([r, f'{a:,.2f}', f'{b:,.2f}', f'{(b / a - 1) * 100:.1f}%'])
        t = Table([header] + rows); t.setStyle(TableStyle([('ALIGN', (1, 0), (-1, -1), 'RIGHT'), ('GRID', (0, 0), (-1, -1), 0.4, colors.grey), ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey)]))
        story += [Paragraph(title, st['Heading2']), t, Spacer(1, 10), prose(p)]
        truth['tables'].append({'page': p, 'title': title, 'header': header, 'rows': rows})
    elif p in CHART_PAGES:
        k = CHART_PAGES.index(p) + 1
        labels = ['2021', '2022', '2023', '2024', '2025']
        vals = [round(rnd.uniform(50, 400), 1) for _ in labels]
        d = Drawing(420, 230); c = VerticalBarChart(); c.x = 40; c.y = 30; c.width = 340; c.height = 150
        c.data = [vals]; c.categoryAxis.categoryNames = labels; c.barLabelFormat = '%s'; c.barLabels.nudge = 8; c.valueAxis.valueMin = 0; c.valueAxis.valueMax = 450
        d.add(c); d.add(String(40, 205, f'Figure {k}: Segment {k} revenue (INR crore)', fontSize=11))
        story += [d, Paragraph(f'Figure {k}. Segment {k} revenue by year.', st['BodyText'])]
        truth['charts'].append({'page': p, 'title': f'Figure {k}: Segment {k} revenue (INR crore)', 'labels': labels, 'values': vals})
    else:
        story += [Paragraph(f'Section {p}', st['Heading2']), prose(p)]
    if p < PAGES: story.append(PageBreak())
SimpleDocTemplate(os.path.join(OUT, 'large-report.pdf'), pagesize=A4, title='Zorvex integrated annual report').build(story)
json.dump(truth, open(os.path.join(OUT, 'large-report.truth.json'), 'w'), indent=1, ensure_ascii=False)
print('tables', len(truth['tables']), 'charts', len(truth['charts']))
