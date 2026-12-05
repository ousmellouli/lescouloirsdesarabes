import json,gzip,collections,re
from itertools import groupby
d=json.load(gzip.open('/tmp/lc/wa-all.json.gz')); A=d['ath']; RES=d['res']
ARAB=set('ALG BRN COM DJI EGY IRQ JOR KUW LBN LBA MTN MAR OMA PLE QAT KSA SOM SUD SYR TUN UAE YEM'.split())
def sec(t):
    if not t: return None
    p=t.split(':')
    try: return float(p[0])*60+float(p[1]) if len(p)>1 else float(p[0])
    except: return None
SCRX=re.compile(r'25 ?m|short ?course|\(SC\)|\bSC\b|petit bassin',re.I)
def is_lc(r):
    code,disc,ph,rk,med,t,rt,nat,comp,ct,city,date=r
    if code!='SW': return False
    if ct in('World Swimming Championships (25m)','International Swimming League','Champions Swim Series'): return False
    if ct=='Swimming World Cup' and date<'2023': return False
    if SCRX.search(comp): return False
    return True
WC=lambda r: r[9]=='World Championships' and r[0]=='SW'
src=open('/home/user/repo/src/app.html').read()
REC=json.loads(re.search(r'^const RECORDS = (\[.*?\]\]);',src,re.M).group(1))
_N={'FR':'Freestyle','BK':'Backstroke','BR':'Breaststroke','FL':'Butterfly','IM':'Medley'}
def evname(g,c):
    m=re.match(r'(\d+)(\w\w)',c); return ("Men's " if g=='M' else "Women's ")+m.group(1)+'m '+_N[m.group(2)]
CUR={evname(x[1],x[2]):(sec(x[3]),x) for x in REC if x[0]=='LC'}
rows=[]
for aid,rs in RES.items():
    a=A.get(aid)
    for r in rs:
        if r[7] not in ARAB or not is_lc(r): continue
        if 'Relay' in r[1] or 'Mixed' in r[1]: continue
        t=sec(r[5])
        if t is None: continue
        c=CUR.get(r[1])
        if c and t<c[0]-1e-6: continue   # faster than current Arab LC record => not LC
        if r[11]: rows.append((aid,r,t))
# seed current records dated outside WA data
for ev,(t,x) in CUR.items():
    if not any(r[1]==ev and abs(tt-t)<1e-6 and r[11]==x[7] for _,r,tt in rows):
        rows.append(('X',['SW',ev,'Finals',None,'',x[3],'',x[6],x[8],'World Championships' if x[8].startswith('Championnats du monde') else 'REC',x[10],x[7]],t))
        A['X:'+x[4]]=[x[4],'','',x[6]]
PO={'Heats':0,'Swim-off':1,'Semifinals':2,'Finals':3}
keyf=lambda z:(z[1][11] or '',PO.get(z[1][2],0),z[1][1],z[1][8])
rows.sort(key=keyf)
best={}; recs=collections.defaultdict(list)
for k,g in groupby(rows,key=keyf):
    g=list(g); f=min(g,key=lambda z:z[2]); aid,r,t=f; ev=r[1]; b=best.get(ev)
    if WC(r) and (b is None or t<b[0]-1e-9):
        who=(A[aid][0]+' '+A[aid][1].title()) if aid in A else 'X'
        recs[r[11][:4]].append({'ev':ev,'t':r[5],'who':who,'nat':r[7],'ph':r[2],'d':r[11],'prev':b[1] if b else None})
    if b is None or t<b[0]: best[ev]=(t,r[5])
out={}
W=[(aid,r) for aid,rs in RES.items() for r in rs if WC(r) and r[7] in ARAB]
for y in sorted(set(r[11][:4] for _,r in W)):
    if y<'2000': continue
    rr=[(a,r) for a,r in W if r[11][:4]==y]
    seen=set(); fin=[]
    for a,r in sorted(rr,key=lambda z:z[1][11]):
        rel='Relay' in r[1]
        if r[2]!='Finals' or r[3] is None or r[3]>8: continue
        k=(r[11],r[1],r[7]) if rel else (a,r[1])
        if k in seen: continue
        seen.add(k)
        fin.append({'ev':r[1],'rk':r[3],'t':r[5],'m':r[4],'nat':r[7],'who':None if rel else A[a][0]+' '+A[a][1].title(),'d':r[11]})
    out[y]={'nations':sorted(set(r[7] for _,r in rr)),'swimmers':len(set(a for a,_ in rr)),'fin':fin,'rec':recs.get(y,[])}
    print(y,len(out[y]['nations']),out[y]['swimmers'],'fin',len(fin),'med',sum(1 for f in fin if f['m']),'rec',len(out[y]['rec']))
json.dump(out,open('/tmp/lc/lc-editions.json','w'),ensure_ascii=False,indent=0)
