// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Data — GERMENI_LIST
// ═════════════════════════════════════════════════════════════

const GERMENI_LIST=[
{get g(){return CFG.lang==='en'?'Gram-positive cocci':'Cocci Gram-pozitivi'},items:[
{c:'STAAUR',n:'Staphylococcus aureus'},{c:'STAEPI',n:'Staphylococcus epidermidis'},{c:'STAHAE',n:'Staphylococcus haemolyticus'},{c:'STACNS',n:'Staphylococci Coag-neg. nespecificati'},{c:'STAOTH',n:'Alti Stafilococci CNS'},{c:'STANSP',n:'Staphylococcus spp. nespecificat'},
{c:'STRPNE',n:'Streptococcus pneumoniae'},{c:'STRAGA',n:'Streptococcus agalactiae (B)'},{c:'STRPYO',n:'Streptococcus pyogenes (A)'},{c:'STRHCG',n:'Alti Streptococci hemolitici (C/G)'},{c:'STROTH',n:'Streptococcus spp. altii'},{c:'STRNSP',n:'Streptococcus spp. nespecificat'},
{c:'ENCFAE',n:'Enterococcus faecalis'},{c:'ENCFAI',n:'Enterococcus faecium'},{c:'ENCOTH',n:'Enterococcus spp. altii'},{c:'ENCNSP',n:'Enterococcus spp. nespecificat'},
{c:'GPCNSP',n:'Cocci Gram-pozitivi nespecificati'},{c:'GPCOTH',n:'Alti cocci Gram-pozitivi'}]},
{get g(){return CFG.lang==='en'?'Gram-negative cocci':'Cocci Gram-negativi'},items:[
{c:'MORCAT',n:'Moraxella catharralis'},{c:'MOROTH',n:'Moraxella spp. altii'},{c:'MORNSP',n:'Moraxella spp. nespecificat'},
{c:'NEIMEN',n:'Neisseria meningitidis'},{c:'NEIOTH',n:'Neisseria spp. altii'},{c:'NEINSP',n:'Neisseria spp. nespecificat'},
{c:'GNCNSP',n:'Cocci Gram-negativi nespecificati'},{c:'GNCOTH',n:'Alti cocci Gram-negativi'}]},
{get g(){return CFG.lang==='en'?'Gram-positive bacilli':'Bacili Gram-pozitivi'},items:[
{c:'CORSPP',n:'Corynebacterium spp.'},{c:'BACSPP',n:'Bacillus spp.'},{c:'LACSPP',n:'Lactobacillus spp.'},{c:'LISMON',n:'Listeria monocytogenes'},
{c:'GPBNSP',n:'Bacili Gram-pozitivi nespecificati'},{c:'GPBOTH',n:'Alti bacili Gram-pozitivi'}]},
{g:'Enterobacteriaceae',items:[
{c:'CITFRE',n:'Citrobacter freundii'},{c:'CITDIV',n:'Citrobacter koseri'},{c:'CITOTH',n:'Citrobacter spp. altii'},{c:'CITNSP',n:'Citrobacter spp. nespecificat'},
{c:'ENBCLO',n:'Enterobacter cloacae'},{c:'ENBAER',n:'Enterobacter aerogenes/Klebsiella aerogenes'},{c:'ENBAGG',n:'Enterobacter agglomerans'},{c:'ENBSAK',n:'Enterobacter sakazakii'},{c:'ENBGER',n:'Enterobacter gergoviae'},{c:'ENBOTH',n:'Enterobacter spp. altii'},{c:'ENBNSP',n:'Enterobacter spp. nespecificat'},
{c:'ESCCOL',n:'Escherichia coli'},
{c:'KLEAER',n:'Klebsiella aerogenes'},{c:'KLEPNE',n:'Klebsiella pneumoniae complex'},{c:'KLEOXY',n:'Klebsiella oxytoca'},{c:'KLEOTH',n:'Klebsiella spp. altii'},{c:'KLENSP',n:'Klebsiella spp. nespecificati'},
{c:'PRTMIR',n:'Proteus mirabilis'},{c:'PRTVUL',n:'Proteus vulgaris'},{c:'PRTOTH',n:'Proteus spp. altii'},{c:'PRTNSP',n:'Proteus spp. nespecificati'},
{c:'SERMAR',n:'Serratia marcescens'},{c:'SERLIQ',n:'Serratia liquefaciens'},{c:'SEROTH',n:'Serratia spp. altii'},{c:'SERNSP',n:'Serratia spp. nespecificat'},
{c:'HAFSPP',n:'Hafnia spp.'},{c:'MOGSPP',n:'Morganella spp.'},{c:'PRVSPP',n:'Providencia spp.'},
{c:'SALENT',n:'Salmonella enteritidis'},{c:'SALTYP',n:'Salmonella typhi/paratyphi'},{c:'SALTYM',n:'Salmonella typhimurium'},{c:'SALNSP',n:'Salmonella spp. nespecificati'},{c:'SALOTH',n:'Salmonella spp. altii'},
{c:'SHISPP',n:'Shigella spp.'},{c:'YERSPP',n:'Yersinia spp.'},{c:'ETBOTH',n:'Alte enterobacteriaceae'},{c:'ETBNSP',n:'Enterobacteriaceae nespecificat'}]},
{get g(){return CFG.lang==='en'?'Non-fermenting Gram-negative bacilli':'Bacili Gram-negativi non-fermentativi'},items:[
{c:'ACIBAU',n:'Acinetobacter baumannii'},{c:'ACICAL',n:'Acinetobacter calcoaceticus'},{c:'ACIHAE',n:'Acinetobacter haemolyticus'},{c:'ACILWO',n:'Acinetobacter lwoffii'},{c:'ACIOTH',n:'Acinetobacter spp. altii'},{c:'ACINSP',n:'Acinetobacter spp. nespecificat'},
{c:'PSEAER',n:'Pseudomonas aeruginosa'},{c:'STEMAL',n:'Stenotrophomonas maltophilia'},{c:'BURCEP',n:'Burkholderia cepacia'},{c:'PSEOTH',n:'Fam. Pseudomonadaceae altii'},{c:'PSENSP',n:'Fam. Pseudomonadaceae nespecificat'},
{c:'HAEINF',n:'Haemophilus influenzae'},{c:'HAEPAI',n:'Haemophilus parainfluenzae'},{c:'HAEOTH',n:'Haemophilus spp. altii'},{c:'HAENSP',n:'Haemophilus spp. nespecificat'},
{c:'LEGSPP',n:'Legionella spp.'},{c:'ACHSPP',n:'Achromobacter spp.'},{c:'AEMSPP',n:'Aeromonas spp.'},{c:'AGRSPP',n:'Agrobacterium spp.'},{c:'ALCSPP',n:'Alcaligenes spp.'},{c:'CAMSPP',n:'Campylobacter spp.'},{c:'FLASPP',n:'Flavobacterium spp.'},{c:'GARSPP',n:'Gardnerella spp.'},{c:'HELPYL',n:'Helicobacter pylori'},{c:'PASSPP',n:'Pasteurella spp.'},
{c:'GNBNSP',n:'Bacili Gram-negativi nespecificati'},{c:'GNBOTH',n:'Alti bacili Gram-negativi'}]},
{get g(){return CFG.lang==='en'?'Anaerobes':'Anaerobi'},items:[
{c:'BATFRA',n:'Bacteroides fragilis'},{c:'BATOTH',n:'Alte Bacteroides'},
{c:'CLODIF',n:'Clostridioides difficile'},{c:'CLOOTH',n:'Alti Clostridioides'},
{c:'PROSPP',n:'Propionibacterium spp.'},{c:'PRESPP',n:'Prevotella spp.'},
{c:'ANANSP',n:'Anaerobe nespecificate'},{c:'ANAOTH',n:'Alte anaerobe'}]},
{get g(){return CFG.lang==='en'?'Mycobacteria and atypical organisms':'Mycobacterii si atipice'},items:[
{c:'MYCATY',n:'Mycobacterium atipic'},{c:'MYCTUB',n:'Mycobacterium tuberculosis complex'},
{c:'CHLSPP',n:'Chlamydia spp.'},{c:'MYPSPP',n:'Mycoplasma spp.'},{c:'ACTSPP',n:'Actinomyces spp.'},{c:'NOCSPP',n:'Nocardia spp.'},{c:'BCTOTH',n:'Alte bacterii'}]},
{g:'Fungi',items:[
{c:'CANALB',n:'Candida albicans'},{c:'CANGLA',n:'Candida glabrata'},{c:'CANKRU',n:'Candida krusei'},{c:'CANPAR',n:'Candida parapsilosis'},{c:'CANTRO',n:'Candida tropicalis'},{c:'CANOTH',n:'Candida spp. altii'},{c:'CANNSP',n:'Candida spp. nespecificat'},
{c:'ASPFUM',n:'Aspergillus fumigatus'},{c:'ASPNIG',n:'Aspergillus niger'},{c:'ASPOTH',n:'Aspergillus spp. altii'},{c:'ASPNSP',n:'Aspergillus spp. nespecificat'},
{c:'YEAOTH',n:'Alte drojdii'},{c:'FUNOTH',n:'Alti Fungi'},{c:'FILOTH',n:'Alte Filamente'},{c:'PAROTH',n:'Alti paraziti'}]},
{get g(){return CFG.lang==='en'?'Viruses':'Virusuri'},items:[
{c:'VIRADV',n:'Adenovirus'},{c:'VIRCMV',n:'Citomegalovirus (CMV)'},{c:'VIRCOV',n:'SARS-CoV-2'},{c:'VIRENT',n:'Enterovirusuri'},
{c:'VIRHAV',n:'Virus Hepatitis A'},{c:'VIRHBV',n:'Virus Hepatitis B'},{c:'VIRHCV',n:'Virus Hepatitis C'},{c:'VIRHSV',n:'Virus Herpes simplex'},{c:'VIRHIV',n:'HIV'},
{c:'VIRINA',n:'Virus Influenza A'},{c:'VIRINB',n:'Virus Influenza B'},{c:'VIRINC',n:'Virus Influenza C'},
{c:'VIRNOR',n:'Norovirus'},{c:'VIRPIV',n:'Parainfluenzavirusuri'},{c:'VIRRSV',n:'Virus respirator sincitial (RSV)'},{c:'VIRRHI',n:'Rinovirus'},{c:'VIRROT',n:'Rotavirus'},{c:'VIRSAR',n:'Virusul SARS'},{c:'VIRVZV',n:'Virusul Varicello-zoosterian'},
{c:'VIRNSP',n:'Virus nespecificat'},{c:'VIROTH',n:'Alte virusuri'}]},
{g:'Special',items:[
{c:'_NONID',get n(){return CFG.lang==='en'?'Unidentified microorganism':'Microorganism neidentificat'}},{c:'_NOEXA',get n(){return CFG.lang==='en'?'No microbiological examination':'Fara examinare microbiologica'}},{c:'_STERI',get n(){return CFG.lang==='en'?'Sterile result':'Rezultat steril'}},{c:'_NA',get n(){return CFG.lang==='en'?'Result not available':'Rezultat indisponibil'}}]}
];
