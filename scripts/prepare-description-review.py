"""Prepare private page-grouped review tasks from existing text, never OCR or verify automatically."""
import argparse,hashlib,json,re
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('--pages',required=True)
parser.add_argument('--runtime',required=True)
parser.add_argument('--output',required=True)
args=parser.parse_args()
pages={int(page):text for page,text in json.loads(Path(args.pages).read_text(encoding='utf-8-sig'))}
runtime=json.loads(Path(args.runtime).read_text(encoding='utf-8-sig'))['tables']
references=runtime['src/data/helianaSrd51Items.json']
normalize=lambda text:re.sub(r'[^a-z0-9]+','',text.lower())
groups={}
for item_id,reference in references.items():
 page=reference['page'];name=reference['name'];key=(page,name)
 group=groups.setdefault(key,{'source':'srd-5.1','edition':'2014','page':page,'heading':name,'itemIds':[],'status':'awaiting-source-review','issues':[]})
 group['itemIds'].append(item_id)
 if reference.get('family'):group['issues'].append({'itemId':item_id,'field':'variant','reason':'Family reference: individual variant mechanics must be resolved separately.'})
for (page,name),group in groups.items():
 text=pages.get(page)
 if text is None:group['issues'].append({'field':'sourceText','reason':'Referenced page missing from saved text index.'});continue
 group['textSha256']=hashlib.sha256(text.encode('utf-8')).hexdigest()
 if normalize(name) not in normalize(text):group['issues'].append({'field':'heading','reason':'Exact normalized heading not found; inspect source layout and spelling.'})
 group['sourceTextAvailable']=True
 group['issues'].append({'field':'description','reason':'Two-column text order, continuation pages, numeric effects and publication eligibility require review; heading match is not verification.'})
output={'schemaVersion':1,'scope':'Private review queue, not playable or source-confirmed descriptions','referenceCount':len(references),'uniqueEntries':len(groups),'pages':len({page for page,name in groups}),'entries':sorted(groups.values(),key=lambda row:(row['page'],row['heading']))}
Path(args.output).write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({key:output[key] for key in ['referenceCount','uniqueEntries','pages']}))
