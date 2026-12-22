import re,json,sys,pathlib
src,types,harm,mask,dest=sys.argv[1:]
s=pathlib.Path(src).read_text()
for key,file in [('EXTENDED',types),('HARM_MODEL',harm),('MASK_MODEL',mask)]:
 if file=='-':continue
 data=json.load(open(file))
 if key=='EXTENDED':data=list(data.items())
 s,n=re.subn('^const '+key+'=.*$', 'const '+key+'='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';',s,flags=re.M)
 assert n==1
pathlib.Path(dest).write_text(s)
