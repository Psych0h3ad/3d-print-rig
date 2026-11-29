"""Retain an unchanged historical Bowden report after fresh byte identity checks.
This is not a new geometry, motion, browser or native-clearance evaluation.
"""
import argparse,faulthandler,hashlib,io,json,os,re,shutil,sys,time,urllib.parse,urllib.request,zlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REPORT='docs/proofs/ender-bowden-6a646b3187ab.json'
IDENTITY='docs/proofs/ender-bowden-6a646b3187ab.identity.json'
REPORT_SHA='54c95c1c2f7591b92fd405aaad326d64b4a0ed569b7fb49b1bdf2f068239d827'
IDENTITY_SHA='86d534289b836eba810b5cce6587298f9a45a1e99e5f51173e220de35b346377'
COMMIT='6a646b3187abd64fb2f6e8ba29667e5bf9ce7b1e'
def digest(b):return hashlib.sha256(b).hexdigest()
def sealed(p,expected):
 b=Path(p).read_bytes()
 if digest(b)!=expected:raise ValueError('Retained proof body changed')
 return b

def verify_metadata(report,identity,spec,base):
 if (identity.get('schema')!='ender-bowden-retained-input-identity-v1' or identity.get('retained_from_public_commit')!=COMMIT or identity.get('report_sha256')!=REPORT_SHA):raise ValueError('Historical proof identity changed')
 if (report.get('schema')!='ender3-ptfe-shape-and-exported-surface-review-v1' or report.get('passed') is not True or report.get('findings')!=[] or report.get('native_solid_clearance_verified') is not False or report.get('browser_review') is not False):raise ValueError('Historical proof scope changed')
 if report.get('source_sha256')!=identity.get('source_sha256'):raise ValueError('Historical source identities changed')
 expected=digest(json.dumps({'spec':spec,'resolved_base_url':base},sort_keys=True,separators=(',',':')).encode())
 if expected!=identity.get('spec_sha256'):raise ValueError('Current Ender registration changed')
 names=['assembly_manifest.json','machine_profile.json','model.glb',*spec.get('additional_models',[])]
 if set(report.get('inputs',{}))!=set(names) or len(names)!=len(set(names)):raise ValueError('Historical input coverage changed')
 for name in names:
  pin=spec['files'][name];record=report['inputs'][name]
  if record!={'bytes':pin['bytes'],'sha256':pin['sha256'],'decoded_sha256':pin.get('decoded_sha256',pin['sha256'])}:raise ValueError('Current input pin changed: '+name)
 return names

def verify_sources(root,identity):
 pins=identity.get('dependency_sha256',{})
 if len(pins)!=27:raise ValueError('Historical dependency closure changed')
 for name,expected in pins.items():
  if (Path(name).is_absolute() or '..' in Path(name).parts or not name.startswith(('site/','scripts/')) or not re.fullmatch('[0-9a-f]{64}',expected)):raise ValueError('Unsafe historical dependency pin')
  if digest((Path(root)/name).read_bytes())!=expected:raise ValueError('Current execution dependency changed: '+name)
 if any(pins.get(n)!=h for n,h in identity['source_sha256'].items()):raise ValueError('Historical source/dependency bridge changed')
 return len(pins)

def verify_stream(stream,pin,deadline):
 raw_hash=hashlib.sha256();decoded_hash=hashlib.sha256();raw_count=decoded_count=0;small=[]
 gz=pin.get('encoding')=='gzip';decoder=zlib.decompressobj(31) if gz else None
 while True:
  if time.monotonic()>deadline:raise TimeoutError('Retained input identity deadline')
  block=stream.read(1024*1024)
  if not block:break
  raw_count+=len(block)
  if raw_count>pin['bytes']:raise ValueError('Current input exceeds exact stored size')
  raw_hash.update(block)
  if gz:
   pending=block
   while pending:
    out=decoder.decompress(pending,1024*1024);pending=decoder.unconsumed_tail;decoded_hash.update(out);decoded_count+=len(out)
    if decoded_count>pin['decoded_bytes']:raise ValueError('Current input exceeds exact decoded size')
  else:
   decoded_hash.update(block);decoded_count+=len(block)
   if pin['bytes']<1_000_000:small.append(block)
 if gz:
  out=decoder.flush();decoded_hash.update(out);decoded_count+=len(out)
  if not decoder.eof or decoder.unused_data:raise ValueError('Current gzip framing changed')
 if raw_count!=pin['bytes'] or raw_hash.hexdigest()!=pin['sha256']:raise ValueError('Current stored input checksum changed')
 if decoded_count!=pin.get('decoded_bytes',pin['bytes']) or decoded_hash.hexdigest()!=pin.get('decoded_sha256',pin['sha256']):raise ValueError('Current decoded input checksum changed')
 return b''.join(small)

def limit_memory():
 if os.name!='nt':
  import resource
  resource.setrlimit(resource.RLIMIT_AS,(512*1024*1024,512*1024*1024))
  return None
 import ctypes as C
 from ctypes import wintypes as W
 class Basic(C.Structure):
  _fields_=[('process_time',C.c_int64),('job_time',C.c_int64),('flags',W.DWORD),('min_ws',C.c_size_t),('max_ws',C.c_size_t),('active',W.DWORD),('affinity',C.c_size_t),('priority',W.DWORD),('scheduling',W.DWORD)]
 class IO(C.Structure):
  _fields_=[(n,C.c_uint64) for n in ['read_ops','write_ops','other_ops','read_bytes','write_bytes','other_bytes']]
 class Limits(C.Structure):
  _fields_=[('basic',Basic),('io',IO),('process_memory',C.c_size_t),('job_memory',C.c_size_t),('peak_process',C.c_size_t),('peak_job',C.c_size_t)]
 k=C.WinDLL('kernel32',use_last_error=True);k.CreateJobObjectW.argtypes=[C.c_void_p,W.LPCWSTR];k.CreateJobObjectW.restype=W.HANDLE
 k.SetInformationJobObject.argtypes=[W.HANDLE,C.c_int,C.c_void_p,W.DWORD];k.SetInformationJobObject.restype=W.BOOL;k.GetCurrentProcess.restype=W.HANDLE;k.AssignProcessToJobObject.argtypes=[W.HANDLE,W.HANDLE];k.AssignProcessToJobObject.restype=W.BOOL
 job=k.CreateJobObjectW(None,None);limits=Limits();limits.basic.flags=0x100|0x8;limits.basic.active=1;limits.process_memory=512*1024*1024
 if not job or not k.SetInformationJobObject(job,9,C.byref(limits),C.sizeof(limits)) or not k.AssignProcessToJobObject(job,k.GetCurrentProcess()):raise C.WinError(C.get_last_error())
 return job

def main(argv=None):
 faulthandler.enable();global _MEMORY_JOB;_MEMORY_JOB=limit_memory();p=argparse.ArgumentParser(description=__doc__);p.add_argument('--site',type=Path,required=True);p.add_argument('--report',type=Path,required=True);p.add_argument('--expected-contract-sha256',required=True);args=p.parse_args(argv)
 deadline=time.monotonic()+110
 contract_bytes=sealed(args.site/'APPROVED_DELIVERY.json',args.expected_contract_sha256)
 if digest((ROOT/'site/APPROVED_DELIVERY.json').read_bytes())!=args.expected_contract_sha256:raise ValueError('Current inventoried contract differs')
 contract=json.loads(contract_bytes);index_bytes=(args.site/'COMMUNITY_MACHINES_ASSETS.json').read_bytes();source_index=(ROOT/'site/COMMUNITY_MACHINES_ASSETS.json').read_bytes()
 rows=[r for r in json.loads((ROOT/'docs/SOURCE_INVENTORY.json').read_bytes())['files'] if r['path']=='site/COMMUNITY_MACHINES_ASSETS.json']
 if len(rows)!=1 or source_index!=index_bytes or digest(source_index.replace(b'\r\n',b'\n'))!=rows[0]['sha256']:raise ValueError('Current inventoried catalog bytes changed')
 index=json.loads(index_bytes);spec=index['machines']['ender3_stock_220'];base=spec.get('base_url',index.get('base_url'))
 proof_bytes=sealed(ROOT/REPORT,REPORT_SHA);identity=json.loads(sealed(ROOT/IDENTITY,IDENTITY_SHA));proof=json.loads(proof_bytes)
 names=verify_metadata(proof,identity,spec,base);code_count=verify_sources(ROOT,identity);profile=None
 for name in names:
  pin=spec['files'][name];url=urllib.parse.urljoin(base,pin['path'])
  if urllib.parse.urlsplit(url).scheme!='https':raise ValueError('Invalid current pinned source URL')
  req=urllib.request.Request(url,headers={'Accept-Encoding':'identity','User-Agent':'3D-Print-Rig-Retained-Identity'})
  with urllib.request.urlopen(req,timeout=10) as response:
   if response.url!=url or response.status!=200:raise ValueError('Current pinned source origin changed')
   decoded=verify_stream(response,pin,deadline)
  if name=='machine_profile.json':profile=json.loads(decoded)
 expected={n for n,c in profile['configurations'].items() if c.get('filament_path','bowden')=='bowden'}
 if {r['configuration'] for r in proof['rows']}!=expected or len(proof['rows'])!=len(expected) or any(r['passed'] is not True for r in proof['rows']):raise ValueError('Historical configuration coverage changed')
 args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_bytes(proof_bytes)
 print(json.dumps({'passed':True,'retained_from_public_commit':COMMIT,'retained_report_sha256':REPORT_SHA,'fresh_geometry_or_motion_evaluation':False,'fresh_input_byte_verification':len(names),'unchanged_execution_dependencies':code_count,'scope':identity['scope']}))
if __name__=='__main__':main()
