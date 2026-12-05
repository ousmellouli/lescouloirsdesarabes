import json,collections
d=json.load(open('/tmp/tl/sc.json')); A=d['ath']; R=d['rows']
ARAB={'TUN','EGY','ALG','MAR','KSA','KUW','QAT','UAE','BRN','JOR','LBN','PLE','SUD','SYR','OMA','IRQ','YEM','DJI','COM','MTN','SOM','LBA'}
def sec(t):
    if not t: return None
    p=t.split(':'); 
    try: return float(p[0])*60+float(p[1]) if len(p)>1 else float(p[0])
    except: return None
yrs=collections.Counter(r[2][:4] for r in R if r[9]!='World Swimming Championships (25m)')
print(sorted(yrs.items()))
ph=collections.Counter((r[4]) for r in R if r[9]=='World Swimming Championships (25m)'); print(ph)
PO={'Heats':0,'Swim-off':1,'Semifinals':2,'Finals':3}
ind=[r for r in R if r[1] in ARAB and r[6] and 'Relay' not in r[3] and 'Mixed' not in r[3]]
ind.sort(key=lambda r:(r[2],PO.get(r[4],0)))
best={}; cand=collections.defaultdict(list)
for r in ind:
    g=A[str(r[0])][2]; k=r[3]; t=sec(r[6])
    if t is None: continue
    b=best.get(k)
    if r[9]=='World Swimming Championships (25m)':
        if b is None or t<b[0]-1e-9:
            cand[r[2][:4]].append((k,r[6],A[str(r[0])][0]+' '+A[str(r[0])][1],r[1],r[4],r[2],r[8], (b[1],b[2],b[3]) if b else None))
    if b is None or t<b[0]: best[k]=(t,r[6],r[2],A[str(r[0])][1]+' '+r[10][:30])
if __name__=='__main__':
  for y in sorted(cand):
    print('==',y,len(cand[y]))
    for c in cand[y]: print('  ',c)
