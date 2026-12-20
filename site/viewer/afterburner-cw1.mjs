// V2.4r2 Afterburner. Original CAD and derivative credit in modules/ab24/CREDITS.txt.
const registration = {
  "binding": {
    "axis_error_mm": 6.773602045984253e-07,
    "part_key": "v24_00069",
    "belt_width_mm": 6,
    "xy_motors": 2,
    "stock_head_keys": [
      "v24_00066",
      "v24_00067",
      "v24_00068",
      "v24_00078",
      "v24_00079",
      "v24_00080",
      "v24_00081",
      "v24_00082",
      "v24_00083",
      "v24_00084",
      "v24_00085",
      "v24_00086",
      "v24_00087",
      "v24_00088",
      "v24_00089",
      "v24_00090",
      "v24_00091",
      "v24_00092",
      "v24_00093",
      "v24_00094",
      "v24_00095",
      "v24_00096",
      "v24_00097",
      "v24_00098",
      "v24_00099",
      "v24_00100",
      "v24_00101",
      "v24_00102",
      "v24_00103",
      "v24_00104",
      "v24_00105",
      "v24_00106",
      "v24_00107",
      "v24_00108",
      "v24_00109",
      "v24_00110",
      "v24_00111",
      "v24_00112",
      "v24_00113",
      "v24_00114",
      "v24_00115",
      "v24_00116",
      "v24_00117",
      "v24_00118",
      "v24_00119",
      "v24_00120",
      "v24_00121",
      "v24_00122",
      "v24_00123",
      "v24_00124",
      "v24_00125",
      "v24_00126",
      "v24_00127",
      "v24_00128",
      "v24_00129",
      "v24_00131",
      "v24_00132",
      "v24_00134",
      "v24_00135",
      "v24_00136",
      "v24_00137",
      "v24_00138",
      "v24_00139",
      "v24_00140",
      "v24_00141",
      "v24_00142",
      "v24_00143",
      "v24_00144",
      "v24_00145",
      "v24_00146",
      "v24_00147",
      "v24_00148",
      "v24_00149",
      "v24_00150",
      "v24_00151",
      "v24_00152",
      "v24_00153",
      "v24_00154",
      "v24_00155",
      "v24_00156",
      "v24_00157",
      "v24_00158",
      "v24_00159",
      "v24_00160",
      "v24_00161",
      "v24_00162",
      "v24_00163",
      "v24_00164",
      "v24_00165",
      "v24_00166",
      "v24_00167",
      "v24_00168",
      "v24_00169",
      "v24_00170",
      "v24_00171",
      "v24_00172",
      "v24_00173",
      "v24_00174",
      "v24_00175",
      "v24_00176",
      "v24_00177",
      "v24_00178",
      "v24_00179",
      "v24_00180",
      "v24_00181",
      "v24_00182",
      "v24_00183",
      "v24_00184",
      "v24_00185",
      "v24_00186",
      "v24_00187",
      "v24_00188",
      "v24_00189",
      "v24_00190",
      "v24_00191",
      "v24_00192",
      "v24_00193"
    ],
    "stock_carriage_keys": [
      "v24_00069",
      "v24_00070",
      "v24_00071",
      "v24_00072",
      "v24_00073",
      "v24_00074",
      "v24_00075",
      "v24_00076",
      "v24_00077"
    ],
    "stock_probe_keys": [
      "v24_00066",
      "v24_00067",
      "v24_00068"
    ]
  },
  "spec": {
    "meta": "modules/ab24/parts.json",
    "glb": "modules/ab24/Afterburner-CW1.glb",
    "metadata_sha256": "8462374a971ac523b5fae587955dfa9af938004d8700ef515acb982a39b7e73a",
    "decoded_model_sha256": "c1c8c429ba0dba1d4607b7e7ac5e36bee2557422961761313d28717b715b7674"
  },
  "variant": {
    "toolhead": "afterburner",
    "extruder": "cw1",
    "gantry": "machine_gantry",
    "mount": "fixed",
    "hotend": "v6",
    "carriage": "ab_mgn12",
    "probe": "ab_omron",
    "board": "none",
    "cooling": "ab_4020",
    "belt_width_mm": 6,
    "modules": [],
    "base_asset": "afterburner_cw1",
    "notes": [
      "Afterburner · Clockwork 1 · E3D V6. Visual reference only. The belt grips and M3 screw holes have mesh intersections. Physical fit and travel are unverified."
    ],
    "registration_source": "voron_afterburner_cw1"
  },
  "options": {
    "toolheads": [
      "afterburner",
      "Afterburner"
    ],
    "extruders": [
      "cw1",
      "Clockwork 1 (CW1)"
    ],
    "carriages": [
      "ab_mgn12",
      "Afterburner MGN12"
    ],
    "probes": [
      "ab_omron",
      "Omron TL-Q5MC2"
    ],
    "cooling_options": [
      "ab_4020",
      "Afterburner 4020 + 4010"
    ]
  },
  "source": {
    "label": "Voron Design · V2.4r2 Afterburner · GPL-3.0",
    "url": "https://github.com/VoronDesign/Voron-2/tree/33bc46f7a78c46af624c9329fa74a04eb8bc79f8"
  },
  "nozzleRelative": [
    -1.7929888343815037e-05,
    -28.89951289188363,
    -49.000743332913274
  ]
};

// Receiver, measured landing plane and exact delivered input pins for each supported host.
const hosts = {
  "fysetc_v24_250_pro": {
    "size": 250,
    "kind": "kit",
    "origin": [
      127.0000385567073,
      159.99951010225902,
      77.7000001372822
    ],
    "translation": [
      127.00005416236941,
      159.89902430737857,
      77.700000855731
    ],
    "profile": "839883aa01513e02b1caedfc72e7ee3c1f1c85c77520e614004b8464afdd3cf1",
    "manifest": "a7789b3ff5c999da085610156379efa3c18f3a087a9f18e74a2aa9ad0bbff782",
    "model": "4ee4c9612380f007a9c5f107d1d7a2f59e2d89bc7ebabe802bf272eb7c53faff",
    "motion": "5238d8bac77d47b00a069de660d586f724a8115d9ab03dd60ea01a2fe87e43fb"
  },
  "siboor_v24_350": {
    "size": 350,
    "kind": "siboor",
    "origin": [
      3.0734041636559795e-05,
      -7.000489897715573,
      136.0094187940393
    ],
    "translation": [
      4.633970375378382e-05,
      -7.1009700041031465,
      136.0094195124881
    ],
    "profile": "ddc328b4a53fa53f4cee85fd533ac47eb8441b92b08873c261ad7212f5b9f4ae",
    "manifest": "25be4131a6198d7ec2f42bffc367fd136dc465f51e9ca814f821a282b02b67aa",
    "model": "679d362a57c5512213f19c5a4c2eef6b38719dbd5ce0a0a0e395dfd32e7e1bf2"
  },
  "voron_v24_1000_custom": {
    "size": 1000,
    "kind": "custom",
    "origin": [
      3.0734041636559795e-05,
      -7.000489897715573,
      136.0094187940393
    ],
    "translation": [
      4.633970375378382e-05,
      -7.100970469764434,
      136.0094195124881
    ],
    "profile": "76040fee984f76b2004e8d1349dc58fbea3325e585db704288137bcc1bcd3dc3",
    "manifest": "82c421891fed42099df90386d03b05e3afae6aa8c4af3d49354050d82375e567",
    "model": "aacca629d947491958eab426727f9b5653c3aa00bd8fa2b5ab53c5b4c9c1a6cd"
  },
  "voron_v24_250_ldo_cnc": {
    "size": 250,
    "kind": "ldo_cnc_awd",
    "origin": [
      3.0734041664981504e-05,
      -7.000489897715573,
      136.00941879403933
    ],
    "translation": [
      4.633970378220553e-05,
      -7.1009700041031465,
      136.00941951248814
    ],
    "profile": "e26d865bc6f5862f33dd8c938bd40abe397f6e000dc8403b6991667882a9af8c",
    "manifest": "c3554b251bb2b6dd9f8eb11c1d2398d0eda55687bf1d5c47259d89a47c2cd229",
    "model": "7eb406d1350e3da483c8e1beade769b9571abe977c92e4b67ad4fae000c81065"
  },
  "voron_v24_250_printed": {
    "size": 250,
    "kind": "printed",
    "origin": [
      3.0734041664981504e-05,
      -7.000489897715573,
      136.00941879403933
    ],
    "translation": [
      4.633970378220553e-05,
      -7.1009700041031465,
      136.00941951248814
    ],
    "profile": "16c3a36dea81bae86155d3ec9520e0d3e8cbf5792a85961e838195bb2c044ee5",
    "manifest": "b6c591e56f2c637e86ad0fd54e7a6e2235119a13156e7ae69144b26b84104279",
    "model": "c94f64fbf04fc48a2b1f5d474dc6c4f70f4d946d9cea2edddcd430be8ca7aebe"
  },
  "voron_v24_300_ldo_cnc": {
    "size": 300,
    "kind": "ldo_cnc_awd",
    "origin": [
      3.0734041664981504e-05,
      -7.000489897715573,
      136.00941879403933
    ],
    "translation": [
      4.633970378220553e-05,
      -7.1009700041031465,
      136.00941951248814
    ],
    "profile": "d52229f602d906f52fe9109bdb6c31a0d23bb9f86970869dcf77d65b59545b3d",
    "manifest": "b0d72b1f8d8a180a8fe0007194fd12340099d4f678022d204f7a2ff7f80a0eb2",
    "model": "451074148753e60129c619d915efa64c305b5a3397b0d9f822d713273702425c"
  },
  "voron_v24_300_printed": {
    "size": 300,
    "kind": "printed",
    "origin": [
      3.0734041664981504e-05,
      -7.000489897715573,
      136.00941879403933
    ],
    "translation": [
      4.633970378220553e-05,
      -7.1009700041031465,
      136.00941951248814
    ],
    "profile": "fcfc04264da6ad47d4d95cf5ac3af91c527a63e7eda37d16260a4e50dcff6241",
    "manifest": "269cb96ccb68d2a15dd8406509afcd4ce43d19b2cbdf2907ac73ed17ce4e2d69",
    "model": "6f16caedf58dd81149955d5c215aba46cea386bc3ded88bc18bd73722a8d2f5a"
  },
  "voron_v24_350_half_z": {
    "size": 350,
    "kind": "custom",
    "origin": [
      3.0734041636559795e-05,
      -7.000489897715573,
      136.0094187940393
    ],
    "translation": [
      4.633970375378382e-05,
      -7.100970469764434,
      136.0094195124881
    ],
    "profile": "a3bf4bf1e78ac47a193b2c9edaa211443d6a068d77a095699a00e12645dd0df3",
    "manifest": "2f5d780359c2c7cd6934f2196ad089e155edd48a22a7cbe84b0a6b154aec4924",
    "model": "b6622e56f991fdf68b58ea8c2b51c157fc48eb5f3e01b05e953ed7e2ab3df298"
  },
  "voron_v24_350_ldo_cnc": {
    "size": 350,
    "kind": "ldo_cnc_awd",
    "origin": [
      3.0734041636559795e-05,
      -7.000489897715573,
      136.0094187940393
    ],
    "translation": [
      4.633970375378382e-05,
      -7.1009700041031465,
      136.0094195124881
    ],
    "profile": "5724e420cd995003f50bc74a416560b5cf880e8a678436f9c1809ed45c5f369a",
    "manifest": "95ee1b913749edc996b6707fbdbfae47dafa716f3aed2402bf03703e9cf2c170",
    "model": "bd520951b97f06a98049ac29b4ba39d52ad0d6cfd491b2b621002bf612540ba6"
  },
  "voron_v24_350_printed": {
    "size": 350,
    "kind": "printed",
    "origin": [
      3.0734041636559795e-05,
      -7.000489897715573,
      136.0094187940393
    ],
    "translation": [
      4.633970375378382e-05,
      -7.1009700041031465,
      136.0094195124881
    ],
    "profile": "41f5a89c9528683497020ebaa3f007d86bdb8a337df552b1d333c3c62916d755",
    "manifest": "dfff39a5b4b6c32a3f06be08ecc19830fd7b1a31ee73fd006c0a9465f1037716",
    "model": "255ba847abf4f7d862d6e5aaac3f284a860eedac08e5bac32534d75ef42f361f"
  },
  "voron_v24_500_custom": {
    "size": 500,
    "kind": "custom",
    "origin": [
      3.0734041636559795e-05,
      -7.000489897715573,
      136.0094187940393
    ],
    "translation": [
      4.633970375378382e-05,
      -7.100970469764434,
      136.0094195124881
    ],
    "profile": "41adfbb85f3fbc51f3e2a2ff92d5017a5307cfd6281f2ee027124f41c4dca89c",
    "manifest": "5be4c147a45550001e7c1ecd8c0ade137df74a87b275a6c9eea26b1e0a493dd1",
    "model": "5696e6097763134ee47e6453b023245a237f9272f6eddac76e554fd79655f632"
  }
};

export const afterburnerHosts=Object.freeze(Object.keys(hosts));
export const afterburnerId=machine=>'installed__'+machine+'__afterburner_cw1_v6';
export const isReferenceHost=machine=>Object.hasOwn(hosts,machine)&&['custom','kit'].includes(hosts[machine].kind);

function placement(machine) {
 const host=hosts[machine],translation=[...host.translation];
 const nozzle_mm=translation.map((x,i)=>x+registration.nozzleRelative[i]);
 const variant=structuredClone(registration.variant);
 return {...variant,id:afterburnerId(machine),xy_motors:host.kind==='ldo_cnc_awd'?4:2,
  fit:{nozzle_mm:[...nozzle_mm],bed_reference_drop_mm:0},
  machine_head:{base:variant.base_asset,translation,translation_delta_mm:translation.map((x,i)=>x-host.origin[i]),
   hidden:[],modules:[],nozzle_mm,source_variant:'afterburner_cw1_v6',source_gantry:'machine_gantry'}};
}

function validateInputs(host,hashes){
 if(hashes?.['machine_profile.json']!==host.profile || hashes?.['assembly_manifest.json']!==host.manifest ||
    hashes?.['model.glb']!==host.model)throw Error('Afterburner host identity mismatch');
}
function withHead(catalog) {
 const v=placement(catalog.machine_id);
 if(catalog.variants.some(row=>row.id===v.id)||catalog.assets[v.base_asset])throw Error('Duplicate Afterburner registration');
 const result={...catalog,assets:{...catalog.assets,[v.base_asset]:{...registration.spec}},
  variants:[...catalog.variants,v],sources:[...(catalog.sources||[]),{...registration.source}]};
 for (const [key,[id,label]] of Object.entries(registration.options)) {
  if (!result[key].some(o=>o.id===id)) result[key]=[...result[key],{id,label}];
 }
 return result;
}

export function registerAfterburner(catalog,profile,binding,hashes,nodes) {
 const machine=catalog.machine_id;
 if(!Object.hasOwn(hosts,machine)||isReferenceHost(machine))return catalog;
 const host=hosts[machine],siboor=host.kind==='siboor';
 validateInputs(host,hashes);
 const expected={...registration.binding,origin_mm:host.origin,
  profile:'machines/'+machine+'/machine_profile.json',meta:'machines/'+machine+'/assembly_manifest.json'};
 if(siboor)delete expected.stock_probe_keys;
 if(profile.machine_id!==machine||profile.xy_belt_width_mm!==6||
    (siboor?profile.build_surface_mm?.[0]!==350:profile.size_mm!==host.size||profile.structure!==host.kind)||
    (host.kind==='ldo_cnc_awd'?profile.cnc?.xy_drive_count!==4:!!profile.cnc)||
    !Object.entries(expected).every(([k,v])=>JSON.stringify(binding?.[k])===JSON.stringify(v))||
    ![...expected.stock_head_keys,...expected.stock_carriage_keys].every(k=>nodes.has(k)))
   throw Error('Afterburner host binding mismatch');
 return withHead(catalog);
}

// The standalone custom and FYSETC viewers do not run the main head builder.
export function referenceCatalog(machine,hashes){
 if(!isReferenceHost(machine))throw Error('Unknown Afterburner reference host');
 const host=hosts[machine];
 validateInputs(host,hashes);
 if(host.kind==='kit'&&hashes.motion!==host.motion)throw Error('Unexpected FYSETC motion registration');
 return withHead({machine_id:machine,assets:{},variants:[],gantries:[],dimensions:['toolhead','extruder','hotend','carriage','probe','cooling','mount','board'],
  toolheads:[],extruders:[],carriages:[],probes:[],cooling_options:[],hotends:[{id:'v6',label:'E3D V6'}],mounts:[{id:'fixed',label:'Fixed'}],boards:[{id:'none',label:'None'}]});
}
export function referenceParts(machine,records,nodes){
 if(!isReferenceHost(machine))throw Error('Unknown Afterburner reference host');
 const kit=hosts[machine].kind==='kit';
 // FYSETC replaces its own TAP, LEDs, extruder, cable fitting and hotend.
 // The nine MGN12 parts stay on the machine. Belts and external routes are independent.
 const key=n=>machine+'_'+n;
 const replace=kit?[84,86,...Array.from({length:139},(_,i)=>88+i)].map(key):registration.binding.stock_head_keys;
 const keep=kit?Array.from({length:9},(_,i)=>key(353+i)):registration.binding.stock_carriage_keys;
 const group=kit?'head':'V24_Toolhead';
 if([...records.values()].filter(p=>p.group===group).length!==replace.length+keep.length||
    ![...replace,...keep].every(k=>nodes.has(k)&&records.get(k)?.group===group&&(kit||records.get(k).motion==='xyz')))
  throw Error('Unexpected stock assembly');
 return {replace:[...replace],keep:[...keep]};
}

export function showAfterburnerReference(active, notice, anchor=document.querySelector('#configStatus')) {
 const existing=document.querySelector('#afterburnerPreview');
 if (!active) { existing?.remove();return; }
 if (existing) return;
 const panel=document.createElement('div');
 panel.id='afterburnerPreview';
 panel.className='foot notice';
 const text=document.createElement('p');
 text.dataset.i18nId='ui.afterburner_preview';
 text.textContent=notice;
 const link=document.createElement('a');
 link.href='../modules/ab24/Afterburner.html?analytics=off&lang='+encodeURIComponent(document.documentElement.lang||'en');
 link.className='workbench-link';
 link.target='_blank';
 link.rel='noopener';
 link.textContent='Afterburner · CW1 · E3D V6 (3D)';
 // The STEP library is for stock assemblies. Restore both controls as soon
 // as this notice is detached, including when navigating to another host.
 const style=document.createElement('style');
 style.textContent='#openDownloads,#machineStepDownloads,#buildSurfaceStep,#toolheadLink{display:none!important}';
 panel.append(text,link,style);
 anchor.after(panel);
}
