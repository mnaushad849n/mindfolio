import type {Item} from './model'
import {workspace} from './local'
const {books,flags,cross}=workspace
export type Pointer={pdf?:number,row?:number[]}
export type Entry=Pointer & {title:string,year:string,source:string,label:string,details:string,text:string,blocked?:string,draft?:Item,p?:PaperFile,fields?:string[],head?:string[],tab?:string}
export type PaperFile={n:number,title:string,name:string,year:string,doi:string,url:string,arxiv:string,sha:string,start:number,length:number,compressed:boolean,pages:number,refs:number[][],marks:Record<string,number[]>,label:string}
export type Sheet={b:number,s:number,head:string[],tab:string,rows:string[][]}
export const {names,captions,zip}=workspace
export const library=(id:string)=>'https://chatgpt.com/library?file_id='+encodeURIComponent(id)+'&account_id=personal'
export const citePath=(i:number)=>library(books[i].id)
export const normalize=(s='')=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
const warnings=flags as Record<string,string>
export const warning=(title:string,doi='')=>warnings[doi.toLowerCase()]||warnings[normalize(title)]||''
export const indexLinks=(p:Item)=>{
 const known=(cross as Record<string,{number:number,rows:number[][]}>)[p.id]
 const pdf=Number(p.archiveId)||known?.number
 const rows=known?.rows||[]
 return {pdf,rows:p.sheetId?[p.sheetId.split('-').map(Number),...rows]:rows}
}
const cleanDOI=(s='')=>s.trim().toLowerCase().replace(/^(doi:\s*|https?:\/\/(dx\.)?doi\.org\/)/i,'').replace(/[.,;]+$/,'')
const titleId=(s='')=>s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
function arxivId(x:Item){return [x.url,x.doi,x.origin].join(' ').match(/(?:arxiv\.org\/(?:abs|pdf)\/|arxiv[:.]\s*)(\d{4}\.\d{4,5})/i)?.[1]}
export function samePaper(a:Item,b:Item){
 const doi=cleanDOI(a.doi||(/doi\.org\//i.test(a.url)?a.url:''))
 const other=cleanDOI(b.doi||(/doi\.org\//i.test(b.url)?b.url:''))
 return !!((doi&&doi===other)||(titleId(a.title)&&titleId(a.title)===titleId(b.title))||(a.archiveId&&a.archiveId===b.archiveId)||(arxivId(a)&&arxivId(a)===arxivId(b)))
}
export function existing(entries:Item[]){
 const map=new Map<string,Item>()
 for(const p of entries)if(p.type==='paper'){
  if(p.doi)map.set(cleanDOI(p.doi),p)
  if(indexLinks(p).pdf)map.set('a'+indexLinks(p).pdf,p)
  if(p.title)map.set(normalize(p.title),p)
  if(p.archiveId)map.set('a'+p.archiveId,p)
  if(p.sheetId)map.set('s'+p.sheetId,p)
 }
 return (r:Entry)=>map.get(r.draft?.doi?.toLowerCase()||'')||map.get(normalize(r.title))||map.get(r.pdf?'a'+r.pdf:'s'+r.row?.join('-'))
}
const limit=(y:string)=>/^\d{4}$/.test(y)&&(+y<2016||+y>2026)?'Outside 2016–2026':''
const doi=(s='')=>s.match(/10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/i)?.[0].replace(/[.,;]+$/,'')||''
const clean=(s='')=>s.replace(/\*+/g,'').trim()
const brief=(s='')=>clean(s).split(/\s+/).slice(0,30).join(' ')
function fromSheet({b,s,tab,head,rows}:Sheet):Entry[]{
 return rows.map(raw=>{
  const r=raw.map(c=>String(c??'')),n=Number(r[0])
  let title=brief(r.slice(1).find(x=>x.length>7)||r.slice(1).join(' · ')),draft:Item|undefined,year='',label='Worksheet',details=brief(r.slice(2).filter(x=>x&&!title.includes(x)).join(' · ')),blocked=''
  if(b===1&&s>1&&n>=7){
   title=r[4];year=tab;label=r[3];details=[r[6],r[7],'PMID '+r[2]].join(' · ')
   draft={authors:r[6],venue:r[7],kind:r[8],doi:doi(r[14]),url:'https://pubmed.ncbi.nlm.nih.gov/'+r[2]+'/'}
   if(!['Check record','Protocol / design'].includes(label))blocked=label
  }else if(b===2&&s===11&&n>=7){
   title=r[6];year=r[3];label='Appraisal';details=r[2]+' · '+r[7]+' · '+r[8]
   draft={authors:r[7],venue:r[8],kind:r[5],population:r[10],task:r[9],method:r[11],metrics:r[12],finding:r[13],limitations:r[14],notes:r[15],gap:r[16],doi:doi(r[17]),repro:r[19],url:r[18]?'https://pubmed.ncbi.nlm.nih.gov/'+r[18]+'/':''}
  }else if(b===3&&s===1&&n>=7){
   title=clean(r[6]);year=/^20\d\d$/.test(r[8])?r[8]:'';label=n===7?'Synthesis':'Matrix record';details=r[2]+' · '+brief(r[9])
   if(n>7)draft={authors:clean(r[7]),venue:clean(r[9]),kind:r[10],population:clean(r[14]),modalities:clean(r[15]),task:clean(r[13]),method:clean(r[16]),metrics:clean(r[17]),limitations:clean(r[18]),gap:clean(r[19]),notes:r[20],doi:doi(r[5])||doi(r[20])}
  }else if(b===4&&s===2&&n>1){
   title=r[2].replace(/^.*?\(\d{4}\), /,'').split(/\. DOI:|\. https?:/)[0];year=r[2].match(/20[12]\d/)?.[0]||'';label='Reading list';details=r[1]+' · '+r[3]
   draft={kind:r[3],task:r[4],population:r[5],method:r[6],metrics:r[7],finding:r[8],limitations:r[9],notes:r[10],doi:doi(r[11])||doi(r[2]),url:r[11]}
  }else if(b===4&&s===1&&n>1){title=r[1];label='Dataset';details=r[5]}
  else if((b===6||b===7)&&n>1){
   title=r[1];year=r[2];label=b===6?'OpenAlex':'Duplicate export'
   if(b===6){draft={authors:r[3],venue:r[4],doi:doi(r[10]),url:r[7]};details=brief(r[3])}
  }else if(b===8&&n>=5){title=r[2];year=r[3];label='Search lead';details=r[4];draft={url:r[6]}}
  else if((b===5||b===9)&&n>1){title=r[2];year=r[3];label='Prompt only';details=r[7]}
  else if(b===3&&s===0&&n>=7){title=r[4];details=r[2];year=r[3]}
  else if(b===3&&s===2){title=brief(r[3]||r[2]);details=r[2]}
  else if(b===0&&n>=6){title=brief(r[2]);details=brief(r[3])}
  if(draft){
   if(b!==1)blocked=warning(title,draft.doi)
   blocked=blocked||limit(year)
   if(draft.url&&!/^https?:\/\/\S+$/i.test(draft.url))draft.url=''
   draft={...draft,title,year,origin:books[b].name+' · '+tab+' · row '+n+'. Verify author list, study fields and publication status before citing.',sheetId:[b,s,n].join('-')}
  }
  const src=names[b]+(names[b]===tab||year===tab?'':' · '+tab)+' · row '+n
  return {row:[b,s,n],tab,title:title||'Row '+n,year,label:blocked||label,source:src,fields:r,head,details,text:(names[b]+' '+tab+' '+r.join(' ')).toLowerCase(),draft,blocked}
 })
}
function fromPDF(p:PaperFile):Entry{
 const {n,title,year,name,doi,url,arxiv,marks}=p
 const blocked=warning(title,doi)||limit(year)
 const label=blocked||(p.label==='Matrix match'?'Check publication':p.label)
 const draft:Item={title,year,doi,url,archiveId:String(n),origin:workspace.archiveName+' · PDF '+n+' · '+name+'. Machine-extracted metadata. Verify with the original.'}
 if(label==='Preprint')draft.review='Preprint'
 return {pdf:n,p,title,year,label,blocked,draft,source:'PDF '+n+' · '+p.pages+' pages',details:Object.keys(marks).slice(0,5).join(' · ')||name,text:[n,title,year,doi,url,arxiv,name,...Object.keys(marks)].join(' ').toLowerCase()}
}
let excel:Entry[]|undefined,files:Entry[]|undefined
export async function readIndex(pdf:boolean){
 if(pdf&&files)return files
 if(!pdf&&excel)return excel
 return pdf?files=workspace.papers.map(fromPDF):excel=workspace.sheets.flatMap(fromSheet)
}
export async function extract(file:File,p:PaperFile){
 const piece=file.slice(p.start,p.start+p.length)
 const data=p.compressed?await new Response(piece.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer():await piece.arrayBuffer()
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('')
 if(sha!==p.sha)throw Error('Wrong file')
 return URL.createObjectURL(new Blob([data],{type:'application/pdf'}))
}
