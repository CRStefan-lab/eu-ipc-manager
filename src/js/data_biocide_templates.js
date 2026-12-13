// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM - Template-uri GENERICE protocoale biocide (v12.95)
// 23 categorii structurate ierarhic pe TP (Reg. EU 528/2012 BPR)
// + Ord. MS 1761/2021 niveluri dezinfectie
// Clasificare dupa SUBSTANTA ACTIVA + UTILIZARE, nu dupa brand.
// Naming: cheie tehnica snake_case + label uman in romana.
// User alege manual din dropdown si poate edita orice profil.
// ═════════════════════════════════════════════════════════════

// Niveluri de dezinfectie / aplicare conform Ord. MS 1761/2021 + BPR
var BIO_USAGE_LEVELS=[
  // Cele 3 niveluri Ord. 1761/2021
  {id:'inalt',label:'Nivel Inalt',label_en:'High level',color:'#7C0A0A',desc:'bacterii veg. + fungi + virusuri + micobacterii + spori',desc_en:'veg. bacteria + fungi + viruses + mycobacteria + spores'},
  {id:'intermediar',label:'Nivel Intermediar',label_en:'Intermediate level',color:'#7C4A0A',desc:'bacterii veg. + fungi + micobacterii + virusuri (fara spori)',desc_en:'veg. bacteria + fungi + mycobacteria + viruses (no spores)'},
  {id:'scazut',label:'Nivel Scazut',label_en:'Low level',color:'#1A5C1A',desc:'majoritate bacterii veg. + unii fungi + unele virusuri',desc_en:'most veg. bacteria + some fungi + some viruses'},
  // Maini
  {id:'maini_igienic',label:'Maini - igienic',label_en:'Hands - hygienic',color:'#5B21B6',desc:'dezinfectie igienica maini, frecare 30 sec',desc_en:'hygienic hand disinfection, 30 sec rub'},
  {id:'maini_chirurgical',label:'Maini - chirurgical',label_en:'Hands - surgical',color:'#5B21B6',desc:'dezinfectie chirurgicala maini + antebrat',desc_en:'surgical disinfection of hands + forearms'},
  {id:'maini_spalare',label:'Maini - spalare antiseptica',label_en:'Hands - antiseptic wash',color:'#7C3AED',desc:'spalare cu sapun antiseptic + apa',desc_en:'washing with antiseptic soap + water'},
  // Tegument
  {id:'antiseptic',label:'Antiseptic tegument',label_en:'Skin antiseptic',color:'#9333EA',desc:'antisepsie pre-injectie, plagi, mucoase',desc_en:'pre-injection antisepsis, wounds, mucous membranes'},
  // Aer
  {id:'nebulizare',label:'Nebulizare',label_en:'Fogging',color:'#166534',desc:'dezinfectie aeriana prin nebulizare',desc_en:'airborne disinfection by fogging'},
  {id:'uvgi',label:'UV-C germicidal',color:'#166534',desc:'iradiere UV-C, dezinfectie aer/suprafete',desc_en:'UV-C irradiation, air/surface disinfection'},
  // Instrumentar
  {id:'sterilizare_rece',label:'Sterilizare rece',label_en:'Cold sterilisation',color:'#7C0A0A',desc:'dispozitiv medical Cl. IIb',desc_en:'medical device Cl. IIb'},
  {id:'decontaminare_primara',label:'Decontaminare primara',label_en:'Primary decontamination',color:'#7C4A0A',desc:'imediat dupa utilizare, pre-spalare',desc_en:'immediately after use, pre-wash'},
  {id:'imersie_instrumentar',label:'Imersie instrumentar',label_en:'Instrument immersion',color:'#7C4A0A',desc:'imersie pentru dezinfectie de nivel inalt sau intermediar',desc_en:'immersion for high- or intermediate-level disinfection'},
  // Apa, alimente, alte
  {id:'apa_sisteme',label:'Apa sisteme spital',label_en:'Hospital water systems',color:'#0891B2',desc:'tratare apa retele, hidranti, dusuri',desc_en:'treatment of water networks, hydrants, showers'},
  {id:'lenjerie',label:'Lenjerie spalatorie',label_en:'Laundry linen',color:'#0D9488',desc:'dezinfectie chimica rufe in spalatorie',desc_en:'chemical disinfection of linen in the laundry'},
  // DDD si alte
  {id:'rodenticid',label:'Rodenticid (DDD)',label_en:'Rodenticide (pest control)',color:'#78350F',desc:'control rozatoare',desc_en:'rodent control'},
  {id:'insecticid',label:'Insecticid (DDD)',label_en:'Insecticide (pest control)',color:'#78350F',desc:'control insecte',desc_en:'insect control'},
  {id:'imbalsamare',label:'Fluid imbalsamare',label_en:'Embalming fluid',color:'#6B7280',desc:'morga, taxidermie',desc_en:'mortuary, taxidermy'}
];

// Tipuri de utilizare (categorie spatiu/obiect)
var BIO_USE_TYPES=[
  {id:'maini',label:'Maini / Tegument',label_en:'Hands / Skin'},
  {id:'tegument',label:'Tegument (antisepsie)',label_en:'Skin (antisepsis)'},
  {id:'suprafete',label:'Suprafete',label_en:'Surfaces'},
  {id:'instrumentar',label:'Instrumentar',label_en:'Instruments'},
  {id:'echipamente',label:'Echipamente reutilizabile',label_en:'Reusable equipment'},
  {id:'aer',label:'Aer ambient',label_en:'Ambient air'},
  {id:'apa',label:'Apa (sisteme spital)',label_en:'Water (hospital systems)'},
  {id:'alimente',label:'Suprafete contact alimente',label_en:'Food-contact surfaces'},
  {id:'lenjerie',label:'Lenjerie / textile',label_en:'Linen / textiles'},
  {id:'ddd',label:'DDD (deratizare/dezinsectie)',label_en:'Pest control (rodents/insects)'},
  {id:'altele',label:'Alte utilizari',label_en:'Other uses'}
];

// Cerinte apa pentru preparare solutie
var BIO_WATER_REQS=[
  {id:'',label:'(nu se aplica)',label_en:'(not applicable)'},
  {id:'rece',label:'Apa rece (obligatoriu)',label_en:'Cold water (mandatory)'},
  {id:'calda_35',label:'Apa calda 35°C',label_en:'Warm water 35°C'},
  {id:'calda_50',label:'Apa calda 50°C',label_en:'Warm water 50°C'},
  {id:'distilata',label:'Apa distilata',label_en:'Distilled water'},
  {id:'sterila',label:'Apa sterila',label_en:'Sterile water'}
];

// Avertismente comune
var BIO_WARNINGS=[
  {id:'inflamabil',label:'Inflamabil',label_en:'Flammable',short:'INFLAMABIL',short_en:'FLAMMABLE'},
  {id:'iritant',label:'Iritant',label_en:'Irritant',short:'IRITANT',short_en:'IRRITANT'},
  {id:'coroziv',label:'Coroziv',label_en:'Corrosive',short:'COROZIV',short_en:'CORROSIVE'},
  {id:'toxic',label:'Toxic',short:'TOXIC'},
  {id:'spatiu_inchis',label:'Spatiu inchis obligatoriu',label_en:'Closed room mandatory',short:'SPATIU INCHIS',short_en:'CLOSED ROOM'},
  {id:'personal_evacuat',label:'Personal evacuat',label_en:'Staff evacuated',short:'EVACUARE',short_en:'EVACUATION'},
  {id:'epp_obligatoriu',label:'EIP obligatoriu',label_en:'PPE mandatory',short:'EIP',short_en:'PPE'},
  {id:'ventilatie',label:'Ventilatie obligatorie',label_en:'Ventilation mandatory',short:'VENTILATIE',short_en:'VENTILATION'},
  {id:'foodgrade',label:'Compatibil alimente',label_en:'Food-compatible',short:'FOOD-GRADE'},
  {id:'restrictii_legale',label:'Restrictii legale (utilizare profesionista)',label_en:'Legal restrictions (professional use)',short:'PROFESIONIST',short_en:'PROFESSIONAL'}
];

// ═════════════════════════════════════════════════════════════
// 23 TEMPLATE-URI generice (chei snake_case + label uman ro)
// Structura ierarhica: TP1 / TP2.A-E / TP4 / TP14 / TP18 / TP22
// ═════════════════════════════════════════════════════════════
// Editia EU: textele de protocol de mai jos se COPIAZA in produs la aplicarea sablonului (se salveaza in
// configurare), deci sunt o samanta: limba lor e limba interfetei la aplicare (0.40 M4, D6; editia RO ramane pe limba
// ei pana la M7). Sabloanele se construiesc o data in ambele limbi; BIO_USAGE_TEMPLATES (getter) da varianta de acum.
// Etichetele (label_en) sunt doar afisate si urmeaza limba interfetei. `keywords` raman in romana: se
// compara cu numele produselor din catalog.
function _bioUsageTemplates(_BIO_TPL_EN){return {
// v0.12 - cuvintele-cheie au si forma englezeasca (editia EU): un produs scris „Alcohol hand rub”
// nu se potrivea cu niciun sablon. Se adauga la lista, cele romanesti raman.

  // ════════ TP1 - IGIENA UMANA ════════
  'tp1_gel_maini':{
    label:'TP1 - Gel hidroalcoolic maini (igienic + chirurgical)',label_en:'TP1 - Alcohol-based hand gel (hygienic + surgical)',
    keywords:['gel','hidroalcoolic','frecare maini','antisept maini','hand rub','handrub','hand gel','alcohol gel','hydroalcoholic','hydro-alcoholic'],
    tp_hint:'TP1',default_um:'L',
    active_substances:_BIO_TPL_EN?'Ethanol / propanol 60-85% + glycerol + emollients':'Etanol / propanol 60-85% + glicerina + emolienti',
    validity_opened:{value:_BIO_TPL_EN?'as per product label':'conform eticheta produs',conditions:_BIO_TPL_EN?'5-30°C, away from fire':'5-30°C, ferit de foc'},
    warnings:['inflamabil'],water_req:'',
    usage_profiles:[
      {use:'maini',level:'maini_igienic',concentration:_BIO_TPL_EN?'undiluted':'nediluat',dose:_BIO_TPL_EN?'3 ml (enough to keep hands wet)':'3 ml (cantitate suficienta pentru a mentine mainile umede)',contact_time:'30 sec',technique:_BIO_TPL_EN?'rub until dry, no water':'frecare pana la uscare, fara apa',protocol:_BIO_TPL_EN?'Only on clean, dry hands. For C. difficile: wash first with soap and water (gels are NOT sporicidal).':'Numai pe maini curate si uscate. Pentru C. difficile: spalare prealabila cu apa si sapun (gelurile NU sunt sporicide).'},
      {use:'maini',level:'maini_chirurgical',concentration:_BIO_TPL_EN?'undiluted':'nediluat',dose:_BIO_TPL_EN?'2 consecutive applications':'2 aplicatii consecutive',contact_time:'90 sec total (2 × 45 sec)',technique:_BIO_TPL_EN?'rub hands + forearms until dry':'frecare maini + antebrat pana la uscare',protocol:_BIO_TPL_EN?'Preceded by washing with water and antiseptic soap + drying with a sterile towel.':'Precedat de spalare cu apa si sapun antiseptic + uscare cu prosop steril.'}
    ]
  },
  'tp1_lichid_maini':{
    label:'TP1 - Solutie / spray dezinfectant maini (non-gel)',label_en:'TP1 - Hand disinfectant solution / spray (non-gel)',
    keywords:['lichid maini','spray maini','solutie maini','foam maini','hand spray','hand solution','liquid hand rub','hand foam'],
    tp_hint:'TP1',default_um:'L',
    active_substances:_BIO_TPL_EN?'Ethanol / propanol / QAC':'Etanol / propanol / QAC',
    validity_opened:{value:_BIO_TPL_EN?'as per product label':'conform eticheta produs',conditions:_BIO_TPL_EN?'5-30°C, away from fire':'5-30°C, ferit de foc'},
    warnings:['inflamabil'],water_req:'',
    usage_profiles:[
      {use:'maini',level:'maini_igienic',concentration:_BIO_TPL_EN?'undiluted':'nediluat',dose:'2-3 ml spray/foam',contact_time:'30 sec',technique:_BIO_TPL_EN?'spray/apply + rub until dry':'pulverizare/aplicare + frecare pana la uscare',protocol:_BIO_TPL_EN?'Alternative to gel - the liquid is easier to apply and dries faster. Only on clean hands.':'Forma alternativa la gel - lichid mai usor de aplicat, uscare mai rapida. Numai pe maini curate.'}
    ]
  },
  'tp1_sapun_antiseptic':{
    label:'TP1 - Sapun lichid antiseptic (spalare maini)',label_en:'TP1 - Antiseptic liquid soap (handwashing)',
    keywords:['sapun antiseptic','sapun lichid','spuma antiseptica','clorhexidina','povidona','triclosan','antiseptic soap','hand wash','handwash','liquid soap','antiseptic foam','chlorhexidine','povidone'],
    tp_hint:'TP1',default_um:'L',
    active_substances:_BIO_TPL_EN?'Chlorhexidine / povidone-iodine / triclosan / lactic acid':'Clorhexidina / povidona-iod / triclosan / acid lactic',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:'5-30°C'},
    warnings:[],water_req:'',
    usage_profiles:[
      {use:'maini',level:'maini_spalare',concentration:_BIO_TPL_EN?'undiluted':'nediluat',dose:'3-5 ml',contact_time:'40-60 sec',technique:_BIO_TPL_EN?'wash with water, rub, rinse, dry with a towel':'spalare cu apa, frecare, clatire, uscare cu prosop',protocol:_BIO_TPL_EN?'Antiseptic handwash - for visibly soiled hands, after contact with body fluids, after C. difficile (washing removes the spores mechanically; chlorhexidine is NOT sporicidal). Before and after any procedure.':'Spalare antiseptica - pentru maini vizibil murdare, dupa contact cu lichide biologice, dupa C. difficile (spalarea indeparteaza mecanic sporii; clorhexidina NU este sporicida). Inainte si dupa orice procedura.'}
    ]
  },
  'tp1_antiseptic_tegument':{
    label:'TP1 - Antiseptic tegumente (pre-injectie, plagi, mucoase)',label_en:'TP1 - Skin antiseptic (pre-injection, wounds, mucous membranes)',
    keywords:['antiseptic','betadina','povidona','clorhexidina','alcool 70','tegument','skin antiseptic','skin prep','povidone','chlorhexidine','alcohol 70'],
    tp_hint:'TP1',default_um:'L',
    active_substances:_BIO_TPL_EN?'Ethanol 70% / povidone-iodine 10% / alcoholic chlorhexidine 0.5-2%':'Etanol 70% / povidona-iod 10% / clorhexidina alcoolica 0.5-2%',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:_BIO_TPL_EN?'away from fire and light':'ferit de foc, lumina'},
    warnings:['inflamabil'],water_req:'',
    usage_profiles:[
      {use:'tegument',level:'antiseptic',concentration:_BIO_TPL_EN?'undiluted':'nediluat',dose:_BIO_TPL_EN?'soaked swab':'tampon imbibat',contact_time:'30 sec - 2 min',technique:_BIO_TPL_EN?'dab on intact skin':'tamponare pe piele intacta',protocol:_BIO_TPL_EN?'Pre-injection: alcohol 70% min. 30 sec. Wounds/pre-operative: Betadine or chlorhexidine 2 min. Mucous membranes: only products made for mucous membranes. Caution with iodine in allergic patients.':'Pre-injectie: alcool 70% min. 30 sec. Plagi/pre-operator: betadina sau clorhexidina 2 min. Mucoase: doar produse special pentru mucoase. Atentie iod la alergici.'}
    ]
  },

  // ════════ TP2 - SUPRAFETE ════════
  'tp2_supr_clor':{
    label:'TP2 - Suprafete: clor (DCCNa / hipoclorit / dicloroizocianurat)',label_en:'TP2 - Surfaces: chlorine (NaDCC / hypochlorite / dichloroisocyanurate)',
    keywords:['clor','dccna','hipoclorit','dicloroizocianurat','tablete clor','sodium dichloroisocyanurate','chlorine','hypochlorite','dichloroisocyanurate','nadcc','chlorine tablet'],
    tp_hint:'TP2',default_um:'tablete',
    active_substances:_BIO_TPL_EN?'Sodium dichloroisocyanurate (NaDCC) or sodium hypochlorite':'Dicloroizocianurat de sodiu (DCCNa) sau hipoclorit de sodiu',
    validity_opened:{value:_BIO_TPL_EN?'solution: immediately after preparation':'solutie: imediat dupa preparare',conditions:_BIO_TPL_EN?'tablets in a tightly closed box, away from moisture':'tablete in cutie inchisa etans, ferit de umiditate'},
    warnings:['iritant','coroziv'],water_req:'rece',
    usage_profiles:[
      {use:'suprafete',level:'scazut',concentration:_BIO_TPL_EN?'1 tab / 3 L cold water (as per manufacturer)':'1 tbl / 3 L apa rece (conform producator)',dose:_BIO_TPL_EN?'solution':'solutie',contact_time:'5 min',technique:_BIO_TPL_EN?'wiping / mechanical washing':'stergere / spalare mecanica',protocol:_BIO_TPL_EN?'Clean conditions. Bactericidal + yeasticidal + partially virucidal. COLD WATER mandatory (warm water breaks down the active substance).':'Conditii de curatenie. Bactericid + levuricid + virucid partial. APA RECE obligatoriu (apa calda descompune substanta activa).'},
      {use:'suprafete',level:'intermediar',concentration:_BIO_TPL_EN?'1 tab / 3 L cold water':'1 tbl / 3 L apa rece',dose:_BIO_TPL_EN?'solution':'solutie',contact_time:'60 min',technique:_BIO_TPL_EN?'wiping / washing':'stergere / spalare',protocol:_BIO_TPL_EN?'Clean conditions. Bactericidal + yeasticidal + fungicidal + tuberculocidal + virucidal. Routine terminal disinfection.':'Conditii de curatenie. Bactericid + levuricid + fungicid + tuberculocid + virucid. Dezinfectie terminala curenta.'},
      {use:'suprafete',level:'inalt',concentration:_BIO_TPL_EN?'1 tab / 3 L cold water':'1 tbl / 3 L apa rece',dose:_BIO_TPL_EN?'solution':'solutie',contact_time:'60 min',technique:_BIO_TPL_EN?'washing / immersion':'spalare / imersie',protocol:_BIO_TPL_EN?'DIRTY conditions. Sporicidal + virucidal (Parvovirus, Norovirus). Mandatory for isolation rooms, C. difficile, operating theatre. Rinse after exposure.':'Conditii de MURDARIE. Sporicide + virucid (Parvovirus, Norovirus). Obligatoriu izolator, C. difficile, bloc operator. Clatiti dupa expunere.'}
    ]
  },
  'tp2_supr_qac':{
    label:'TP2 - Suprafete: QAC / DDAC concentrat',label_en:'TP2 - Surfaces: QAC / DDAC concentrate',
    keywords:['ddac','qac','amoniu cuaternar','didecildimet','amoniu','quat','quaternary ammonium','ammonium','didecyldimethyl'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'Quaternary ammonium (DDAC + QAC C12-C18) ± other potentiators':'Amoniu cuaternar (DDAC + QAC C12-C18) ± alti potentatori',
    validity_opened:{value:_BIO_TPL_EN?'6 months (as per label)':'6 luni (conform eticheta)',conditions:_BIO_TPL_EN?'5-30°C; diluted solution: as per manufacturer':'5-30°C; solutie diluata: conform producator'},
    warnings:['iritant'],water_req:'',
    usage_profiles:[
      {use:'suprafete',level:'intermediar',concentration:_BIO_TPL_EN?'2% (20 ml/L water)':'2% (20 ml/L apa)',dose:_BIO_TPL_EN?'6-10 ml/m² spraying':'6-10 ml/mp pulverizare',contact_time:'5 min',technique:_BIO_TPL_EN?'wiping / spraying':'stergere / pulverizare',protocol:_BIO_TPL_EN?'Bactericidal + yeasticidal + fungicidal + virucidal. Medical area.':'Bactericid + levuricid + fungicid + virucid. Domeniu medical.'},
      {use:'suprafete',level:'intermediar',concentration:_BIO_TPL_EN?'2% (20 ml/L water)':'2% (20 ml/L apa)',dose:_BIO_TPL_EN?'solution':'solutie',contact_time:'30 min',technique:_BIO_TPL_EN?'wiping':'stergere',protocol:_BIO_TPL_EN?'Adds tuberculocidal activity at 30 min contact time.':'Adauga tuberculocid la timp contact 30 min.'},
      {use:'suprafete',level:'inalt',concentration:_BIO_TPL_EN?'2% (20 ml/L water)':'2% (20 ml/L apa)',dose:_BIO_TPL_EN?'solution':'solutie',contact_time:'60 min',technique:_BIO_TPL_EN?'wiping / immersion':'stergere / imersie',protocol:_BIO_TPL_EN?'Mycobactericidal + sporicidal. Terminal disinfection: operating theatre, MDRO isolation room, C. difficile.':'Micobactericid + sporicide. Dezinfectie terminala: bloc operator, izolator BMR, C. difficile.'}
    ]
  },
  'tp2_supr_alcool':{
    label:'TP2 - Suprafete: alcool (servetele / spray gata uz)',label_en:'TP2 - Surfaces: alcohol (wipes / ready-to-use spray)',
    keywords:['propanol','propan-1-ol','etanol suprafete','alcool suprafete','suprafete mici','servetele alcool','surface alcohol','alcohol surface','ethanol surface','small surfaces','alcohol wipes'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'Propan-1-ol / Propan-2-ol / Ethanol (ready to use)':'Propan-1-ol / Propan-2-ol / Etanol (gata utilizare)',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:_BIO_TPL_EN?'away from fire, container tightly closed':'ferit de foc, recipient inchis etans'},
    warnings:['inflamabil'],water_req:'',
    usage_profiles:[
      {use:'suprafete',level:'intermediar',concentration:_BIO_TPL_EN?'undiluted (100%)':'nediluat (100%)',dose:_BIO_TPL_EN?'wiping':'stergere',contact_time:'30 sec',technique:_BIO_TPL_EN?'direct wiping with a cloth / wipe':'stergere directa cu laveta / servetel',protocol:_BIO_TPL_EN?'Virucidal against enveloped viruses at 30 sec. For small surfaces.':'Virucid anvelopat la 30 sec. Pentru suprafete mici.'},
      {use:'suprafete',level:'intermediar',concentration:_BIO_TPL_EN?'undiluted (100%)':'nediluat (100%)',dose:_BIO_TPL_EN?'wiping':'stergere',contact_time:'1 min',technique:_BIO_TPL_EN?'direct wiping':'stergere directa',protocol:_BIO_TPL_EN?'Bactericidal + yeasticidal + mycobactericidal at 1 min.':'Bactericid + levuricid + micobactericid la 1 min.'},
      {use:'suprafete',level:'intermediar',concentration:_BIO_TPL_EN?'undiluted (100%)':'nediluat (100%)',dose:_BIO_TPL_EN?'wiping':'stergere',contact_time:'2 min',technique:_BIO_TPL_EN?'direct wiping':'stergere directa',protocol:_BIO_TPL_EN?'Fungicidal (Aspergillus) at 2 min. FLAMMABLE - no fire / sparks.':'Fungicid Aspergillus la 2 min. INFLAMABIL - fara foc / scantei.'}
    ]
  },
  'tp2_supr_aldehide':{
    label:'TP2 - Suprafete: aldehide (glutaraldehida / formaldehida)',label_en:'TP2 - Surfaces: aldehydes (glutaraldehyde / formaldehyde)',
    keywords:['glutaraldehida','formaldehida','aldehida','glutar','glutaraldehyde','formaldehyde','aldehyde'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'Glutaraldehyde 2-2.5% / formaldehyde (restricted use)':'Glutaraldehida 2-2.5% / formaldehida (utilizare restrictionata)',
    validity_opened:{value:_BIO_TPL_EN?'14 days after activation (glutaraldehyde)':'14 zile dupa activare (glutaraldehida)',conditions:_BIO_TPL_EN?'5-30°C, covered container, PPE mandatory when handling':'5-30°C, recipient acoperit, EIP obligatoriu la manipulare'},
    warnings:['iritant','toxic','epp_obligatoriu','ventilatie','restrictii_legale'],water_req:'',
    usage_profiles:[
      {use:'suprafete',level:'inalt',concentration:_BIO_TPL_EN?'2-2.5% (activated, ready to use)':'2-2.5% (gata activata)',dose:_BIO_TPL_EN?'solution':'solutie',contact_time:'30-60 min',technique:_BIO_TPL_EN?'immersion or wiping with full PPE':'imersie sau stergere cu EIP complet',protocol:_BIO_TPL_EN?'Substance with legal CMR restrictions. PROFESSIONAL use. Sporicidal + mycobactericidal. Ventilation mandatory. Being replaced by peracetic acid / H2O2 (safer).':'Substanta cu restrictii legale CMR. Utilizare PROFESIONISTA. Sporicide + micobactericid. Ventilatie obligatorie. Tendinta de inlocuire cu acid peracetic / H2O2 (mai sigure).'}
    ]
  },
  'tp2_supr_oxidante':{
    label:'TP2 - Suprafete: oxidanti (H2O2 / acid peracetic)',label_en:'TP2 - Surfaces: oxidisers (H2O2 / peracetic acid)',
    keywords:['h2o2','peroxid','apa oxigenata','acid peracetic','peracetic','peroxizi','peroxide','hydrogen peroxide','peracetic acid'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'Hydrogen peroxide (H2O2) ± peracetic acid (PAA)':'Peroxid de hidrogen (H2O2) ± acid peracetic (PAA)',
    validity_opened:{value:_BIO_TPL_EN?'as per label; diluted sol.: max 24-48 hours':'conform eticheta; sol. diluate: max 24-48 ore',conditions:_BIO_TPL_EN?'5-30°C, closed container, away from sunlight':'5-30°C, recipient inchis, ferit de soare'},
    warnings:['iritant','coroziv'],water_req:'',
    usage_profiles:[
      {use:'suprafete',level:'intermediar',concentration:'0.5-1% H2O2',dose:_BIO_TPL_EN?'wiping / spraying':'stergere / pulverizare',contact_time:'5 min',technique:_BIO_TPL_EN?'direct wiping':'stergere directa',protocol:_BIO_TPL_EN?'Bactericidal + virucidal. Good compatibility with most materials. Breaks down into water + oxygen (no toxic residue).':'Bactericid + virucid. Compatibilitate buna cu majoritatea materialelor. Decompune in apa + oxigen (fara reziduu toxic).'},
      {use:'suprafete',level:'inalt',concentration:_BIO_TPL_EN?'2-3% H2O2 or 0.5% PAA':'2-3% H2O2 sau 0.5% PAA',dose:_BIO_TPL_EN?'solution':'solutie',contact_time:'10-30 min',technique:_BIO_TPL_EN?'wiping / immersion':'stergere / imersie',protocol:_BIO_TPL_EN?'Sporicidal + mycobactericidal. Modern alternative to aldehydes.':'Sporicide + micobactericid. Alternativa moderna la aldehide.'}
    ]
  },

  // ════════ TP2 - AER ════════
  'tp2_aer_nebulizare':{
    label:'TP2 - Aer: nebulizare (H2O2 / acid peracetic)',label_en:'TP2 - Air: fogging (H2O2 / peracetic acid)',
    keywords:['nebuli','nebulizare','aerosolizare','vapori','dry mist','fog','nebuliz','fogging','aerosoliz','vapour','vapor'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'H2O2 6% ± peracetic acid ± stabilisers':'H2O2 6% ± acid peracetic ± stabilizatori',
    validity_opened:{value:_BIO_TPL_EN?'6 months; diluted solution max 48 hours':'6 luni; solutie diluata max 48 ore',conditions:_BIO_TPL_EN?'5-30°C, away from fire':'5-30°C, ferit de foc'},
    warnings:['iritant','spatiu_inchis','personal_evacuat','ventilatie'],water_req:'',
    usage_profiles:[
      {use:'aer',level:'nebulizare',concentration:_BIO_TPL_EN?'as per manufacturer (typically 6% H2O2)':'conform producator (tipic 6% H2O2)',dose:_BIO_TPL_EN?'10 ml/m³ (typical)':'10 ml/mc (tipic)',contact_time:_BIO_TPL_EN?'30 min exposure':'30 min expunere',technique:_BIO_TPL_EN?'fogging with a dedicated device (dry mist / vapour)':'nebulizare cu aparat specializat (dry mist / vapor)',protocol:_BIO_TPL_EN?'Disinfection of air + inaccessible surfaces. CLOSED ROOM and STAFF EVACUATED mandatory. Ventilate for min. 30 min after exposure. Not to be used for wiping.':'Dezinfectie aer + suprafete inaccesibile. SPATIU INCHIS, PERSONAL EVACUAT obligatoriu. Aerisire min. 30 min dupa expunere. A nu se folosi pentru stergere.'}
    ]
  },
  'tp2_aer_uvgi':{
    label:'TP2 - Aer: UV-C germicidal (UVGI)',label_en:'TP2 - Air: UV-C germicidal (UVGI)',
    keywords:['uv','uv-c','ultraviolet','uvgi','lampa uv'],
    tp_hint:'TP2',default_um:'buc',
    active_substances:_BIO_TPL_EN?'UV-C radiation (254 nm) - germicidal lamp':'Radiatie UV-C (254 nm) - lampa germicidala',
    validity_opened:{value:_BIO_TPL_EN?'lamp life 8000-15000 hours':'durata bec 8000-15000 ore',conditions:_BIO_TPL_EN?'periodic irradiance check':'verificare iradianta periodica'},
    warnings:['toxic','spatiu_inchis','personal_evacuat'],water_req:'',
    usage_profiles:[
      {use:'aer',level:'uvgi',concentration:_BIO_TPL_EN?'irradiance min. 0.5 mW/cm² at the surface':'iradianta minim 0.5 mW/cm² la suprafata',dose:_BIO_TPL_EN?'dose min. 30 mJ/cm²':'doza min. 30 mJ/cm²',contact_time:_BIO_TPL_EN?'15-30 min (depending on the room)':'15-30 min (in functie de incapere)',technique:_BIO_TPL_EN?'fixed / mobile lamp in an unoccupied room':'lampa fixa / mobila in spatiu fara persoane',protocol:_BIO_TPL_EN?'NOT a chemical biocide, but sometimes included in IPC protocols. STAFF EVACUATED mandatory (UV-C is carcinogenic to skin/eyes). Check the lamp irradiance annually.':'NU este biocid chimic, dar uneori inclus in protocoalele IPC. PERSONAL EVACUAT obligatoriu (UV-C cancerigen pentru piele/ochi). Verifica iradianta lampii anual.'}
    ]
  },

  // ════════ TP2 - APA ════════
  'tp2_apa_sisteme':{
    label:'TP2 - Apa: tratare sisteme spital (clorinare / peroxizi)',label_en:'TP2 - Water: hospital system treatment (chlorination / peroxides)',
    keywords:['apa potabila','tratare apa','clorinare','clordioxid','sistem apa','drinking water','water treatment','chlorination','chlorine dioxide','water system'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'Chlorine / chlorine dioxide / H2O2 / colloidal silver':'Clor / clor dioxid / H2O2 / argint coloidal',
    validity_opened:{value:_BIO_TPL_EN?'depending on product type':'conform tip produs',conditions:_BIO_TPL_EN?'manufacturer-specific':'specific producator'},
    warnings:['iritant','restrictii_legale'],water_req:'',
    usage_profiles:[
      {use:'apa',level:'apa_sisteme',concentration:_BIO_TPL_EN?'as per tank calculation':'conform calcul rezervor',dose:_BIO_TPL_EN?'specific dose per litre of water':'doza specifica per litru apa',contact_time:_BIO_TPL_EN?'continuous / shock':'continuu / soc',technique:_BIO_TPL_EN?'automatic dosing or thermal / chemical shock':'dozare automata sau soc termic / chimic',protocol:_BIO_TPL_EN?'Disinfection of hospital drinking-water systems - prevention of Legionella, biofilms. Requires a special permit + residual chlorine monitoring. Thermal shock (60°C, 30 min) is the alternative to chemical treatment.':'Dezinfectie sisteme apa potabila spital - prevenire Legionella, biofilme. Necesita autorizatie speciala + monitoring rezidual clor. Soc termic (60°C, 30 min) este alternativa la chimic.'}
    ]
  },

  // ════════ TP2 - INSTRUMENTAR MEDICAL ════════
  'tp2_instr_imersie':{
    label:'TP2 - Instrumentar: imersie pentru dezinfectie (QAC / aldehide)',label_en:'TP2 - Instruments: immersion disinfection (QAC / aldehydes)',
    keywords:['imersie instrumentar','imersie instrument','solutie instrumentar','instrument immersion','instrument solution','immersion'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'QAC / DDAC / aldehydes (depending on product type)':'QAC / DDAC / aldehide (in functie de tip produs)',
    validity_opened:{value:_BIO_TPL_EN?'prepared sol.: as per manufacturer':'sol. preparata: conform producator',conditions:_BIO_TPL_EN?'covered tray, change every 24-48 hours':'cuva acoperita, schimb la 24-48 ore'},
    warnings:['iritant','epp_obligatoriu'],water_req:'',
    usage_profiles:[
      {use:'instrumentar',level:'imersie_instrumentar',concentration:_BIO_TPL_EN?'2% (20 ml/L water) typical':'2% (20 ml/L apa) tipic',dose:_BIO_TPL_EN?'full immersion':'imersie totala',contact_time:'10-15 min',technique:_BIO_TPL_EN?'full immersion in the tray':'imersie totala in cuva',protocol:_BIO_TPL_EN?'Intermediate-level disinfection for non-critical instruments. Precondition: prior mechanical cleaning. After immersion: rinse + dry.':'Dezinfectie de nivel intermediar pentru instrumente non-critice. Pre-conditie: curatare mecanica prealabila. Dupa imersie: clatire + uscare.'},
      {use:'instrumentar',level:'inalt',concentration:_BIO_TPL_EN?'2-3% (as per manufacturer)':'2-3% (conform producator)',dose:_BIO_TPL_EN?'full immersion':'imersie totala',contact_time:'60 min',technique:_BIO_TPL_EN?'full immersion':'imersie totala',protocol:_BIO_TPL_EN?'High-level disinfection - mycobactericidal + sporicidal. For semi-critical instruments (laryngoscope, etc.).':'Dezinfectie de nivel inalt - micobactericid + sporicide. Pentru instrumente semi-critice (laringoscop, etc.).'}
    ]
  },
  'tp2_instr_sterilizare_rece':{
    label:'TP2 - Instrumentar: sterilizare rece (acid peracetic / glutaraldehida)',label_en:'TP2 - Instruments: cold sterilisation (peracetic acid / glutaraldehyde)',
    keywords:['sterilizare rece','sterilizare la rece','acid peracetic','peracetic instrumentar','endoscopie','cold steril','endoscop'],
    tp_hint:'',default_um:'L',
    active_substances:_BIO_TPL_EN?'Stabilised peracetic acid (Cl. IIb) or glutaraldehyde 2%':'Acid peracetic stabilizat (Cl. IIb) sau glutaraldehida 2%',
    validity_opened:{value:_BIO_TPL_EN?'2% peracetic acid sol.: 30 hours; 1% sol.: 48 hours':'sol. 2% acid peracetic: 30 ore; sol. 1%: 48 ore',conditions:_BIO_TPL_EN?'warm water 35°C for preparation':'apa calda 35°C la preparare'},
    warnings:['iritant','epp_obligatoriu','ventilatie'],water_req:'calda_35',
    usage_profiles:[
      {use:'instrumentar',level:'sterilizare_rece',concentration:_BIO_TPL_EN?'2% (20 ml/L warm water 35°C)':'2% (20 ml/L apa calda 35°C)',dose:_BIO_TPL_EN?'full immersion':'imersie totala',contact_time:'10 min',technique:_BIO_TPL_EN?'full immersion in 2% solution':'imersie totala in solutie 2%',protocol:_BIO_TPL_EN?'1. Clean / wash the instruments according to the specific instructions. 2. Immerse completely for 10 min. 3. Remove ASEPTICALLY and rinse with STERILE WATER for min. 5 min. For endoscopes, surgical instruments, non-sterile dental equipment.':'1. Curatati / spalati instrumentele conform instructiunilor specifice. 2. Scufundati complet 10 min. 3. Indepartati STERIL si clatiti cu APA STERILA min. 5 min. Pentru endoscoape, instrumente chirurgicale, echipamente stomatologice nesterile.'}
    ]
  },
  'tp2_instr_decontaminare':{
    label:'TP2 - Instrumentar: decontaminare primara (pre-spalare)',label_en:'TP2 - Instruments: primary decontamination (pre-wash)',
    keywords:['decontaminare primara','pre-spalare','decontaminare instrumentar','pre-cleaning','precleaning','pre-soak','presoak','instrument decontamination'],
    tp_hint:'',default_um:'L',
    active_substances:_BIO_TPL_EN?'Peracetic acid 1% / diluted QAC / enzymatic detergent + disinfectant':'Acid peracetic 1% / QAC diluat / detergent enzimatic + dezinfectant',
    validity_opened:{value:_BIO_TPL_EN?'1% sol.: 48 hours':'sol. 1%: 48 ore',conditions:_BIO_TPL_EN?'covered tray':'cuva acoperita'},
    warnings:['iritant','epp_obligatoriu'],water_req:'calda_35',
    usage_profiles:[
      {use:'instrumentar',level:'decontaminare_primara',concentration:_BIO_TPL_EN?'1% (10 ml/L warm water 35°C)':'1% (10 ml/L apa calda 35°C)',dose:_BIO_TPL_EN?'immersion':'imersie',contact_time:'10 min',technique:_BIO_TPL_EN?'immersion immediately after use':'imersie imediata dupa utilizare',protocol:_BIO_TPL_EN?'1. Immerse the instruments IMMEDIATELY after use, WITHOUT prior washing, for 10 min. 2. Rinse with tap water for min. 5 min. Followed by mechanical cleaning, high-level disinfection and sterilisation if indicated.':'1. Scufundati instrumentele IMEDIAT dupa utilizare, FARA spalare prealabila, 10 min. 2. Clatiti cu apa de robinet min. 5 min. Urmat de curatare mecanica, dezinfectie de nivel inalt si sterilizare daca este indicat.'}
    ]
  },

  // ════════ TP2 - ECHIPAMENTE REUTILIZABILE ════════
  'tp2_echip_servetele':{
    label:'TP2 - Echipamente: servetele dezinfectante (monitoare, electrozi, manjete)',label_en:'TP2 - Equipment: disinfectant wipes (monitors, electrodes, cuffs)',
    keywords:['servetele','wipes','serv'],
    tp_hint:'TP2',default_um:'cutie',
    active_substances:_BIO_TPL_EN?'Wipes impregnated with QAC / alcohol / oxidisers':'Servetele impregnate cu QAC / alcool / oxidanti',
    validity_opened:{value:_BIO_TPL_EN?'2 months (as per label)':'2 luni (conform eticheta)',conditions:_BIO_TPL_EN?'5-30°C, packaging tightly closed':'5-30°C, ambalaj inchis etans'},
    warnings:[],water_req:'',
    usage_profiles:[
      {use:'echipamente',level:'intermediar',concentration:_BIO_TPL_EN?'as supplied':'ca atare',dose:_BIO_TPL_EN?'2 wipes/m²':'2 servetele/mp',contact_time:'5 min',technique:_BIO_TPL_EN?'direct wiping':'stergere directa',protocol:_BIO_TPL_EN?'Bactericidal + yeasticidal + fungicidal + virucidal. High-touch surfaces, equipment, small medical devices, patient bed.':'Bactericid + levuricid + fungicid + virucid. Suprafete frecvent atinse, echipamente, dispozitive medicale mici, patul pacientului.'},
      {use:'echipamente',level:'inalt',concentration:_BIO_TPL_EN?'as supplied':'ca atare',dose:_BIO_TPL_EN?'repeated wiping':'stergere repetata',contact_time:'60 min',technique:_BIO_TPL_EN?'repeated wiping':'stergere repetata',protocol:_BIO_TPL_EN?'Mycobactericidal + sporicidal at 60 min (depending on the product).':'Micobactericid + sporicide la 60 min (in functie de produs).'}
    ]
  },
  'tp2_echip_spray':{
    label:'TP2 - Echipamente: spray gata uz pentru echipamente medicale mici',label_en:'TP2 - Equipment: ready-to-use spray for small medical equipment',
    keywords:['spray echipamente','spray dezinfectant','aerosol','disinfectant spray','equipment spray'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'Alcohol / QAC (ready to use)':'Alcool / QAC (gata utilizare)',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:_BIO_TPL_EN?'away from fire':'ferit de foc'},
    warnings:['inflamabil'],water_req:'',
    usage_profiles:[
      {use:'echipamente',level:'intermediar',concentration:_BIO_TPL_EN?'undiluted':'nediluat',dose:_BIO_TPL_EN?'even spraying':'pulverizare uniforma',contact_time:'30 sec - 1 min',technique:_BIO_TPL_EN?'spray + wipe with a cloth':'pulverizare + stergere cu laveta',protocol:_BIO_TPL_EN?'For stethoscopes, blood-pressure cuffs, ECG electrodes, monitors. FLAMMABLE - keep away from an active defibrillator.':'Pentru stetoscop, manjete tensiometru, electrozi ECG, monitoare. INFLAMABIL - departe de defibrillator activ.'}
    ]
  },
  'tp2_echip_lenjerie':{
    label:'TP2 - Echipamente: dezinfectant lenjerie (spalatorie spital)',label_en:'TP2 - Equipment: linen disinfectant (hospital laundry)',
    keywords:['lenjerie','rufe','spalatorie','detergent dezinfectant','rufa contaminata','laundry','linen'],
    tp_hint:'TP2',default_um:'L',
    active_substances:_BIO_TPL_EN?'Disinfectant detergent (QAC / oxidisers / chlorine)':'Detergent dezinfectant (QAC / oxidanti / clor)',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:'5-30°C'},
    warnings:['iritant'],water_req:'calda_50',
    usage_profiles:[
      {use:'lenjerie',level:'lenjerie',concentration:_BIO_TPL_EN?'as per manufacturer (per kg of linen)':'conform producator (per kg lenjerie)',dose:_BIO_TPL_EN?'dose per machine drum':'doza per cuva masina',contact_time:_BIO_TPL_EN?'min. 10 min in the cycle':'min. 10 min in ciclu',technique:_BIO_TPL_EN?'automated washing in industrial laundry machines':'spalare automatizata in masini industriale spalatorie',protocol:_BIO_TPL_EN?'Chemo-thermal (60-90°C) or cold chemical disinfection for linen contaminated with body fluids. Infectious linen: separate cycle according to HACCP/IPC standards.':'Dezinfectie chimica termica (60-90°C) sau chimica la rece pentru lenjerie contaminata cu lichide biologice. Lenjerie infectioasa: ciclu separat dupa standarde HACCP/IPC.'}
    ]
  },

  // ════════ TP4 - CONTACT ALIMENTE ════════
  'tp4_alim_clor':{
    label:'TP4 - Alimente: clor alimentar (bucatarie, ambalaje)',label_en:'TP4 - Food: food-grade chlorine (kitchen, packaging)',
    keywords:['clor alimentar','hipoclorit alimentar','tablete clor alimente','food chlorine','food-grade chlorine','kitchen chlorine','food'],
    tp_hint:'TP4',default_um:'tablete',
    active_substances:_BIO_TPL_EN?'Sodium hypochlorite / NaDCC - food-grade':'Hipoclorit de sodiu / DCCNa - food-grade',
    validity_opened:{value:_BIO_TPL_EN?'prepared sol.: immediately':'sol. preparata: imediat',conditions:_BIO_TPL_EN?'cold water, clean container':'apa rece, recipient curat'},
    warnings:['iritant','foodgrade'],water_req:'rece',
    usage_profiles:[
      {use:'alimente',level:'intermediar',concentration:_BIO_TPL_EN?'200 ppm active chlorine (as per manufacturer)':'200 ppm clor activ (conform producator)',dose:_BIO_TPL_EN?'immersion / wiping of contact surfaces':'imersie / stergere suprafete contact',contact_time:'5-10 min',technique:_BIO_TPL_EN?'wiping / immersion':'stergere / imersie',protocol:_BIO_TPL_EN?'Disinfection of kitchen surfaces + utensils. Rinse with drinking water after exposure. Food compatibility verified.':'Dezinfectie suprafete + ustensile bucatarie. Clatire cu apa potabila dupa expunere. Compatibilitate alimentara verificata.'}
    ]
  },
  'tp4_alim_qac':{
    label:'TP4 - Alimente: QAC food-grade (bucatarie)',label_en:'TP4 - Food: food-grade QAC (kitchen)',
    keywords:['qac alimentar','amoniu cuaternar food','dezinfectant bucatarie','food qac','qac food','kitchen disinfectant','food'],
    tp_hint:'TP4',default_um:'L',
    active_substances:_BIO_TPL_EN?'Food-grade QAC (authorised for food contact)':'QAC food-grade (autorizate pentru contact alimentar)',
    validity_opened:{value:_BIO_TPL_EN?'6 months':'6 luni',conditions:'5-30°C'},
    warnings:['iritant','foodgrade'],water_req:'',
    usage_profiles:[
      {use:'alimente',level:'intermediar',concentration:_BIO_TPL_EN?'as per manufacturer (typically 200 ppm)':'conform producator (tipic 200 ppm)',dose:_BIO_TPL_EN?'spraying / wiping':'pulverizare / stergere',contact_time:'5 min',technique:_BIO_TPL_EN?'spraying + wiping':'pulverizare + stergere',protocol:_BIO_TPL_EN?'Disinfection of kitchen surfaces. Food compatibility verified. Rinsing optional depending on the product.':'Dezinfectie suprafete bucatarie. Compatibilitate alimentara verificata. Clatire optionala in functie de produs.'}
    ]
  },

  // ════════ TP14 - RODENTICIDE ════════
  'tp14_rodenticide':{
    label:'TP14 - Rodenticide (control rozatoare)',label_en:'TP14 - Rodenticides (rodent control)',
    keywords:['rodenticid','raticid','soareci','sobolani','rozatoare','rodenticide','rodent','mouse','mice'],
    tp_hint:'TP14',default_um:'kg',
    active_substances:_BIO_TPL_EN?'Anticoagulants (coumarins / indandiones) or acute (zinc phosphide)':'Anticoagulante (cumarinice / indandione) sau acute (zinc fosfid)',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:_BIO_TPL_EN?'store in a closed box, out of reach of children / animals':'depozitare in cutie inchisa, ferit de copii / animale'},
    warnings:['toxic','restrictii_legale','epp_obligatoriu'],water_req:'',
    usage_profiles:[
      {use:'ddd',level:'rodenticid',concentration:_BIO_TPL_EN?'as per product (ready to use)':'conform produs (gata utilizare)',dose:_BIO_TPL_EN?'bait at fixed points (secured stations)':'momela in puncte fixe (statii securizate)',contact_time:_BIO_TPL_EN?'continuous monitoring':'monitoring permanent',technique:_BIO_TPL_EN?'placement in secured rodenticide stations':'plasare in statii rodenticide securizate',protocol:_BIO_TPL_EN?'Only through a licensed pest-control contractor under contract. Secured stations (NOT in wards). Monthly monitoring + reporting. CMR substances.':'Numai prin firma autorizata DDD cu contract. Statii securizate (NU in sectii). Monitoring + raportare lunar. Substante CMR.'}
    ]
  },

  // ════════ TP18 - INSECTICIDE ════════
  'tp18_insecticide':{
    label:'TP18 - Insecticide (control insecte: muste, gandaci, capuse)',label_en:'TP18 - Insecticides (insect control: flies, cockroaches, ticks)',
    keywords:['insecticid','dezinsectie','muste','gandaci','capuse','plosnite','insecticide','pest control','cockroach','flies','ticks','bed bug'],
    tp_hint:'TP18',default_um:'L',
    active_substances:_BIO_TPL_EN?'Pyrethroids / neonicotinoids / IGR (insect growth regulators)':'Piretroide / neonicotinoide / IGR (regulatori crestere insecte)',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:_BIO_TPL_EN?'store in a secured area':'depozitare in spatiu securizat'},
    warnings:['toxic','iritant','restrictii_legale','epp_obligatoriu','ventilatie'],water_req:'',
    usage_profiles:[
      {use:'ddd',level:'insecticid',concentration:_BIO_TPL_EN?'as per manufacturer':'conform producator',dose:_BIO_TPL_EN?'spraying / fumigation / baits':'pulverizare / fumigare / momele',contact_time:_BIO_TPL_EN?'variable exposure + re-entry interval':'expunere variabila + interval reintrare',technique:_BIO_TPL_EN?'air/surface spraying or baits':'pulverizare aer/suprafete sau momele',protocol:_BIO_TPL_EN?'Only through a licensed pest-control contractor. Staff evacuated for the duration + specific re-entry interval. Treatment documentation mandatory.':'Numai prin firma autorizata DDD. Evacuare personal pe durata + interval re-intrare specific. Documentatie tratament obligatorie.'}
    ]
  },

  // ════════ TP22 - FLUIDE IMBALSAMARE ════════
  'tp22_imbalsamare':{
    label:'TP22 - Fluide imbalsamare (morga / taxidermie)',label_en:'TP22 - Embalming fluids (mortuary / taxidermy)',
    keywords:['imbalsamare','formaldehida','fluid imbalsam','morga','embalming','mortuary'],
    tp_hint:'TP22',default_um:'L',
    active_substances:_BIO_TPL_EN?'Formaldehyde / glutaraldehyde / methanol':'Formaldehida / glutaraldehida / metanol',
    validity_opened:{value:_BIO_TPL_EN?'as per label':'conform eticheta',conditions:_BIO_TPL_EN?'5-30°C, away from fire':'5-30°C, ferit de foc'},
    warnings:['toxic','inflamabil','restrictii_legale','epp_obligatoriu','ventilatie'],water_req:'',
    usage_profiles:[
      {use:'altele',level:'imbalsamare',concentration:_BIO_TPL_EN?'depending on fluid type':'conform tip fluid',dose:_BIO_TPL_EN?'specific volume per body/specimen':'volum specific corp/proba',contact_time:_BIO_TPL_EN?'prolonged exposure':'expunere prelungita',technique:_BIO_TPL_EN?'arterial injection / immersion':'injectie arteriala / imersie',protocol:_BIO_TPL_EN?'Qualified mortuary / pathology staff only. Ventilation mandatory. Full PPE (mask with chemical filter). CMR substances.':'Numai personal calificat morga / patologie. Ventilatie obligatorie. EIP complet (masca cu filtru chimic). Substante CMR.'}
    ]
  }

}}
var _BIO_TPL_BY_LANG={en:_bioUsageTemplates(true),ro:_bioUsageTemplates(false)};
Object.defineProperty(typeof globalThis!=='undefined'?globalThis:window,'BIO_USAGE_TEMPLATES',{configurable:true,
  get:function(){return _BIO_TPL_BY_LANG[(typeof _seedEn==='function'?_seedEn():(typeof COUNTRY!=='undefined'&&COUNTRY.app&&COUNTRY.app.defaultLang==='en'))?'en':'ro']}});
