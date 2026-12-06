import json,gzip,collections,re
d=json.load(gzip.open('/tmp/lc/wa-all.json.gz')); A=d['ath']; RES=d['res']
ARAB=set('ALG BRN COM DJI EGY IRQ JOR KUW LBN LBA MTN MAR OMA PLE QAT KSA SOM SUD SYR TUN UAE YEM'.split())
isow=lambda r:r[0]=='OW' and (r[9]=='World Championships' or r[8].startswith('FINA World Open Water Swimming Championships'))
W=[(a,r) for a,rs in RES.items() for r in rs if isow(r) and r[7] in ARAB]
out={}
for y in sorted(set(r[11][:4] for _,r in W)):
    if y<'2000': continue
    rr=[(a,r) for a,r in W if r[11][:4]==y]
    seen=set(); top=[];allr=[]
    for a,r in sorted(rr,key=lambda z:z[1][11]):
        team='Team' in r[1] or 'Relay' in r[1] or 'Mixed' in r[1]
        k=(r[11],r[1],r[7]) if team else (a,r[1])
        if k in seen: continue
        seen.add(k)
        e={'ev':r[1],'rk':r[3],'t':r[5],'m':r[4],'nat':r[7],'who':None if team else A[a][0]+' '+A[a][1].title(),'d':r[11],'ph':r[2]}
        allr.append(e)
        if r[3] and r[3]<=8: top.append(e)
    out[y]={'city':rr[0][1][10],'comp':rr[0][1][8],'nations':sorted(set(r[7] for _,r in rr)),'swimmers':len(set(a for a,_ in rr)),'top':top,'all':allr}
    print(y,out[y]['city'],len(out[y]['nations']),out[y]['nations'],out[y]['swimmers'],'top8',len(top),'med',sum(1 for f in top if f['m']))
    for e in allr: print('    ',e['rk'],e['m'],e['ev'],e['t'],e['who'],e['nat'],e['ph'])
json.dump(out,open('/tmp/lc/ow-editions.json','w'),ensure_ascii=False,indent=0)
