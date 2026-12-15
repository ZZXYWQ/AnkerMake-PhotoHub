"""Run the packaged local export on Windows with no developer tools on PATH."""
import ctypes as C
from ctypes import wintypes as W
import http.client
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import time

stage=Path(os.environ['PH_STAGE_ROOT']).resolve()
work=Path(os.environ['PH_TEST_ROOT']).resolve()/('local-ink-frozen-'+secrets.token_hex(4))
work.mkdir(parents=True,exist_ok=False)
token=secrets.token_hex(32)
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
config=work/'config.private.json'
config.write_text(json.dumps({'token':token,'port':port,'inkBackend':'editor','dataRoot':str(work/'data'),
    'hostExecutable':str(Path(os.environ['LOCALAPPDATA'])/'eufyMake Studio/eufymake studio.exe')}))
env=dict(os.environ)
system=Path(os.environ['SystemRoot'])
env['PATH']=os.pathsep.join(str(system/p) for p in ('System32','','System32/WindowsPowerShell/v1.0'))
for key in ('PYTHONHOME','PYTHONPATH','VIRTUAL_ENV','CONDA_PREFIX','NODE_PATH','NODE_OPTIONS'):
    env.pop(key,None)
(work/'temp').mkdir();env['TEMP']=env['TMP']=str(work/'temp')

# Kill only this test's process family on cleanup, including the onefile child.
class Basic(C.Structure):
    _fields_=[('processTime',C.c_longlong),('jobTime',C.c_longlong),('flags',W.DWORD),
              ('minWorking',C.c_size_t),('maxWorking',C.c_size_t),('active',W.DWORD),
              ('affinity',C.c_size_t),('priority',W.DWORD),('scheduling',W.DWORD)]
class IO(C.Structure):
    _fields_=[(n,C.c_ulonglong) for n in ('readOps','writeOps','otherOps','readBytes','writeBytes','otherBytes')]
class Limit(C.Structure):
    _fields_=[('basic',Basic),('io',IO),('processMem',C.c_size_t),('jobMem',C.c_size_t),
              ('peakProcess',C.c_size_t),('peakJob',C.c_size_t)]
k=C.WinDLL('kernel32',use_last_error=True)
k.CreateJobObjectW.argtypes=[C.c_void_p,W.LPCWSTR];k.CreateJobObjectW.restype=W.HANDLE
k.SetInformationJobObject.argtypes=[W.HANDLE,C.c_int,C.c_void_p,W.DWORD]
k.AssignProcessToJobObject.argtypes=[W.HANDLE,W.HANDLE]
k.CloseHandle.argtypes=[W.HANDLE]
job=k.CreateJobObjectW(None,None)
if not job:raise C.WinError(C.get_last_error())
limit=Limit();limit.basic.flags=0x2000
if not k.SetInformationJobObject(job,9,C.byref(limit),C.sizeof(limit)):raise C.WinError(C.get_last_error())
p=None
def req(method,path,body=None,authorized=True):
    conn=http.client.HTTPConnection('127.0.0.1',port,timeout=8)
    try:
        conn.request(method,path,None if body is None else json.dumps(body),
            {'X-EPC-Token':token if authorized else 'bad','Content-Type':'application/json'})
        r=conn.getresponse();raw=r.read();return r.status,json.loads(raw)
    finally:conn.close()
try:
    p=subprocess.Popen([str(stage/'bridge.exe'),'--headless-test','--config',str(config)],
        cwd=stage,env=env,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW)
    if not k.AssignProcessToJobObject(job,W.HANDLE(int(p._handle))):
        p.kill();raise C.WinError(C.get_last_error())
    deadline=time.monotonic()+30
    while True:
        try:
            code,health=req('GET','/health');break
        except OSError:
            if p.poll() is not None or time.monotonic()>deadline:raise
            time.sleep(.1)
    assert code==200 and health['buildVersion']=='0.8.8.15'
    assert health['inkBackend']=='editor'
    assert req('GET','/ink/status')[1]['ready'] is False
    assert req('POST','/ink/policy/arm',{'enabled':True})[0]==409
    assert req('GET','/ink/local-export/capabilities',authorized=False)[0]==403
    code,cap=req('GET','/ink/local-export/capabilities');assert code==200 and cap['ready'],cap
    assert req('POST','/ink/local-export/jobs',{'kind':'cmyk-30-cells','recipe':{}})[0]==400
    code,value=req('POST','/ink/local-export/jobs',{'kind':'cmyk-30-cells'});assert code==200,value
    ident=value['id'];deadline=time.monotonic()+30
    while value['status'] in ('queued','running'):
        if time.monotonic()>deadline:raise AssertionError('Frozen local job timed out')
        time.sleep(.1);code,value=req('GET','/ink/local-export/jobs/'+ident);assert code==200
    assert value['status']=='done' and value['verified'],value
    code,result=req('GET','/ink/local-export/jobs/'+ident+'/result')
    assert code==200 and result['verified'] and result['printerCommandsSent']==0
    assert result['productionTransportVerified'] is False
    report={'passed':True,'buildVersion':health['buildVersion'],'cleanRuntimePath':True,
        'headless':True,'outputFolder':result['outputFolder'],'fileCount':len(result['files']),
        'auditSummary':result['auditSummary'],'printerCommandsSent':0,'physicalPrintDispatched':False}
    (work/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(report,ensure_ascii=False,indent=2))
finally:
    k.CloseHandle(job)
    if p is not None:p.wait(timeout=10)
