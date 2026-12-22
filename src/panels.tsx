import {workspace} from './local'
import {lookup} from './lookup'
'use client'
import {useEffect, useState, useRef, ReactNode} from 'react'
import {X, Copy, Check, Pencil, ExternalLink, Search, Plus, Trash2, CheckCircle2, Quote, LibraryBig, Globe, RotateCcw} from 'lucide-react'
import {Pointer,indexLinks,names,samePaper} from './research'
import {Item,matrixYears, groups, fields, labels, options, reviewed, topics, years, ids, source, citation, summary, gapText, gapEvidence, shortAuthor} from './model'

export function Modal({title,close,children,wide=false,dialog=false}:{title:string,close:()=>void,children:ReactNode,wide?:boolean,dialog?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();document.documentElement.style.overflow='hidden';return()=>{el.close();document.documentElement.style.overflow=''}},[])
 return <dialog ref={ref} className={dialog?'modal':wide?'drawer wide':'drawer'} onCancel={e=>{e.preventDefault();close()}} onMouseDown={e=>{if(e.target===ref.current){const b=ref.current.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}}} aria-label={title}>
  <div className="panelhead"><h2>{title}</h2><button aria-label="Close" className="icon" onClick={close}><X/></button></div>
  {children}
 </dialog>
}
export function Badge({focus}:{focus:string}){return <span className={'badge f'+topics.indexOf(focus)}>{focus||'Unclassified'}</span>}
export function CopyButton({value,label='Copy'}:{value:string,label?:string}){
 const [done,set]=useState(false)
 return <button type="button" className="textbtn" onClick={async()=>{try{await navigator.clipboard.writeText(value)}catch{const child=document.createElement('textarea');child.value=value;document.querySelector('dialog')?.appendChild(child);child.select();const copied=document.execCommand('copy');child.remove();if(!copied){window.prompt('Copy text',value);return}}set(true);setTimeout(()=>set(false),1600)}}>{done?<Check/>:<Copy/>}{done?'Copied':label}</button>
}
export function Output({title,value}:{title:string,value:string}){return <div className="output"><div className="row between"><strong>{title}</strong><CopyButton value={value}/></div><p>{value}</p></div>}
export function PaperPanel({p,edit,save,close,remove,locate,tab='Overview'}:{p:Item,locate:(x:Pointer)=>void,edit:()=>void,save:(p:Item)=>void,close:()=>void,remove:()=>void,tab?:string}){
 const [view,set]=useState(tab)
 const links=indexLinks(p)
 return <Modal title="Paper details" close={close}>
 <div className="panelbody">
  <div className="row wrap"><Badge focus={p.focus}/><span className="muted">{p.review}</span></div>
  <h2 className="title">{p.title}</h2><p className="authors">{p.authors}</p><p className="metadata">{[p.venue,p.year,p.kind].filter(Boolean).join('  ·  ')}</p>
  {p.review==='Retracted'?<div className="caution"><b>Retracted publication</b><p>Kept for the audit trail. Do not use this paper as evidence.</p>{/^https:\/\//.test(p.notice)&&<a href={p.notice} target="_blank" rel="noreferrer">PubMed retraction notice</a>}</div>:p.review!=='Peer-reviewed'&&links.pdf?<p className="helper importnote">Imported from PDF {links.pdf}. Verify the citation, topic and study fields before using this record as evidence.</p>:null}
  <div className="row wrap paperactions"><select aria-label="Reading status" value={p.state} onChange={e=>save({...p,state:e.target.value})}>{options.paper.map(y=><option key={y}>{y}</option>)}</select>{source(p)&&<a className="btn" href={source(p)} target="_blank" rel="noreferrer"><ExternalLink/>Open source</a>}<button onClick={edit}><Pencil/>Edit paper</button></div>
  {(!!links.pdf||links.rows.length>0)&&<div className="tags backlink">{!!links.pdf&&<button className="mini" onClick={()=>locate({pdf:links.pdf})}>PDF {links.pdf}</button>}{links.rows.map(row=><button key={row.join()} className="mini" onClick={()=>locate({row})}>{names[row[0]]} · row {row[2]}</button>)}</div>}
  <div className="tabs">{['Overview','All fields','Cite & summarize'].map(t=><button key={t} className={t===view?'chosen':''} onClick={()=>set(t)}>{t}</button>)}</div>
  {view==='Overview'?<>
   <h3>Key finding</h3><p>{p.finding||'No finding recorded yet.'}</p>
   <div className="definition">{['dataset','population','modalities','method','validation','metrics'].map(k=><div key={k}><span>{labels[k]}</span>{p[k]||'Not extracted'}</div>)}</div>
   <h3>Limitations</h3><p>{p.limitations||'Not extracted'}</p>
   <h3>Proposed research gap</h3><p>{p.gap||'Add a gap after reviewing the study.'}</p>
   <h3>My notes</h3><p>{p.notes||'No notes yet.'}</p>
  </>:view==='All fields'?<>
   <p className="helper">An empty field means it still needs checking against the paper.</p>
   {Object.entries(groups).map(([section,keys])=><section key={section}><h3>{section}</h3><div className="definition">{keys.map(k=><div key={k}><span>{labels[k]}</span>{p[k]||'Not extracted'}</div>)}</div></section>)}
  </>:<>
   <p className="helper">Generated from the saved fields. Check author names, pagination, claims and study design against the original before citing.</p>
   <Output title="IEEE-style citation" value={citation(p)}/>
   <Output title="Concise summary" value={summary(p)}/>
   {p.review!=='Peer-reviewed'?<p className="helper">Verify the publication before generating an evidence-based gap.</p>:p.finding&&p.gap?<Output title="Evidence-based gap draft" value={gapText(p)+'\n\n'+citation(p)}/>:<p>Record a finding and proposed gap to draft an evidence statement.</p>}
  </>}
 </div>
 <div className="panelbottom"><button className="icon danger" aria-label="Remove paper" onClick={remove}><Trash2/></button><div className="grow"/><button onClick={()=>set('Cite & summarize')}><Quote/>Cite</button><button className="primary" onClick={()=>save({...p,state:p.state==='Completed'?'Unread':'Completed'})}>{p.state==='Completed'?<RotateCcw/>:<CheckCircle2/>}{p.state==='Completed'?'Mark unread':'Mark completed'}</button></div>
 </Modal>
}
export function Editor({original,data,save,close,remove,existing,openPaper}:{original:Item,data:Item[],save:(p:Item)=>void,close:()=>void,remove:()=>void,existing:boolean,openPaper:(p:Item)=>void}){
 const [p,set]=useState(original),[error,showError]=useState(''),[filter,setFilter]=useState('')
 const type=p.type,isPaper=type==='paper',isData=type==='dataset',isGap=type==='gap'
 const change=(k:string,v:string)=>{set(a=>({...a,[k]:v}));showError('')}
 const title=({objective:'objective',question:'research question',gap:'gap mapping',experiment:'experiment',paper:'paper',dataset:'dataset'} as Item)[type]
 function field(k:string){
  const opts=({state:options[type],review:reviewed,year:matrixYears,focus:topics} as Record<string,string[]>)[k]
  const small=['year','venue','review','state','kind','focus','details','doi'].includes(k)
  const name=k==='title'?(isGap?'Gap statement':type==='question'?'Question':isData?'Dataset name':'Title'):labels[k]
  const placeholder=({doi:'10.xxxx/example',authors:'A. Author and B. Author',dataset:'Separate names with commas',notes:'Add observations, decisions or page references',url:'https://',artifact:'Evidence for checking this result'} as Item)[k]
  const required=k==='title'||(k==='year'&&isPaper)||k==='focus'||(k==='results'||k==='artifact')&&p.state==='Completed'
  return <label key={k} className={small?'':'span'}>{name}{required?' *':''}
  {opts?<select disabled={k==='review'&&original.review==='Retracted'&&!!original.notice} required={required} value={p[k]||''} onChange={e=>change(k,e.target.value)}>{!p[k]&&<option value="">Choose…</option>}{opts.map(x=><option key={x}>{x}</option>)}</select>:
  small||['authors','url','size','dataset','artifact','origin'].includes(k)?<input value={p[k]||''} type={k==='url'?'url':'text'} maxLength={1600} placeholder={placeholder} required={required} onChange={e=>change(k,e.target.value)}/>:<textarea rows={k==='notes'||k==='protocol'?4:2} maxLength={k==='title'?1600:18000} required={required} placeholder={placeholder} value={p[k]||''} onChange={e=>change(k,e.target.value)}/>}</label>
 }
 function chooser(k:string,t:string,legend:string){
  const checked=ids(p[k])
  const matches=data.filter(x=>x.type===t&&x.review!=='Retracted').filter(x=>t!=='paper'||checked.includes(x.id)||[x.title,x.year,x.authors,x.dataset].join(' ').toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>Number(checked.includes(b.id))-Number(checked.includes(a.id)))
  return <div className="span chooser"><h3>{legend} · {checked.length}</h3>
  {t==='paper'&&<input type="search" placeholder="Search supporting papers" value={filter} onChange={e=>setFilter(e.target.value)}/>}
  <div>{matches.map(x=><label key={x.id} className="check"><input type="checkbox" checked={checked.includes(x.id)} onChange={e=>change(k,(e.target.checked?[...checked,x.id]:checked.filter(y=>y!==x.id)).join(','))}/><span>{t==='paper'&&<b>{shortAuthor(x)} ({x.year}) · </b>}{x.title}</span></label>)}{!matches.length&&<p className="muted">No matching entries</p>}</div></div>
 }
 const dupe=isPaper?data.find(x=>x.type==='paper'&&x.id!==p.id&&samePaper(p,x)):undefined
 const cited=ids(p.refs).map(id=>data.find(x=>x.id===id)).filter(Boolean) as Item[]
 return <Modal title={(existing?'Edit ':'Add ')+title} close={close} wide>
 <form className="editor" onSubmit={e=>{e.preventDefault();if(!p.title?.trim())return showError('Enter a title.');if(dupe)return showError('This paper is already in the matrix.');if(isGap&&(!p.links||!p.refs))return showError('Select at least one paper and one objective to map this gap.');if(isGap&&p.state==='Supported'&&!cited.some(x=>x.review==='Peer-reviewed'&&x.finding))return showError('Link a peer-reviewed paper with an extracted finding first.');save({...p,title:p.title.trim(),...(isPaper?{doi:p.doi?.trim().replace(/^(doi:\s*|https?:\/\/(dx\.)?doi\.org\/)/i,'')||''}:{})})}}>
 <div className="panelbody">
 {isPaper&&!existing&&<p className="helper">Only mark a paper peer-reviewed after checking the publisher. Pending records stay out of the ranked shortlist.</p>}
 {type==='experiment'&&<p className="helper">Keep preliminary results unverified until you have checked the run and linked evidence. Use aggregate data only.</p>}
 <div className="formgrid">{field('title')}{dupe&&<button type="button" className="span" onClick={()=>openPaper(dupe)}>Already in matrix · Open existing paper</button>}
 {(isPaper?groups.Publication:fields[type]).map(field)}</div>
 {isPaper&&<>
 <details open={existing}><summary>Reading notes and findings</summary><div className="formgrid">{['notes','finding','limitations','gap'].map(field)}</div></details>
 {Object.entries(groups).slice(1,3).map(([group,keys])=><details key={group}><summary>{group}</summary><div className="formgrid">{keys.filter(k=>k!=='finding').map(field)}{group.startsWith('Trust')&&field('repro')}</div></details>)}</>}
 {!isData&&type!=='objective'&&chooser('links','objective','Linked objectives')}
 {!isPaper&&!isData&&chooser('refs','paper','Supporting papers')}
 {isGap&&cited.length>0&&<Output title="Gap statement draft" value={gapEvidence(p,cited)}/>}
 </div>
 {error&&<div role="alert" className="error">{error}</div>}
 <div className="panelbottom">{existing&&<button aria-label="Delete record" className="danger icon" type="button" onClick={remove}><Trash2/></button>}<div className="grow"/><button type="button" onClick={close}>Cancel</button><button className="primary" type="submit">{existing?'Save changes':'Save '+(type==='question'?'question':type)}</button></div>
 </form></Modal>
}
export function Discovery({close,add,papers,open}:{close:()=>void,add:(a:Item)=>void,papers:Item[],open:(p:Item)=>void}){
 const [local,setLocal]=useState(false),[reg,regSet]=useState<Item[]>([]),[res,results]=useState<Item[]>([]),[q,query]=useState(''),[status,signal]=useState('')
 useEffect(()=>{regSet(workspace.register)},[])
 const shown=local?reg.filter(x=>[x.title,x.id,x.year,x.note].join(' ').toLowerCase().includes(q.toLowerCase())):res
 return <Modal title="Collect papers" close={close} wide>
  <div className="panelbody">
  <div className="tabs top">{(workspace.register.length?['Crossref','Saved register']:['Crossref']).map((v,i)=><button className={Number(local)===i?'chosen':''} key={v} onClick={()=>{setLocal(i===1);query('');signal('');results([])}}>{i?<LibraryBig/>:<Globe/>}{v}</button>)}</div>
  <p className="helper">{local?reg.length+' saved screening records. Titles may be abbreviated and entries may overlap. Verify each source before inclusion.':'Look up a DOI, title or research topic from 2016–2026. Search terms go to Crossref. Publication metadata alone cannot confirm peer review.'}</p>
  <form className="row" onSubmit={async e=>{e.preventDefault();if(local||!q.trim())return;signal('Searching…');results([]);try{const rows=await lookup(q);results(rows);signal(rows.length?'':'No results in range. Try different keywords.')}catch{signal('Crossref is unavailable. Retry, search the saved register, or enter a paper manually.')}}}>
  <input aria-label="Paper lookup" className="grow" type="search" maxLength={550} placeholder={local?'Search saved titles and notes':'Enter a DOI, title or keywords'} value={q} onChange={e=>query(e.target.value)}/>{!local&&<button className="primary" disabled={!q.trim()||status==='Searching…'}><Search/>Search</button>}</form>
  {!local&&!q&&!res.length&&<div className="suggestions"><h3>Suggested searches</h3>{['Mental health recommender systems','Depression multimodal missing modalities','Explainable AI depression screening','Clinical decision support for mental health'].map(x=><button onClick={()=>query(x)} key={x}><Search/>{x}</button>)}</div>}
  {status&&!local&&<p className="helper">{status} {status.startsWith('Crossref')&&<a target="_blank" rel="noreferrer" href={'https://search.crossref.org/?q='+encodeURIComponent(q)}>Try the Crossref search page</a>}</p>}
  {local&&<p className="helper">{shown.length} matching records</p>}
  {shown.map((a,i)=>{const known=papers.find(p=>samePaper(p,a));return <div className="hit" key={i}><div className="grow"><div className="metadata">{[a.id,a.venue,a.year,a.kind].filter(Boolean).join(' · ')}</div><strong>{a.title}</strong><p className="muted">{a.note||a.authors}</p>{source(a)&&<a href={source(a)} target="_blank" rel="noreferrer">View publication</a>}</div><button onClick={()=>known?open(known):add(local?{title:a.title,year:String(a.year).slice(0,4),origin:'Screening record '+a.id,notes:a.note}:a)}>{!known&&<Plus/>}{known?'Open':'Review'}</button></div>})}
  </div><div className="panelbottom"><button className="primary" onClick={()=>add({})}><Plus/>Enter manually</button></div>
 </Modal>
}

