"""Test persistence and serialization against WebKit's native IndexedDB."""
from pathlib import Path
import functools
import http.server
import threading
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[4]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    browser=p.webkit.launch()
    ctx=browser.new_context()
    a,b=ctx.new_page(),ctx.new_page()
    for page in [a,b]:
        page.goto(f'http://127.0.0.1:{server.server_port}/colonai-hud/westeros-atlas/ark/README.md')
        page.evaluate("""async()=>{const {openClock}=await import('./clock.mjs');window.clock=await openClock([{id:'test',duration:16}],(id,h)=>Array.from({length:h+1},(_,i)=>({id:'event.'+i,hour:i,seq:0,module:'AION'})))}""")
    a.evaluate("clock('test','restart',10000)")
    a.evaluate("clock('test','toggle',10000)")
    a.evaluate("window.pending=clock('test','step',12000);void 0")
    b.evaluate("clock('test','step',12000)")
    a.evaluate('pending')
    for page in [a,b]:
        assert page.evaluate("clock('test','read',14000)")['hour']==2
    b.evaluate("clock('test','toggle',15000)")
    assert a.evaluate("clock('test','read',25000)")['hour']==4
    receipts=a.evaluate("""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('evermoot.westeros.clock.v2',2);q.onsuccess=()=>r(q.result)});return new Promise(r=>{const q=db.transaction('receipts').objectStore('receipts').getAll();q.onsuccess=()=>r(q.result)})}""")
    assert sorted(e['id'] if 'id' in e else e['event'] for e in receipts)==['event.'+str(i) for i in range(5)]
    browser.close()
server.shutdown()
print('PASS · two-tab transactions, consecutive reads, catch-up and receipt deduplication')
