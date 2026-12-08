"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/types/horse";

const COUNTRY_CODES = ("AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW AX AI AS AW BM BQ IO CC CK CW CX EH FK FO GF GG GI GL GP GU HK IM JE KY MO MQ MS NC NF NU PF PM PN PR PS RE SJ SX TC TF TK UM VG VI XK").split(" ");

const DIAL: Record<string,string> = {
AF:"+93",AL:"+355",DZ:"+213",AD:"+376",AO:"+244",AG:"+1",AR:"+54",AM:"+374",AU:"+61",AT:"+43",AZ:"+994",BS:"+1",BH:"+973",BD:"+880",BB:"+1",BY:"+375",BE:"+32",BZ:"+501",BJ:"+229",BT:"+975",BO:"+591",BA:"+387",BW:"+267",BR:"+55",BN:"+673",BG:"+359",BF:"+226",BI:"+257",CV:"+238",KH:"+855",CM:"+237",CA:"+1",CF:"+236",TD:"+235",CL:"+56",CN:"+86",CO:"+57",KM:"+269",CG:"+242",CD:"+243",CR:"+506",CI:"+225",HR:"+385",CU:"+53",CY:"+357",CZ:"+420",DK:"+45",DJ:"+253",DM:"+1",DO:"+1",EC:"+593",EG:"+20",SV:"+503",GQ:"+240",ER:"+291",EE:"+372",SZ:"+268",ET:"+251",FJ:"+679",FI:"+358",FR:"+33",GA:"+241",GM:"+220",GE:"+995",DE:"+49",GH:"+233",GR:"+30",GD:"+1",GT:"+502",GN:"+224",GW:"+245",GY:"+592",HT:"+509",HN:"+504",HU:"+36",IS:"+354",IN:"+91",ID:"+62",IR:"+98",IQ:"+964",IE:"+353",IL:"+972",IT:"+39",JM:"+1",JP:"+81",JO:"+962",KZ:"+7",KE:"+254",KI:"+686",KP:"+850",KR:"+82",KW:"+965",KG:"+996",LA:"+856",LV:"+371",LB:"+961",LS:"+266",LR:"+231",LY:"+218",LI:"+423",LT:"+370",LU:"+352",MG:"+261",MW:"+265",MY:"+60",MV:"+960",ML:"+223",MT:"+356",MH:"+692",MR:"+222",MU:"+230",MX:"+52",FM:"+691",MD:"+373",MC:"+377",MN:"+976",ME:"+382",MA:"+212",MZ:"+258",MM:"+95",NA:"+264",NR:"+674",NP:"+977",NL:"+31",NZ:"+64",NI:"+505",NE:"+227",NG:"+234",MK:"+389",NO:"+47",OM:"+968",PK:"+92",PW:"+680",PA:"+507",PG:"+675",PY:"+595",PE:"+51",PH:"+63",PL:"+48",PT:"+351",QA:"+974",RO:"+40",RU:"+7",RW:"+250",KN:"+1",LC:"+1",VC:"+1",WS:"+685",SM:"+378",ST:"+239",SA:"+966",SN:"+221",RS:"+381",SC:"+248",SL:"+232",SG:"+65",SK:"+421",SI:"+386",SB:"+677",SO:"+252",ZA:"+27",SS:"+211",ES:"+34",LK:"+94",SD:"+249",SR:"+597",SE:"+46",CH:"+41",SY:"+963",TJ:"+992",TZ:"+255",TH:"+66",TL:"+670",TG:"+228",TO:"+676",TT:"+1",TN:"+216",TR:"+90",TM:"+993",TV:"+688",UG:"+256",UA:"+380",AE:"+971",GB:"+44",US:"+1",UY:"+598",UZ:"+998",VU:"+678",VA:"+39",VE:"+58",VN:"+84",YE:"+967",ZM:"+260",ZW:"+263",AX:"+358",AI:"+1",AS:"+1",AW:"+297",BM:"+1",BQ:"+599",IO:"+246",CC:"+61",CK:"+682",CW:"+599",CX:"+61",FK:"+500",FO:"+298",GF:"+594",GG:"+44",GI:"+350",GL:"+299",GP:"+590",GU:"+1",HK:"+852",IM:"+44",JE:"+44",KY:"+1",MO:"+853",MQ:"+596",MS:"+1",NC:"+687",NF:"+672",NU:"+683",PF:"+689",PM:"+508",PN:"+64",PR:"+1",PS:"+970",RE:"+262",SJ:"+47",SX:"+1",TC:"+1",TK:"+690",VG:"+1",VI:"+1",XK:"+383",UM:"+1",EH:"+212"
};

const labels: Record<Locale,{country:string;search:string;phone:string;noResults:string}> = {
en:{country:"Country",search:"Search countries…",phone:"Phone number",noResults:"No countries found"},
fr:{country:"Pays",search:"Rechercher un pays…",phone:"Téléphone",noResults:"Aucun pays trouvé"},
ar:{country:"الدولة",search:"ابحث عن دولة…",phone:"رقم الهاتف",noResults:"لا توجد دول مطابقة"}
};

export default function CountryPhoneFields({locale="en",countryName="country",phoneName="phone",required=true,inputClass=""}:{locale?:Locale;countryName?:string;phoneName?:string;required?:boolean;inputClass?:string}) {
 const t=labels[locale]??labels.en;
 const names=useMemo(()=>new Intl.DisplayNames([locale],{type:"region"}),[locale]);
 const [selected,setSelected]=useState("");
 const [phone,setPhone]=useState("");
 const [query,setQuery]=useState("");
 const [open,setOpen]=useState(false);
 const countries=useMemo(()=>COUNTRY_CODES.map(code=>({code,name:names.of(code)??code,dial:DIAL[code]??""})).sort((a,b)=>a.name.localeCompare(b.name,locale)),[names,locale]);
 const filtered=countries.filter(c=>c.name.toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale))||c.code.toLowerCase().includes(query.toLowerCase())||c.dial.includes(query));
 const chosen=countries.find(c=>c.code===selected);
 function choose(code:string){const next=countries.find(c=>c.code===code);setSelected(code);setPhone(next?.dial??"");setQuery("");setOpen(false);}
 return <div className="grid gap-4 sm:grid-cols-2">
  <div className="relative">
   <label className="mb-1 block text-xs text-charcoal/70">{t.country}</label>
   <input type="hidden" name={countryName} value={chosen?.name??""} required={required}/>
   <input type="text" role="combobox" aria-expanded={open} aria-controls="country-options" aria-autocomplete="list" value={open?query:(chosen?chosen.name:"")} onFocus={()=>{setOpen(true);setQuery(chosen?.name??"");}} onChange={e=>{setSelected("");setPhone("");setQuery(e.target.value);setOpen(true);}} onKeyDown={e=>{if(e.key==="Escape")setOpen(false);if(e.key==="Enter"&&filtered[0]){e.preventDefault();choose(filtered[0].code);}}} placeholder={t.search} required={required} pattern={selected ? undefined : "[\\s\\S]{10000,}"} className={inputClass+" w-full"} />
   {open&&<div id="country-options" role="listbox" className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto border border-charcoal-line bg-white shadow-lg">
    {filtered.length?filtered.map(c=><button type="button" role="option" aria-selected={selected===c.code} key={c.code} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(c.code)} className="flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-charcoal/5"><span>{c.name}</span><span className="text-charcoal/50">{c.dial}</span></button>):<p className="px-4 py-3 text-sm text-charcoal/50">{t.noResults}</p>}
   </div>}
  </div>
  <div>
   <label className="mb-1 block text-xs text-charcoal/70">{t.phone}</label>
   <input type="tel" name={phoneName} required={required} value={phone} onChange={e=>setPhone(e.target.value)} placeholder={chosen?.dial||t.phone} className={inputClass+" w-full"} autoComplete="tel"/>
  </div>
 </div>;
}
