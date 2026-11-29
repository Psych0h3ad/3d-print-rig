import copy,gzip,hashlib,io,json,tempfile,time,unittest
from pathlib import Path
from check_ender_bowden_retention import ROOT,REPORT,IDENTITY,REPORT_SHA,IDENTITY_SHA,sealed,verify_metadata,verify_sources,verify_stream
class RetainedBowdenIdentity(unittest.TestCase):
 def test_sealed_public_proof_and_execution_closure(self):
  body=sealed(ROOT/REPORT,REPORT_SHA);identity=json.loads(sealed(ROOT/IDENTITY,IDENTITY_SHA));self.assertEqual(verify_sources(ROOT,identity),27)
  self.assertTrue(json.loads(body)['passed'])
  with self.assertRaises(ValueError):sealed(ROOT/REPORT,'0'*64)
  broken=copy.deepcopy(identity);name=next(iter(broken['dependency_sha256']));broken['dependency_sha256'][name]='0'*64
  with self.assertRaises(ValueError):verify_sources(ROOT,broken)
 def test_report_and_current_spec_admission(self):
  report={'schema':'ender3-ptfe-shape-and-exported-surface-review-v1','passed':True,'findings':[],'native_solid_clearance_verified':False,'browser_review':False,'source_sha256':{'code':'a'},'inputs':{}}
  spec={'files':{n:{'bytes':1,'sha256':'a'} for n in ['assembly_manifest.json','machine_profile.json','model.glb']}}
  for n in spec['files']:report['inputs'][n]={'bytes':1,'sha256':'a','decoded_sha256':'a'}
  identity={'schema':'ender-bowden-retained-input-identity-v1','retained_from_public_commit':'6a646b3187abd64fb2f6e8ba29667e5bf9ce7b1e','report_sha256':REPORT_SHA,'source_sha256':{'code':'a'},'spec_sha256':hashlib.sha256(json.dumps({'spec':spec,'resolved_base_url':'https://example.invalid/'},sort_keys=True,separators=(',',':')).encode()).hexdigest()}
  self.assertEqual(len(verify_metadata(report,identity,spec,'https://example.invalid/')),3)
  for patch in [{'passed':False},{'native_solid_clearance_verified':True},{'browser_review':True},{'findings':['unresolved']},{'source_sha256':{}},{'inputs':{}}]:
   with self.assertRaises(ValueError):verify_metadata({**report,**patch},identity,spec,'https://example.invalid/')
  with self.assertRaises(ValueError):verify_metadata(report,identity,{**spec,'changed':True},'https://example.invalid/')
 def test_streamed_stored_and_decoded_pins(self):
  body=b'public model byte identity'*1000;raw=gzip.compress(body,mtime=0);pin={'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'encoding':'gzip','decoded_bytes':len(body),'decoded_sha256':hashlib.sha256(body).hexdigest()}
  verify_stream(io.BytesIO(raw),pin,time.monotonic()+2)
  for patch in [{'bytes':len(raw)-1},{'sha256':'0'*64},{'decoded_bytes':len(body)-1},{'decoded_sha256':'0'*64}]:
   with self.assertRaises(ValueError):verify_stream(io.BytesIO(raw),{**pin,**patch},time.monotonic()+2)
  with self.assertRaises(TimeoutError):verify_stream(io.BytesIO(raw),pin,time.monotonic()-1)
if __name__=='__main__':unittest.main()
