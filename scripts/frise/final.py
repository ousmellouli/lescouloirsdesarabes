exec(open('/tmp/tl/an.py').read().split("if __name__")[0])
import json
# records with race dedupe: keep only fastest Arab per (event,date,phase) among candidates, and re-check vs best before that race
ind2=[r for r in ind if sec(r[6]) is not None]
import re as _re
_src=open('/home/user/repo/src/app.html').read()
_REC=json.loads(_re.search(r'^const RECORDS = (\[.*?\]\]);',_src,_re.M).group(1))+json.loads(_re.search(r'^const RECORDS_PK_OLD=(\[.*?\]\]);',_src,_re.M).group(1))
_N={'FR':'Freestyle','BK':'Backstroke','BR':'Breaststroke','FL':'Butterfly','IM':'Medley'}
for x in _REC:
    if x[0]!='SC': continue
    mm=_re.match(r'(\d+)(\w\w)',x[2]); ev=("Men's " if x[1]=='M' else "Women's ")+mm.group(1)+'m '+_N[mm.group(2)]
    isw=x[8].startswith('Championnats du monde')
    if isw and any(r[3]==ev and r[6]==x[3] and r[2]==x[7] for r in ind2): continue
    ath=next((k for k,v in A.items() if (v[0]+' '+v[1]).lower()==x[4].lower()),None) or 'X'
    if ath=='X': A['X']=[x[4],'',x[1],x[6]]
    ath=int(ath) if ath!='X' else 'X'
    ind2.append([ath,x[6],x[7],ev,'Semifinals' if isw else 'Heats',None,x[3],'','','World Swimming Championships (25m)' if isw else 'REC',x[8],x[10]])

best={}; recs=collections.defaultdict(list)
from itertools import groupby
keyf=lambda r:(r[2],PO.get(r[4],0),r[3],r[9],r[10])
ind2.sort(key=keyf)
for k,g in groupby(ind2,key=keyf):
    g=list(g); f=min(g,key=lambda r:sec(r[6])); t=sec(f[6]); ev=f[3]; b=best.get(ev)
    if f[9]=='World Swimming Championships (25m)' and (b is None or t<b[0]-1e-9):
        recs[f[2][:4]].append({'ev':ev,'t':f[6],'who':(A[str(f[0])][0]+' '+A[str(f[0])][1].title()).strip(),'nat':f[1],'ph':f[4],'d':f[2],'prev':b[1] if b else None})
    if b is None or t<b[0]: best[ev]=(t,f[6])
W=[r for r in R if r[9]=='World Swimming Championships (25m)' and r[1] in ARAB]
out={}
for y in sorted(set(r[2][:4] for r in W)):
    if y<'2000': continue
    rows=[r for r in W if r[2][:4]==y]
    seen=set(); fin=[]; med=[]
    for r in sorted(rows,key=lambda r:r[2]):
        rel='Relay' in r[3]
        if r[4]!='Finals': continue
        lim=10 if y=='2026' else 8
        if r[5] is None or r[5]>lim: continue
        k=(r[2],r[3],r[1]) if rel else (r[0],r[3])
        if k in seen: continue
        seen.add(k)
        e={'ev':r[3],'rk':r[5],'t':r[6],'m':r[7],'nat':r[1],'who':(None if rel else A[str(r[0])][0]+' '+A[str(r[0])][1].title()),'d':r[2]}
        fin.append(e)
    out[y]={'nations':sorted(set(r[1] for r in rows)),'swimmers':len(set(r[0] for r in rows)),'fin':fin,'rec':recs.get(y,[])}
    print(y,len(out[y]['nations']),out[y]['swimmers'],'fin',len(fin),'med',sum(1 for f in fin if f['m']),'rec',len(out[y]['rec']))
json.dump(out,open('/tmp/tl/editions.json','w'),ensure_ascii=False,indent=0)
