import {workspace} from './local'
export type Item=Record<string,string>
export const initial=workspace.records
export const topics=['Multimodal prediction','Recommendations','Explainable AI','Decision support','Other research','Background']
export const colors=['#4668ec','#19b49d','#9870ed','#f5a34d','#639bbc','#a4afc1']
export const years=Array.from({length:11},(_,i)=>String(2016+i))
export const matrixYears=[...years].reverse().concat(['2015','2012'])
export const statuses=['Unread','Read next','Reading','Completed']
export const progress=['Proposed','Ongoing','Unverified','Completed']
export const reviewed=['Peer-reviewed','Pending verification','Preprint','Other','Retracted']
export const labels:Item={
 title:'Title',authors:'Authors',year:'Year',venue:'Venue',dataset:'Dataset',focus:'Research focus',review:'Publication status',state:'Status',kind:'Study design',url:'Source URL',doi:'DOI',details:'Volume, issue and pages',origin:'Source notes',
 population:'Population',modalities:'Modalities',task:'Task',method:'Method',baselines:'Baselines',metrics:'Metrics',validation:'Validation strategy',finding:'Findings',explain:'Explainability',uncertainty:'Uncertainty',fairness:'Fairness',privacy:'Privacy',clinical:'Clinical validity',limitations:'Limitations',repro:'Reproducibility',gap:'Research gaps',notes:'My notes',frequency:'Measurement frequency',labels:'Labels',access:'Access conditions',fit:'Use and limitations',size:'Sample size',description:'Description',protocol:'Protocol and baselines',results:'Results',artifact:'Run ID, commit or evidence',refs:'Supporting papers',links:'Objectives'
}
export const groups:Record<string,string[]>={
 'Publication':['authors','year','venue','details','doi','url','kind','review','focus','state','origin'],
 'Study design':['dataset','population','modalities','task','method','baselines','metrics','validation','finding'],
 'Trust and clinical evidence':['explain','uncertainty','fairness','privacy','clinical'],
 'Critical appraisal':['limitations','repro','gap','notes']
}
export const fields:Record<string,string[]>={
 paper:Object.values(groups).flat(),dataset:['size','population','modalities','labels','frequency','access','state','fit','url','notes'],
 experiment:['state','dataset','protocol','metrics','results','artifact','notes'],
 objective:['state','description','metrics','notes'],question:['state','metrics','notes'],gap:['state','metrics','notes']
}
export const plural:Item={roadmap:'Research roadmap',files:'Paper files',excel:'Excel sources',paper:'Literature matrix',dataset:'Datasets',objective:'Objectives',question:'Research questions',gap:'Gap mapping',experiment:'Experiments',next:'Read next',completed:'Completed',rank:'Ranked shortlist'}
export const options:Record<string,string[]>={paper:statuses,experiment:progress,objective:['Candidate','Adopted','Retired'],question:['Proposed','Active','Answered'],gap:['Proposed','Under review','Supported','Retired'],dataset:['Access unconfirmed','Requested','Accessible','Unavailable']}
export function ids(s?:string){return s?.split(',').filter(Boolean)||[]}
export function unique(s:string[]){return [...new Set(s.filter(Boolean))]}
export function split(s?:string){return s?.split(',').map(x=>x.trim()).filter(Boolean)||[]}
export function source(p:Item){const url=p.doi?'https://doi.org/'+p.doi.replace(/^(doi:\s*|https?:\/\/(dx\.)?doi\.org\/)/i,''):p.url;return /^https?:\/\//i.test(url||'')?url:''}
export function shortAuthor(p:Item){const name=p.authors?.split(',')[0]?.split(' and ')[0].replace(/^([\p{Lu}][.\- ]+)+/u,'').replace(' et al.','')||'';return name?name+(/,|et al\./.test(p.authors)?' et al.':p.authors.includes(" and ")?' & '+p.authors.split(' and ')[1].replace(/^([\p{Lu}][.\- ]+)+/u,''):''):'Author pending'}
export function citation(p:Item,n=1){
 if(p.review==='Retracted')return '['+n+'] RETRACTED. Excluded from citations. '+p.title+' '+(p.notice||'')
 const venue=/^(ACM (AVEC|UbiComp|ICMI)|Interspeech|NeurIPS|MLHC|CHIL|CLEF|LREC|ClinicalNLP|CLPsych|Findings of ACL|Findings of EMNLP)/.test(p.venue)?'in Proc. '+p.venue:p.venue
 return '['+n+'] '+[p.authors,'“'+p.title.replace(/\.$/,'')+',” '+(venue||''),p.details,p.year].filter(Boolean).join(', ').replace(',” ,',',”')+'.'+(p.doi?' doi: '+p.doi+'.':source(p)?' [Online]. Available: '+source(p):'')
}
function sentence(s:string){return /[.?!]$/.test(s.trim())?s.trim():s.trim()+'.'}
function reference(s:string,n=1){return sentence(s).replace(/[.]$/,'')+' ['+n+'].'}
export function summary(p:Item){
 if(p.review==='Retracted')return 'Retracted publication. Excluded from evidence summaries.'
 const opening=[p.task,p.dataset].filter(Boolean).join(' · ')
 const method=p.method?[p.method,p.validation].filter(Boolean).join(', '):p.validation
 const body=[p.finding,p.limitations].filter(Boolean).map(sentence).join(' ')
 const text=[opening,method&&sentence(method),body].filter(Boolean).join('\n')||'Add a task, method or finding to generate a summary.'
 return p.review==='Peer-reviewed'?text:p.review+' · Check original before citing.\n'+text
}
export function gapText(p:Item){
 const parts=[p.finding&&reference(p.finding),p.limitations&&sentence(p.limitations),p.gap&&'Proposed research gap\n'+sentence(p.gap)]
 return parts.filter(Boolean).join(' ')||'Record a finding and a limitation to draft a gap.'
}
export const focusOptions=['PhD priorities',...topics.slice(0,4)]
export function ranking(p:Item,bias:string){
 const direct=p.focus===topics[1]||p.focus===topics[3]
 const axes=ids(p.links)
 const why: [number,string][]=[
 [bias==='PhD priorities'?direct?30:20:p.focus===bias?30:5,'topic fit'],
 [Math.min(20,axes.length*10),'objective links'],
 [/DAIC|GLOBEM|StudentLife|WESAD|eRisk|MIMIC-IV|NEON|IntelliCare|Innowell|JITAI|PETRUSHKA/i.test(p.dataset)?15:0,'target dataset'],
 [p.validation&&p.baselines&&p.metrics?10:0,'evaluation fields'],
 [p.fairness||p.uncertainty||p.explain?10:0,'trust evidence'],
 [/IEEE Transactions|ACM |NeurIPS|EMNLP/.test(p.venue)?5:0,'venue priority'],
 [Number(p.year)>=2024?10:Number(p.year)>=2021?5:0,'recency']
 ]
 return {score:why.reduce((a,b)=>a+b[0],0),reason:why.filter(t=>t[0]).map(t=>t[0]+' '+t[1]).join(' · ')}
}
export function gapEvidence(p:Item,refs:Item[]){
 refs=refs.filter(x=>x.review==='Peer-reviewed'&&x.finding)
 if(!refs.length)return 'Link a peer-reviewed paper with a recorded finding before drafting an evidence statement.'
 return [refs.map((x,i)=>x.finding?reference(x.finding,i+1):'').filter(Boolean).join(' '),p.title,p.metrics?'Measure the outcome using '+sentence(p.metrics):'Choose a measure.',refs.map((x,i)=>citation(x,i+1)).join('\n')].join('\n\n').trim()
}
export const venues:Item={'IEEE Transactions on Neural Networks and Learning Systems':'IEEE TNNLS','IEEE Transactions on Affective Computing':'IEEE TAFFC','International Journal of Medical Informatics':'Int. J. Med. Inform.','Methods of Information in Medicine':'Methods Inf. Med.','npj Digital Medicine':'npj Digital Med.','JMIR Formative Research':'JMIR Form. Res.','Frontiers in Psychiatry':'Front. Psychiatry','Findings of EMNLP':'EMNLP Findings','NeurIPS Datasets and Benchmarks':'NeurIPS','Computers in Biology and Medicine':'Comput. Biol. Med.','Journal of Medical Internet Research':'JMIR','Psychiatric Rehabilitation Journal':'Psychiatr. Rehabil. J.'}
export function download(name:string,data:string,mime:string){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:mime}));a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
export function csv(rows:Item[],columns:string[]){
 const escape=(s:string)=>'"'+(/^[=+@\-\t\r]/.test(s)? "'":'')+s.replace(/"/g,'""')+'"'
 return '\uFEFF'+[columns.map(c=>labels[c]||c),...rows.map(r=>columns.map(c=>r[c]||''))].map(row=>row.map(escape).join(',')).join('\r\n')
}

