# statischer Server + nachgebautes GitHub (Port 8901 App, 8902 API)
import http.server,json,base64,hashlib,threading,sys
from urllib.parse import unquote,urlparse
R={}; B={}; LOG=[]; OPT={'privat':True}
def sha(t): return hashlib.sha1(b'blob %d\0'%len(t)+t).hexdigest()
def setze(p,t): s=sha(t);B[s]=t;R[p]=s;return s
class A(http.server.BaseHTTPRequestHandler):
  protocol_version='HTTP/1.1'
  def log_message(s,*a):pass
  def out(s,c,o):
    b=json.dumps(o).encode();s.send_response(c)
    for k,v in {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Accept, Content-Type','Access-Control-Allow-Methods':'GET,PUT','Content-Type':'application/json','Content-Length':str(len(b)),'Cache-Control':'private, max-age=60'}.items(): s.send_header(k,v)
    s.end_headers();s.wfile.write(b)
  def do_OPTIONS(s): s.out(200,{})
  def ok(s):
    a=s.headers.get('Authorization','')
    if a!='Bearer gut': s.out(401,{}); return False
    return True
  def do_GET(s):
    p=unquote(urlparse(s.path).path)
    if p=='/_r': return s.out(200,{k:B[v].decode(errors='replace') for k,v in R.items()})
    if not s.ok(): return
    q=p.replace('/repos/Carved94/BrewBox-Daten','',1)
    if q=='': return s.out(200,{'private':OPT['privat']})
    if q=='/git/trees/main': return s.out(200,{'truncated':False,'tree':[{'path':k,'type':'blob','sha':v} for k,v in R.items()]})
    if q.startswith('/git/blobs/'): return s.out(200,{'content':base64.encodebytes(B[q[11:]]).decode()})
    s.out(404,{})
  def do_PUT(s):
    d=json.loads(s.rfile.read(int(s.headers['Content-Length'])));p=unquote(urlparse(s.path).path)
    if p=='/_set': 
      if d['t'] is None: R.pop(d['p'],None)
      else: setze(d['p'],d['t'].encode())
      return s.out(200,{})
    if p=='/_opt': OPT.update(d); return s.out(200,{})
    if not s.ok(): return
    k=p.split('/contents/')[1];alt=R.get(k)
    if alt and not d.get('sha'): return s.out(422,{})
    if alt!=d.get('sha'): return s.out(409,{})
    s.out(200,{'content':{'sha':setze(k,base64.b64decode(d['content']))}})
class S(http.server.SimpleHTTPRequestHandler):
  def __init__(s,*a,**k): super().__init__(*a,directory=sys.argv[1],**k)
  def log_message(s,*a):pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8902),A).serve_forever,daemon=True).start()
http.server.ThreadingHTTPServer(('127.0.0.1',8901),S).serve_forever()
