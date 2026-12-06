import json,re
lc=json.load(open('/tmp/lc/lc-editions.json')); ow=json.load(open('/tmp/lc/ow-editions.json'))
FIX={'Mohamed El Znaty':'Mohamed Zanaty','Mohamed Monir El Zanaty':'Mohamed Zanaty','Ahmed Akaram':'Ahmed Akram','Abdalla Youssef Nasr':'Abdalla Nasr',
'Mohamed Khaled Mohamed Hussein':'Mohamed Khaled Hussein','Ahmed Hafnaoui':'Ahmed Ayoub Hafnaoui','Youssef Hossameldeen Khalil Hossameldeen':'Youssef Hossameldeen',
'Abdulla Ali Hatim Ali Murad Albalooshi':'Abdulla Albalooshi','Mubarak Mohamed Salem Yousif M Al Besher':'Mubarak Al Besher','Ahmed Adam Abdelrahman Adam':'Ahmed Adam',
'Mohammed Nasib Saayid Al-Habsi':'Mohammed Al-Habsi','Zagrani Mohamed Amine':'Mohamed Amine Zagrani','Mathieu Mathy Ben Rahou':'Mathieu Ben Rahou',
'Sabria Faiza Dahane':'Sabria Dahane','Souad Nefissa Cherouati':'Souad Cherouati','Mhd Naeem Masri':'Mohamed Naeem Masri','Mohammed Abdel Hamidsrror':'Mohamed Abdelhamid Serour',
'Abdel Rahman Al Kaaki':'Abdel Rahman Kaaki','Mazen Mohamed Aziz':'Mazen Aziz','Jamal Khamis Al Suwaidi':'Jamal Al Suwaidi','Mohammed Jassim Alghareeb':'Mohammed Alghareeb',
'Islam Mohsen Abdelkawy':'Islam Abdelkawy','Merna Mohamed Amin Ahmed':'Merna Amin','Khalid Al-Kulaibi':'Khalid Al-Kulaibi'}
nm=lambda s: FIX.get(s,s) if s else ''
ST={'Freestyle':'FR','Backstroke':'BK','Breaststroke':'BR','Butterfly':'FL','Medley':'IM'}
def code(ev):
    m=re.match(r"(Men|Women)'s (\d+)m (\w+)$",ev)
    if m: return m[1][0].replace('W','W')+m[2]+ST[m[3]]
    m=re.match(r"(Men|Women)'s (\d+)km$",ev)
    if m: return ('M' if m[1]=='Men' else 'W')+m[2]+'OW'
    if 'Knockout' in ev: return 'M3KO' if ev.startswith('Men') else 'W3KO'
    if 'Mixed' in ev: return 'XTOW'
    raise Exception(ev)
PH={'Heats':'S','Semifinals':'D','Finals':'F','Swim-off':'S'}
LCI={2001:(9,"Fukuoka","JPN","16–29 juillet"),2003:(10,"Barcelone","ESP","12–27 juillet"),2005:(11,"Montréal","CAN","16–31 juillet"),2007:(12,"Melbourne","AUS","17 mars–1er avril"),
2009:(13,"Rome","ITA","17 juillet–2 août"),2011:(14,"Shanghai","CHN","16–31 juillet"),2013:(15,"Barcelone","ESP","19 juillet–4 août"),2015:(16,"Kazan","RUS","24 juillet–9 août"),
2017:(17,"Budapest","HUN","14–30 juillet"),2019:(18,"Gwangju","KOR","12–28 juillet"),2022:(19,"Budapest","HUN","18 juin–3 juillet"),2023:(20,"Fukuoka","JPN","14–30 juillet"),
2024:(21,"Doha","QAT","2–18 février"),2025:(22,"Singapour","SGP","11 juillet–3 août")}
L=[]
for y,(n,city,host,dates) in LCI.items():
    e=lc[str(y)]
    recs=[[code(r['ev']),r['t'],nm(r['who']),r['nat'],PH[r['ph']],r['d'][5:]] for r in e['rec']]
    fins=[[code(f['ev']),f['rk'],f['t'],f['m'],nm(f['who']),f['nat'],f['d'][5:]] for f in e['fin']]
    L.append([y,n,city,host,dates,len(e['nations']),e['swimmers'],recs,fins])
OWI={2000:("E","Honolulu","USA","octobre–novembre"),2001:("C","Fukuoka","JPN","juillet"),2002:("E","Charm el-Cheikh","EGY","septembre"),2003:("C","Barcelone","ESP","juillet"),
2004:("E","Dubaï","UAE","novembre–décembre"),2005:("C","Montréal","CAN","juillet"),2006:("E","Naples","ITA","août–septembre"),2007:("C","Melbourne","AUS","mars"),
2008:("E","Séville","ESP","mai"),2009:("C","Rome","ITA","juillet"),2010:("E","Roberval","CAN","juillet"),2011:("C","Shanghai","CHN","juillet"),2013:("C","Barcelone","ESP","juillet"),
2015:("C","Kazan","RUS","juillet–août"),2017:("C","Budapest","HUN","juillet"),2019:("C","Gwangju","KOR","juillet"),2022:("C","Budapest","HUN","juin"),2023:("C","Fukuoka","JPN","juillet"),
2024:("C","Doha","QAT","février"),2025:("C","Singapour","SGP","juillet")}
O=[]
for y,(k,city,host,dates) in OWI.items():
    e=ow.get(str(y),{'nations':[],'swimmers':0,'all':[]})
    if y==2022: e={'nations':['SUD'],'swimmers':1,'all':[{'ev':"Men's 5km",'rk':None,'t':'','m':'','who':'Yousif Ibrahim','nat':'SUD','d':'2022-06-29'}]}
    res=[[code(r['ev']),r['rk'] or 0,r['t'],r['m'],nm(r['who']),r['nat'],r['d'][5:]] for r in e['all']]
    res.sort(key=lambda r:(r[1] or 999))
    O.append([y,k,city,host,dates,len(e['nations']),e['swimmers'],res])
js=lambda v: json.dumps(v,ensure_ascii=False,separators=(',',':'))
open('/tmp/lc/data.js','w').write('const TL50='+js(L)+';\nconst TLOW='+js(O)+';\n')
for e in L: print(e[0],len(e[7]),len(e[8]),sum(1 for f in e[8] if f[3]))
for e in O: print(e[0],e[5],e[6],sum(1 for r in e[7] if r[1] and r[1]<=8),sum(1 for r in e[7] if r[3]))
