"""Exercise the real HUD in desktop and iPhone WebKit. Run with Playwright installed."""
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[4]
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0),handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url=os.environ.get('ATLAS_TEST_URL', f'http://127.0.0.1:{server.server_port}/colonai-hud/westeros-atlas/')
with sync_playwright() as playwright:
    browser=playwright.webkit.launch()
    for mobile in [False,True]:
        ctx=browser.new_context(**(playwright.devices['iPhone 13'] if mobile else {'viewport':{'width':1440,'height':900}}),ignore_https_errors=True)
        page=ctx.new_page()
        page.set_default_timeout(12000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url,timeout=90000)
        page.wait_for_selector('.districtLabel:visible',timeout=90000)
        page.locator('#layer').select_option(label='Feudal hierarchy');page.locator('#reset').click()
        page.wait_for_function("document.querySelector('#clock').textContent.startsWith('H+00')")
        page.locator('#pause').click()
        page.wait_for_function("document.querySelector('#pause').textContent==='Resume'")
        page.locator('#settings').click()
        def register(tab,mod):
            page.locator('button[data-desk="'+('chronicle' if mod=='AION' else 'society')+'"]').click()
            page.locator('[data-mod="'+mod+'"]').click()
            page.locator('[data-tab="'+tab+'"]').click()
        for hour in range(1,17):
            page.locator('#step').click()
            page.wait_for_function("h=>document.getElementById('clock').textContent.startsWith('H+'+String(h).padStart(2,'0'))",arg=hour)
            if hour in (1,2,7,14):
                page.locator('button[data-desk=atlas]').click()
                expected='Eddard' if hour<2 else 'Robb'
                assert expected in page.locator('.pin').filter(has_text='Winterfell').inner_text()
                for tab in ['Social hierarchy','Dynasties','Succession']:
                    register(tab,'MOIRAI')
                    expect(page.locator('.authority')).to_contain_text(expected)
                register('Offices','MOIRAI')
                expect(page.locator('#records')).to_contain_text('Jon Arryn')
                for observer,claim in [('person.robb_stark','deceased' if hour>=7 else 'living'),('person.jon_snow','deceased' if hour>=14 else 'living'),('person.daenerys_targaryen','Unknown')]:
                    page.locator('#lens').select_option(observer)
                    expect(page.locator('.ruling h3')).to_have_text(claim)
                    page.locator('#inspector .close').click()
                page.locator('#lens').select_option('')
        register('Causal history','AION')
        assert 'The hereditary title passes to Robb Stark' in page.locator('#records').inner_text()
        page.locator('#history').select_option('0')
        page.locator('button[data-desk=atlas]').click()
        assert 'Eddard' in page.locator('.pin').filter(has_text='Winterfell').inner_text()
        assert 'H+16' in page.locator('#clock').inner_text()
        page.locator('#live').click()
        assert 'Robb' in page.locator('.pin').filter(has_text='Winterfell').inner_text()
        if mobile:page.set_viewport_size({'width':844,'height':390})
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        assert page.locator('canvas').evaluate("c=>c.getContext('webgl').getError()")==0
        page.reload();page.wait_for_selector('.districtLabel:visible');assert 'H+16' in page.locator('#clock').inner_text()
        page.locator('#layer').select_option(label='Feudal hierarchy')
        page.locator('#settings').click()
        page.locator('#cfg').select_option('opening');page.wait_for_function("document.getElementById('clock').textContent.startsWith('H+00')")
        page.locator('button[data-desk=atlas]').click()
        assert 'Eddard' in page.locator('.pin').filter(has_text='Winterfell').inner_text()
        page.locator('#cfg').select_option('succession')
        page.locator('#reset').click()
        page.wait_for_function("document.getElementById('clock').textContent.startsWith('H+00')")
        page.locator('#history').select_option('0')
        page.wait_for_function("document.getElementById('clock').textContent.startsWith('H+01')",timeout=12000)
        assert page.locator('#viewstate').inner_text().endswith('H+00')
        page.locator('#live').click()
        assert page.locator('#viewstate').inner_text().endswith('H+01')
        assert not errors,errors
        print('PASS', 'iPhone WebKit portrait and landscape' if mobile else 'desktop WebKit',flush=True)
        ctx.close()
server.shutdown()
