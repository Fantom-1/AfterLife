// Fictional demonstration data, not real manufacturer or service records.
export const products = [
  {id:'AF-N14-042',name:'NovaBook N14',category:'Electronics',model:'N14',revision:'R2',manufacturer:'NovaWorks',made:'2021-06',origin:'Demo electronics facility',materials:['Aluminium','Glass','Engineering polymers'],avatar:'core',summary:'My display has failed, but my inspected mainboard and keyboard are working. I can search for a compatible recovered display.',care:['Keep my vents unobstructed.','Use a qualified technician for internal repairs. Back up data before service.'],services:['Display replacement','Inspection','Refurbishment'],condition:'Needs service',need:{type:'display',part:'NV-D14-R2',revision:'R2'},components:[{name:'Display',state:'Failed'},{name:'Mainboard',state:'Tested working'},{name:'Keyboard',state:'Tested working'},{name:'Battery',state:'Not inspected'}],events:[{date:'2021-06',type:'Manufactured',source:'NovaWorks · demo record'},{date:'2026-12',type:'Display failure recorded',source:'Owner report · demo inspection'}]},
  {id:'AF-F01-018',name:'Form One',category:'Furniture',model:'F01',revision:'R1',manufacturer:'NovaWorks',made:'2023-03',origin:'Demo furniture studio',materials:['Solid ash','Steel','Water-based finish'],avatar:'bloom',summary:'I am a modular chair with a damaged seat panel. My frame passed the demonstration inspection.',care:['Keep me dry and clean with a soft cloth.','Have load-bearing repairs checked by a qualified professional.'],services:['Seat replacement','Refinishing','Donation'],condition:'Needs service',need:{type:'seat panel',part:'FM-S01-R1',revision:'R1'},components:[{name:'Seat panel',state:'Failed'},{name:'Frame',state:'Tested working'},{name:'Fasteners',state:'Not inspected'}],events:[{date:'2023-03',type:'Manufactured',source:'NovaWorks · demo record'},{date:'2026-12',type:'Seat damage recorded',source:'Owner report · demo inspection'}]}
];
export const inventory = [
  {id:'D-001',type:'display',part:'NV-D14-R1',revision:'R1',condition:'tested_working',price:900,available:true,donor:'AF-N14-019',evidence:'DEMO-INS-001'},
  {id:'D-002',type:'display',part:'NV-D14-R2',revision:'R2',condition:'tested_working',price:1650,available:true,donor:'AF-N14-027',evidence:'DEMO-INS-002'},
  {id:'D-003',type:'display',part:'NV-D14-R2',revision:'R2',condition:'unknown',price:500,available:true,donor:'AF-N14-031',evidence:null},
  {id:'D-004',type:'seat panel',part:'FM-S01-R1',revision:'R1',condition:'tested_working',price:480,available:true,donor:'AF-F01-009',evidence:'DEMO-INS-004'}
];
export const rates={display:750,'seat panel':320};

// The demonstration catalogue and all provider records are fictional.
const additions=[
 {id:'AF-V07-061',name:'Velo Seven',category:'Mobility',model:'V07',revision:'B2',made:'2024-02',origin:'Pune cycle studio',summary:'My headlight went out. Can we find a match?',materials:['Aluminium','Rubber','Polycarbonate'],care:['Keep my electrical contacts dry.','Have a cycle technician check my lights and brakes before riding.'],services:['Light replacement','Safety inspection'],type:'headlight',part:'VL-H7-B2',working:'Frame',unknown:'Battery',price:620,labor:180,donor:'AF-V07-041'},
 {id:'AF-L02-033',name:'Luma',category:'Lighting',model:'L02',revision:'D1',made:'2022-08',origin:'Jaipur lighting studio',summary:'My hinge slips. I want to stand tall again.',materials:['Powder-coated steel','Aluminium','Silicone'],care:['Unplug me before cleaning.','Have the hinge and wiring inspected together.'],services:['Hinge replacement','Electrical inspection'],type:'hinge',part:'LM-H2-D1',working:'Light module',unknown:'Wiring',price:240,labor:150,donor:'AF-L02-007'},
 {id:'AF-K03-012',name:'Kora',category:'Kitchen',model:'K03',revision:'C2',made:'2025-04',origin:'Chennai appliance studio',summary:'My lid no longer locks. Can we make tea again?',materials:['Stainless steel','Silicone','Polypropylene'],care:['Keep me unplugged until my lid and shutoff are professionally checked.','Never immerse my power base in water.'],services:['Lid replacement','Thermal safety inspection'],type:'lid assembly',part:'KR-L3-C2',working:'Handle',unknown:'Shutoff switch',price:320,labor:200,donor:'AF-K03-004'},
 {id:'AF-T18-025',name:'Trek 18',category:'Travel',model:'T18',revision:'A1',made:'2023-11',origin:'Surat textile studio',summary:'My buckle snapped. One more trip?',materials:['Recycled nylon','Polyester','Acetal'],care:['Spot clean me with mild soap.','Check my seams before loading me.'],services:['Buckle replacement','Seam repair'],type:'buckle',part:'TR-B18-A1',working:'Zipper',unknown:'Shoulder seams',price:80,labor:70,donor:'AF-T18-003'}
];
for(const [i,item] of additions.entries()){
 const {type,part,revision,working,unknown,price,labor,donor,...profile}=item;
 const serial=String(i+5).padStart(3,'0');
 const need={type,part,revision};
 products.push({...profile,revision,need,avatar:'core',condition:'Needs service',manufacturer:'NovaWorks',
  components:[{name:type[0].toUpperCase()+type.slice(1),state:'Failed'},{name:working,state:'Tested working'},{name:unknown,state:'Not inspected'}],
  events:[{date:profile.made,type:'Manufactured',source:'NovaWorks demo record'},{date:'2026-12',type:'Fault recorded in '+type,source:'Demo inspection'}]});
 inventory.push({...need,id:'D-'+serial,condition:'tested_working',price,available:true,donor,evidence:'DEMO-INS-'+serial});
 rates[type]=labor;
}
export const getProduct=id=>products.find(p=>p.id===id)||null;
