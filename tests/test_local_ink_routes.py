"""HTTP isolation: local export requests cannot reach the original ink/printer controller."""
import http.client
import json
from pathlib import Path
import sys
import threading
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import bridge


class Forbidden:
    def __getattr__(self, name):
        raise AssertionError('Local export touched the original ink controller: ' + name)


class LocalFixture:
    def __init__(self): self.calls = []
    def capabilities(self): self.calls.append('capabilities'); return {'ready': True, 'printerCommandsSent': 0}
    def create(self, body): self.calls.append(('create', body)); return {'id': 'a'*32, 'status': 'queued'}
    def status(self, ident): self.calls.append(('status', ident)); return {'id': ident, 'status': 'done'}
    def result(self, ident): self.calls.append(('result', ident)); return {'verified': True, 'printerCommandsSent': 0}
    def cancel(self, ident): self.calls.append(('cancel', ident)); return {'id': ident, 'status': 'cancelled'}


class LocalRouteTests(unittest.TestCase):
    def setUp(self):
        self.server = bridge.LocalServer(('127.0.0.1', 0), bridge.Handler)
        self.server.token = 'a'*64
        self.server.ink = Forbidden()
        self.server.local_ink_export = LocalFixture()
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown(); self.server.server_close(); self.thread.join()

    def req(self, method, path, body=None, token=True, host=None):
        conn = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=3)
        headers={'X-EPC-Token': self.server.token if token else 'bad', 'Content-Type':'application/json'}
        if host: headers['Host']=host
        try:
            conn.request(method, path, json.dumps(body) if body is not None else None, headers)
            response=conn.getresponse(); return response.status, json.loads(response.read())
        finally: conn.close()

    def test_export_routes_are_authenticated_and_do_not_touch_host(self):
        prefix='/ink/local-export'; ident='a'*32
        cases=[('GET',prefix+'/capabilities',None),('POST',prefix+'/jobs',{'kind':'cmyk-30-cells'}),
               ('GET',prefix+'/jobs/'+ident,None),('GET',prefix+'/jobs/'+ident+'/result',None),
               ('POST',prefix+'/jobs/'+ident+'/cancel',{})]
        for method,path,body in cases:
            self.assertEqual(self.req(method,path,body,False)[0],403)
            self.assertEqual(self.req(method,path,body,host='evil.example')[0],403)
        self.assertEqual(self.server.local_ink_export.calls,[])
        for method,path,body in cases: self.assertEqual(self.req(method,path,body)[0],200)
        self.assertEqual(len(self.server.local_ink_export.calls),5)
        self.assertEqual(self.req('POST',prefix+'/jobs/'+ident+'/cancel',{'path':'C:/anything'})[0],400)


if __name__ == '__main__': unittest.main()
