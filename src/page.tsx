import {workspace,saveEntry,removeLocal,persistent,backedUp} from './local'
import {HardDrive,LockKeyhole} from 'lucide-react'
'use client'
import {useEffect, useRef, useState, Fragment} from 'react'
import {PanelLeft, ChevronRight, ChevronLeft, ChevronDown, CloudCheck, CloudOff, RefreshCw, CircleHelp, Search, SlidersHorizontal, Columns3, Plus, Download, Bookmark, BookOpenCheck, FlaskConical, Database, Target, MessagesSquare, GitFork, Table2, Ellipsis, FileText, Check, Quote, Pencil, X, CheckCircle2, ExternalLink, BookOpen, LayoutGrid, ListOrdered, ScanSearch, FileSpreadsheet, Sparkles, Menu, ArrowUpDown, Filter, ChevronUp, ChevronsUpDown, GitCompare, Inbox} from 'lucide-react'
import {Badge, Discovery, Editor, Modal, Output, PaperPanel} from './panels'
import {Item, initial, topics, years, statuses, reviewed, labels, fields, plural, options, ids, unique, split, source, shortAuthor, citation, summary, gapText, gapEvidence, focusOptions, ranking, venues, download, csv} from './model'
import {SourceViews} from './sources'
import {Pointer,indexLinks} from './research'
import {matrixYears} from './model'
import {Files,Route} from 'lucide-react'
import {Charts} from './charts'

const nav=[
 {label:'Library',items:[['paper',Table2],['next',Bookmark],['completed',BookOpenCheck],['rank',ListOrdered]]},
 {label:'Sources',items:[['files',Files],['excel',FileSpreadsheet]]},
 {label:'Research',items:[['roadmap',Route],['dataset',Database],['experiment',FlaskConical],['objective',Target],['question',MessagesSquare],['gap',GitFork]]}
] as const
const defs:Item={next:'Papers queued for review and papers you’re currently reading.',completed:'Papers you’ve marked as read, with your notes and citations.',rank:'The ten highest-scoring peer-reviewed papers from 2016–2026 you haven’t finished, ranked for your selected focus.',dataset:'Compare populations, measurement schedules, access requirements and suitable tasks.',experiment:'Track protocols, runs and results. Verify the evidence before marking a run completed.',objective:'Candidate objectives for your research plan. Adopt them when the scope is agreed.',question:'Testable questions, each with an outcome and supporting literature.',gap:'Connect an open question in the literature to a measurable objective and a proposed test.'}
const defaults=['year','venue','dataset','focus']
const priority=workspace.priority
const hasView=(id:string)=>id==='files'?!!workspace.papers.length:id==='excel'?!!workspace.sheets.length:id==='roadmap'?!!workspace.plan.steps.length:true
const primary=(v:string)=>['paper','next','completed','rank'].includes(v)
const defaultFilters:Item={}
const pageSize=12
const groups=['All papers','Uploaded PDFs','New imports','Peer-reviewed','Preprint','Pending verification','Retracted']
function grouped(p:Item,v:string){
 if(v==='All papers')return true
 if(v==='Uploaded PDFs')return !!indexLinks(p).pdf
 if(v==='New imports')return /^archive[0-9]{3}$/.test(p.id)
 return p.review===v
}
const sortKeys=['title','year','venue','dataset','authors','focus','state']
function iconName(t:string){return t==='question'?'question':t==='gap'?'mapping':t}
function fresh(type:string,extra:Item={}):Item{
 return {id:crypto.randomUUID(),type,title:'',state:options[type][0],...(type==='paper'?{review:'Pending verification',year:'2026'}:{}),...extra}
}
function matches(p:Item,q:string){const txt=Object.entries(p).filter(([k])=>!['version','id','updated','links','refs'].includes(k)).map(([,v])=>v).join(' ').toLowerCase();return q.trim().toLowerCase().split(/\s+/).every(w=>txt.includes(w))}
function byId(items:Item[],s?:string){return ids(s).map(id=>items.find(t=>t.id===id)).filter(Boolean) as Item[]}
export default function Page(){
 const [records,setRecords]=useState<Item[]>(initial),[status,setStatus]=useState('All changes saved'),[busy,saving]=useState(false),[notice,show]=useState(''),[error,setError]=useState('')
 const [collection,changeCollection]=useState('All papers')
 const [view,setView]=useState('paper'),[collapsed,collapse]=useState(false),[mobile,setMobile]=useState(false)
 const [q,setQ]=useState(''),[filters,filter]=useState<Item>(defaultFilters),[cols,setCols]=useState(defaults),[grid,setGrid]=useState(false),[page,paginate]=useState(0)
 const [sort,sortBy]=useState('year'),[asc,direction]=useState(false),[bias,pickBias]=useState(focusOptions[0])
 const [modal,display]=useState(''),[current,select]=useState<Item>({}),[tab,chooseTab]=useState('Overview'),[pop,toggle]=useState('')
 const [selected,check]=useState<string[]>([]),[compare,compareSet]=useState(workspace.compare),[stage,stageSet]=useState('All')
 const [at,point]=useState<Pointer>({}),[archive,setArchive]=useState<File|null>(null)
 const search=useRef<HTMLInputElement>(null),flag=useRef(0),[confirm,ask]=useState(false)
 const data=records.filter(x=>!x.deleted),papers=data.filter(x=>x.type==='paper'),sets=data.filter(x=>x.type==='dataset')
 const queue=papers.filter(p=>['Read next','Reading'].includes(p.state))
 const book=primary(view)
 const active=records.find(r=>r.id===current.id)||current
 const colsVisible=view==='paper'?cols:unique([...cols,'state'])
 const filtered=papers.filter(p=>(view==='paper'&&grouped(p,collection)||view==='next'&&queue.includes(p)||view==='completed'&&p.state==='Completed'||view==='rank'&&p.review==='Peer-reviewed'&&years.includes(p.year)&&p.state!=='Completed')&&matches(p,q)&&Object.entries(filters).every(([k,v])=>!v||(k==='dataset'?split(p.dataset).includes(v):k==='links'?ids(p.links).includes(v):p[k]===v)))
 const sorted=filtered.sort((a,b)=>{
  if(view==='rank')return ranking(b,bias).score-ranking(a,bias).score||Number(b.year)-Number(a.year)||a.title.localeCompare(b.title)
  const diff=(a[sort]||'').localeCompare(b[sort]||'')*(asc?1:-1)
  if(diff)return diff
  const pos=(id:string)=>priority.includes(id)?priority.indexOf(id):priority.length
  return Number(!a.updated)-Number(!b.updated)||(b.updated||'').localeCompare(a.updated||'')||pos(a.id)-pos(b.id)
 })
 const list=view==='rank'?sorted.slice(0,10):sorted
 const index=Math.max(0,Math.min(page,Math.ceil(list.length/pageSize)-1))
 const chunk=list.slice(index*pageSize,(index+1)*pageSize)
 const other=data.filter(x=>x.type===view&&matches(x,q)&&(stage==='All'||x.state===stage))
 const toCompare=byId(data,compare.join(','))
 const chosen=byId(data,selected.join(',')).filter(p=>list.includes(p))
 const exported=book?(chosen.length?chosen:list):other
 const isFiltered=Object.values(filters).some(Boolean)
 const close=()=>{display('');ask(false);setError('');toggle('')}
 const notify=(text:string)=>{show(text);window.clearTimeout(flag.current);flag.current=window.setTimeout(()=>show(''),2800)}
 function reset(){changeCollection('All papers');setQ('');filter({});paginate(0);stageSet('All');check([]);sortBy('year');direction(false)}
 function locate(x:Pointer){navigate(x.pdf?'files':'excel',x)}
 function navigate(v:string,x:Pointer={}){point(x);setView(v);close();reset();setMobile(false);window.scrollTo(0,0)}
 function choose(k:string,v:string){filter(a=>({...a,[k]:a[k]===v?'':v}));paginate(0);check([])}
 function panel(m:string,x:Item={}){chooseTab('Overview');select(x);display(m);toggle('');setError('');ask(false)}
 function open(p:Item,t='Overview'){panel('paper',p);chooseTab(t)}
 function edit(x:Item){panel('edit',x)}
 function add(t:string,a:Item={}){edit(fresh(t,t==='paper'&&view==='next'?{...a,state:'Read next'}:a))}
 function remove(){const dependent=data.find(x=>ids(x.links).includes(active.id)||ids(x.refs).includes(active.id));if(dependent){setError('Unlink this entry from “'+dependent.title+'” before deleting it.');return}ask(true)}
 useEffect(()=>{
 try{const prefs=JSON.parse(localStorage.getItem('mindfolio-display')||'null');if(prefs){setCols(prefs.cols);setGrid(prefs.grid)}}catch{}
 const handle=(e:MouseEvent)=>{if(!(e.target as HTMLElement).closest?.('[data-pop]'))toggle('')}
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){toggle('');setMobile(false)}if(e.key==='/'&&!document.querySelector('dialog')&&!(e.target as HTMLElement).matches('input,textarea,select')){e.preventDefault();search.current?.focus()}}
 document.addEventListener('pointerdown',handle);window.addEventListener('keydown',key)
 return ()=>{document.removeEventListener('pointerdown',handle);window.removeEventListener('keydown',key)}
 },[])
 function prefs(c:string[],g:boolean){setCols(c);setGrid(g);try{localStorage.setItem('mindfolio-display',JSON.stringify({cols:c,grid:g}))}catch{}}
 async function save(x:Item,finish=false){
  if(busy)return
  saving(true);setError('');toggle('')
  const payload={...x,version:Number(x.version||0),updated:new Date().toISOString()}
  try{
    const saved=await saveEntry({...payload,version:String(payload.version+1)})
    setRecords(workspace.records)
    if(finish){close();if(!records.some(r=>r.id===x.id)&&!x.deleted){reset();if(x.type!==view&&!(view==='next'&&x.state==='Read next'))setView(x.type)}}
    setStatus('All changes saved')
    if(x.deleted){check(a=>a.filter(id=>id!==x.id));compareSet(a=>a.filter(id=>id!==x.id))}
    notify(x.deleted?'Entry removed':x.type==='paper'&&!finish?(x.state==='Read next'?'Added to Read next':x.state==='Unread'?'Marked unread':'Reading status updated'):'Changes saved')
  }catch(e){setError(e instanceof Error?e.message:'Save failed. Please retry.');ask(false)}
  finally{saving(false)}
 }
 function mark(p:Item){void save({...p,state:['Read next','Reading'].includes(p.state)?'Unread':'Read next'})}
 function sortField(key:string){direction(key===sort?!asc:key!=='year');sortBy(key);paginate(0)}
 function exportFile(mode:string){
  const filename='mindfolio-'+view
  if(mode==='csv'){
    const rows=exported.map(p=>({...p,links:byId(data,p.links).map(x=>x.title).join(' | '),refs:byId(data,p.refs).map(x=>x.title).join(' | '),...(view==='rank'?{score:String(ranking(p,bias).score)}:{})}))
    download(filename+'.csv',csv(rows,['title',...fields[book?'paper':view],'links','refs',...(view==='rank'?['score']:[])]),'text/csv;charset=utf-8')
  }else if(mode==='backup'){download('Mindfolio-workspace.json',JSON.stringify(workspace),'application/json');backedUp()}
  else download(filename+'-'+mode+'.txt',exported.map((x,i)=>mode==='references'?citation(x,i+1):citation(x,i+1)+'\n'+summary(x)+(x.gap?'\nProposed test: '+x.gap:'')).join('\n\n'),'text/plain')
  close()
 }
 function paperCell(p:Item,k:string){
  return k==='focus'?<Badge focus={p.focus}/>:k==='state'?<span className={'status '+p.state.replace(' ','')}>{p.state}</span>:<span className="celltext" title={p[k]}>{(k==='venue'?venues[p.venue]||p.venue:p[k])||'Not extracted'}</span>
 }
 const bookmark=(p:Item)=><button className={'icon bookmark '+(p.state!=='Unread'?'marked':'')+' '+(p.state==='Completed'?'green':'')} title={p.state==='Completed'?'Completed · Add back to Read next':p.state==='Unread'?'Add to Read next':'Remove from Read next'} aria-label={(p.state==='Unread'?'Queue ':'Update queue for ')+p.title} onClick={e=>{e.stopPropagation();mark(p)}}>{p.state==='Completed'?<CheckCircle2/>:<Bookmark fill={p.state==='Unread'?'none':'currentColor'}/>}</button>
 function paperTitle(p:Item){return <div className="papertitle"><button className="titlebtn" onClick={e=>{e.stopPropagation();open(p)}} title={p.title}>{p.title}</button><span className="tiny">{shortAuthor(p)}{p.review!=='Peer-reviewed'&&<em className={p.review==='Retracted'?'redflag':''}>{p.review}</em>}</span></div>}
 function actions(p:Item){return <button aria-label={'Actions for '+p.title} className="icon" onClick={e=>{e.stopPropagation();panel('actions',p)}}><Ellipsis/></button>}
 function setPick(a:string[],x:string){return a.includes(x)?a.filter(id=>id!==x):[...a,x]}
 function header(k:string){return <th className={'col_'+k} key={k}>{sortKeys.includes(k)?<button onClick={()=>sortField(k)}>{k==='title'?'Paper':labels[k]}{sort===k?(asc?<ChevronUp/>:<ChevronDown/>):k==='title'?<ArrowUpDown/>:null}</button>:labels[k]}</th>}
 function mini(p:Item){return <button className="mini" key={p.id} onClick={()=>open(p)}><BookOpen/>{shortAuthor(p)} ({p.year})</button>}
 function badges(r:Item){return <div className="tags">{byId(data,r.links).map(o=><button key={o.id} className="mini" onClick={()=>edit(o)}><Target/>{o.title}</button>)}{byId(data,r.refs).map(mini)}</div>}
 function chooser(k:string,items:string[],title:string){return <label key={k}>{labels[k]||title}<select value={filters[k]||''} onChange={e=>choose(k,e.target.value)}><option value="">{title}</option>{items.map(x=><option value={x} key={x}>{k==='links'?data.find(d=>d.id===x)?.title:x}</option>)}</select></label>}
 function toolbar(){return <div className="toolbar">
  <div className="search"><Search/><input ref={search} aria-label="Search" placeholder={book?'Search papers, authors, datasets...':'Search '+plural[view].toLowerCase()+'...'} type="search" value={q} onChange={e=>{setQ(e.target.value);check([]);paginate(0)}}/>{!q&&<kbd>/</kbd>}</div>
  {book&&<><button onClick={()=>panel('filters')} className={isFiltered?'applied':''}><SlidersHorizontal/>Filters{isFiltered?' ('+Object.values(filters).filter(Boolean).length+')':''}</button>
  {view!=='rank'&&<>
  <button className="columnbtn" onClick={()=>panel('columns')}><Columns3/>Columns</button>
  <div className="switch"><button aria-label="Table view" aria-pressed={!grid} title="Table view" onClick={()=>prefs(cols,false)}><Table2/></button><button aria-label="Card view" aria-pressed={grid} title="Card view" onClick={()=>prefs(cols,true)}><LayoutGrid/></button></div></>}
  </>}
  {view==='dataset'&&<button onClick={()=>panel('compare')} disabled={toCompare.length<2}><GitCompare/>Compare ({toCompare.length})</button>}
  {view==='rank'&&<select aria-label="Ranking focus" value={bias} onChange={e=>pickBias(e.target.value)}>{focusOptions.map(x=><option key={x}>{x}</option>)}</select>}
 </div>}
 return <div className={'shell '+(collapsed?'collapsed ':'')+(mobile?'mobileopen':'')}>
 {mobile&&<div className="shade" onClick={()=>setMobile(false)}/>}
 <aside><div className="brand"><img src="./favicon.svg" alt="" width="37" height="37"/>Mindfolio<button className="icon mobile" onClick={()=>setMobile(false)} aria-label="Close menu"><X/></button></div>
 <nav>{nav.filter(section=>section.items.some(([v])=>hasView(v))).map(section=><Fragment key={section.label}><h4>{section.label}</h4>{section.items.filter(([v])=>hasView(v)).map(([v,Icon])=><button key={v} aria-current={v===view?'page':undefined} onClick={()=>navigate(v)}><Icon/>{plural[v]}{v==='next'&&<small>{queue.length}</small>}</button>)}{section.label==='Library'&&<button onClick={()=>{setMobile(false);panel('discover')}}><ScanSearch/>Find papers</button>}</Fragment>)}</nav>
 <div className="foot"><button className="profile" onClick={()=>panel('account')}><span className="avatar"><HardDrive/></span><span><strong>My workspace</strong><small>Backup and privacy</small></span><ChevronsUpDown/></button></div></aside>
 <main>
 <header className="topbar"><button className="icon computer" aria-label="Toggle sidebar" onClick={()=>collapse(!collapsed)}><PanelLeft/></button><button className="icon mobile" aria-label="Open navigation" onClick={()=>setMobile(true)}><Menu/></button><span className="divider"/><span className="crumb">PhD workspace</span><ChevronRight className="slash"/><span className="project">Mental Health Monitoring System</span>
 <div className="grow"/><button className="sync" title="Backup and privacy" onClick={()=>panel('account')}>{busy?<RefreshCw className="spin"/>:persistent?<LockKeyhole/>:<HardDrive/>}<span>{busy?'Saving':persistent?'Saved locally':'This tab only'}</span></button><span className="divider"/><button className="icon" aria-label="Workspace guide" title="Workspace guide" onClick={()=>panel('help')}><CircleHelp/></button></header>
 <div className="content">
 {['excel','files','roadmap'].includes(view)?<SourceViews key={view+JSON.stringify(at)} view={view} data={data} open={open} edit={edit} add={entry=>add('paper',entry)} save={entry=>void save(entry)} busy={busy||status!=='All changes saved'} locate={locate} at={at} file={archive} setFile={setArchive}/>:<>
 <div className="pagehead"><div className="heading"><h1>{plural[view]}</h1>{view==='paper'&&<span className="count">{papers.length} papers</span>}</div>
 <div className="headbuttons"><button onClick={()=>panel('export')} className="exportbtn"><Download/>Export</button>
 {book?<div className="split" data-pop><button className="primary" onClick={()=>add('paper')}><Plus/>Add paper</button><button className="primary" aria-label="More ways to collect papers" title="Collect papers" onClick={()=>toggle(pop?'':'add')}><ChevronDown/></button>
 {pop==='add'&&<div className="menu"><button onClick={()=>panel('discover')}><ScanSearch/>Find papers</button><button onClick={()=>add('paper')}><Pencil/>Enter manually</button></div>}</div>:<button className="primary" onClick={()=>add(view)}><Plus/>Add {iconName(view)}</button>}</div>
 </div>
 {view!=='paper'&&<p className="intro">{defs[view]}</p>}
 {view==='paper'&&<>
 <Charts papers={papers.filter(p=>grouped(p,collection))} filters={filters} choose={choose}/>
 <div className="matrixscope" role="group" aria-label="Paper collection">{groups.map(name=><button key={name} aria-pressed={name===collection} onClick={()=>{changeCollection(name);filter({});check([]);paginate(0)}}>{name==='Preprint'?'Preprints':name}<span>{papers.filter(p=>grouped(p,name)).length}</span></button>)}</div>
 </>}
 {view==='rank'&&<details className="scoreguide"><summary>How ranking works</summary><p>The default score favors decision support and recommendations (30 points, 20 for other topics). A selected focus gives 30 for a match and 5 otherwise. Other weights are objective links (10 each, up to 20), target datasets (15), evaluation fields (10), explanation, uncertainty or fairness fields (10), priority venues (5), and recency (10 from 2024, 5 from 2021). This measures reading fit and record coverage. It cannot establish study quality.</p><p>Priority venues include IEEE Transactions, ACM, NeurIPS and EMNLP. Target data include DAIC, GLOBEM, StudentLife, WESAD, eRisk, MIMIC-IV, NEON, IntelliCare, Innowell, JITAI and PETRUSHKA.</p></details>}
 {toolbar()}
 {isFiltered&&<div className="tags filtertags">{Object.entries(filters).filter(e=>e[1]).map(([k,v])=><button key={k} className="mini" onClick={()=>choose(k,'')}>{k==='links'?data.find(d=>d.id===v)?.title:v}<X/></button>)}<button className="textbtn" onClick={reset}>Clear all</button></div>}
 {book&&!!chosen.length&&<div className="selection row wrap"><strong>{chosen.length} selected</strong><button onClick={()=>panel('synthesize')}><Sparkles/>Summarize</button><button onClick={()=>panel('export')}><Download/>Export selection</button><button className="icon" onClick={()=>check([])} aria-label="Clear selection"><X/></button></div>}
 {book&&list.length>0&&(view==='rank'?<div className="stack">{list.map((p,i)=><article className="rankcard" key={p.id}><span className="ranknum">{i+1}</span><div className="grow"><div className="row wrap"><Badge focus={p.focus}/><span className="muted">{p.venue} · {p.year}</span></div>{paperTitle(p)}<p>{p.finding||p.task}</p><div className="reason">{ranking(p,bias).reason}</div></div><div className="rightscore"><strong>{ranking(p,bias).score}<small>/100</small></strong>{bookmark(p)}</div></article>)}</div>:
 grid?<div className="cards">{chunk.map(p=><article className="papercard" key={p.id}><div className="row"><Badge focus={p.focus}/><div className="grow"/>{bookmark(p)}{actions(p)}</div>{paperTitle(p)}<div className="muted">{p.year} · {p.venue}</div><p>{p.finding||p.task}</p><div className="row between"><span className="muted">{p.dataset}</span><span className={'status '+p.state.replace(' ','')}>{p.state}</span></div></article>)}</div>:
 <div className="tableframe"><table className="matrix" style={{minWidth:Math.max(780,368+colsVisible.reduce((s,k)=>s+({year:68,venue:112,dataset:108,focus:178,state:122}[k]||235),0))}}>
 <thead><tr><th className="sel"><input type="checkbox" aria-label="Select visible papers" checked={chunk.every(p=>selected.includes(p.id))} onChange={e=>check(e.target.checked?unique([...selected,...chunk.map(p=>p.id)]):selected.filter(id=>!chunk.some(p=>p.id===id)))}/></th>{header('title')}{colsVisible.map(header)}<th className="opts" aria-label="Paper actions"/></tr></thead>
 <tbody>{chunk.map(p=><tr key={p.id} onClick={()=>open(p)} className={selected.includes(p.id)?'highlight':''}><td className="sel" onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={'Select '+p.title} checked={selected.includes(p.id)} onChange={()=>check(setPick(selected,p.id))}/></td><td>{paperTitle(p)}</td>{colsVisible.map(k=><td key={k} className={'col_'+k}>{paperCell(p,k)}</td>)}<td className="opts"><div>{bookmark(p)}{actions(p)}</div></td></tr>)}</tbody>
 </table></div>)}
 {book&&list.length>0&&view!=='rank'&&<div className="pagination"><span>Showing {index*pageSize+1}–{index*pageSize+chunk.length} of {list.length} papers</span><div className="row"><button aria-label="Previous page" disabled={!index} onClick={()=>paginate(index-1)}><ChevronLeft/></button>{Array.from({length:Math.ceil(list.length/pageSize)},(_,i)=>i).filter(i=>Math.abs(i-index)<=2||list.length<=pageSize*5).map(i=><button className={i===index?'here':''} key={i} onClick={()=>paginate(i)}>{i+1}</button>)}<button aria-label="Next page" disabled={(index+1)*pageSize>=list.length} onClick={()=>paginate(index+1)}><ChevronRight/></button></div></div>}
 {book&&<button className="findmore textbtn" onClick={()=>panel('discover')}><ScanSearch/>Find papers in Crossref{workspace.register.length?' or the saved register':''}</button>}

 {!book&&view!=='dataset'&&<div className="tabs stage">{['All',...options[view]].map(t=><button key={t} className={stage===t?'chosen':''} onClick={()=>stageSet(t)}>{t} <small>{data.filter(r=>r.type===view&&(t==='All'||r.state===t)).length}</small></button>)}</div>}
 {view==='dataset'&&<><div className="row selectionline"><span>Choose datasets to compare</span><button className="textbtn" onClick={()=>compareSet(other.map(x=>x.id))}>Select all</button><button onClick={()=>compareSet([])} className="textbtn">Clear</button></div>
 <div className="cards">{other.map(d=><article className={'datasetcard '+(compare.includes(d.id)?'checked':'')} key={d.id}><div className="row between"><label className="check"><input type="checkbox" checked={compare.includes(d.id)} onChange={()=>compareSet(setPick(compare,d.id))}/><strong>{d.title}</strong></label><button title="Edit dataset" aria-label={'Edit '+d.title} className="icon" onClick={()=>edit(d)}><Pencil/></button></div><span className="metadata">{d.size} · {d.population}</span>
 <p>{d.modalities}</p><div className="muted">{d.fit}</div><div className="row between end">{source(d)&&<a className="textbtn" target="_blank" rel="noreferrer" href={source(d)}><ExternalLink/>Source</a>}<button className="textbtn" onClick={()=>{navigate('paper');setQ(d.title)}}>Search matrix</button></div></article>)}</div></>}
 {!book&&view!=='dataset'&&<div className="stack">
 {(view==='experiment'&&stage==='All'?['Ongoing','Proposed','Unverified','Completed']:[stage]).map(s=>{
 const rows=other.filter(r=>s==='All'||r.state===s)
 if(!rows.length&&!(view==='experiment'&&stage==='All'&&!q))return null
 return <Fragment key={s}>{view==='experiment'&&stage==='All'&&<div className="grouphead"><h2>{s==='Proposed'?'Proposed ideas':s==='Unverified'?'Unverified results':s==='Completed'?'Completed work':'Ongoing experiments'}</h2><span className="count">{rows.length}</span>{!rows.length&&<button className="textbtn" onClick={()=>add('experiment',{state:s})}><Plus/>Add entry</button>}</div>}
 {rows.map(x=><article key={x.id} className="researchcard">
 <div className="row between"><span className={'status '+x.state}>{x.state}</span><button onClick={()=>edit(x)} className="textbtn"><Pencil/>Edit</button></div>
 <h2>{x.title}</h2>{x.dataset&&<p className="muted">{x.dataset}</p>}
 {(x.protocol||x.description)&&<p>{x.protocol||x.description}</p>}
 {x.metrics&&<p><b>Measure</b> · {x.metrics}</p>}
 {x.results&&<div className="result"><strong>{x.state==='Completed'?'Completed result':'Unverified result'}</strong><p>{x.results}</p>{x.artifact&&<p>{x.artifact}</p>}</div>}
 {badges(x)}
 {view==='objective'&&<div className="linked">{data.filter(t=>ids(t.links).includes(x.id)&&t.type!=='paper').map(t=><button key={t.id} onClick={()=>edit(t)}><small>{t.type==='gap'?'Gap':plural[t.type]}</small><span>{t.title}</span><ChevronRight/></button>)}</div>}
 {view==='gap'&&<><div className="linked">{data.filter(t=>['experiment','question'].includes(t.type)&&ids(t.links).some(id=>ids(x.links).includes(id))).map(t=><button key={t.id} onClick={()=>edit(t)}><small>{t.type==='question'?'Question':'Experiment'}</small><span>{t.title}</span><ChevronRight/></button>)}</div><details><summary>Generate gap statement</summary><Output title="Evidence and proposed gap" value={gapEvidence(x,byId(data,x.refs))}/></details></>}
 </article>)}</Fragment>})}</div>}
 {view==='paper'&&!papers.length?<div className="blank"><BookOpen/><h2>Start your literature matrix</h2><p>Add a paper or use Find papers to search by DOI, title or topic.</p><button onClick={()=>add('paper')}><Plus/>Add your first paper</button></div>:!(book?list.length:other.length)&&<div className="blank"><Inbox/><h2>{view==='completed'&&!q?'No completed papers yet':'No matches here'}</h2><p>{view==='completed'?'Open a paper and mark it completed after your review.':'Try another search or change the current filters.'}</p><button onClick={()=>q||isFiltered||stage!=='All'?reset():navigate('paper')}>{q||isFiltered||stage!=='All'?'Clear filters':'View literature matrix'}</button></div>}
 </>}
 </div></main>
 {modal==='paper'&&<PaperPanel locate={locate} key={active.id} p={active} close={close} edit={()=>edit(active)} save={save} remove={remove} tab={tab}/>}
 {modal==='edit'&&<Editor key={current.id} original={active} data={data} existing={records.some(d=>d.id===current.id)} close={close} remove={remove} save={x=>void save(x,true)} openPaper={p=>open(p)}/>}
 {modal==='discover'&&<Discovery close={close} papers={papers} add={x=>add('paper',x)} open={p=>open(p)}/>}
 {modal==='compare'&&<Modal title="Dataset comparison" close={close} wide><div className="panelbody compare">
 <div className="tags">{sets.map(d=><button key={d.id} className={compare.includes(d.id)?'applied':''} onClick={()=>compareSet(setPick(compare,d.id))}>{compare.includes(d.id)&&<Check/>}{d.title}</button>)}</div>
 {toCompare.length?<div className="tableframe"><table><thead><tr><th>Field</th>{toCompare.map(p=><th key={p.id}><button className="textbtn" onClick={()=>edit(p)}>{p.title}<Pencil/></button></th>)}</tr></thead><tbody>{fields.dataset.filter(k=>k!=='url').map(k=><tr key={k}><th>{labels[k]}</th>{toCompare.map(p=><td key={p.id}>{p[k]||'Not extracted'}</td>)}</tr>)}<tr><th>Source</th>{toCompare.map(p=><td key={p.id}>{source(p)&&<a href={source(p)} target="_blank" rel="noreferrer">Access details</a>}</td>)}</tr></tbody></table></div>:<p>Select datasets above.</p>}
 </div><div className="panelbottom"><button disabled={!toCompare.length} onClick={()=>download('dataset-comparison.csv',csv(toCompare,['title',...fields.dataset]),'text/csv')}><Download/>Export comparison</button></div></Modal>}
 {modal==='synthesize'&&<Modal title="Selected evidence" close={close}><div className="panelbody"><p className="helper">These drafts use the recorded findings. Check that the studies share a meaningful population and outcome before combining their results.</p>
 <Output title="Study summaries" value={chosen.map((x,i)=>'['+(i+1)+'] '+summary(x)).join('\n\n')}/>
 <Output title="IEEE references" value={chosen.map((x,i)=>citation(x,i+1)).join('\n')}/>
 <Output title="Gaps to investigate" value={chosen.map((x,i)=>x.review==='Peer-reviewed'&&x.finding&&x.gap?gapText(x).replace('[1]','['+(i+1)+']'):'').filter(Boolean).join('\n\n')||'Add findings and gaps to peer-reviewed papers in the editor.'}/>
 </div><div className="panelbottom"><button onClick={()=>add('gap',{refs:chosen.filter(p=>p.review!=='Retracted').map(p=>p.id).join(','),title:chosen[0]?.gap||''})}><GitFork/>Map a gap</button></div></Modal>}
 {modal==='actions'&&<Modal title="Paper actions" close={close} dialog><div className="panelbody menulist"><strong>{active.title}</strong><button onClick={()=>open(active)}><BookOpen/>Review paper</button><button onClick={()=>edit(active)}><Pencil/>Edit fields and notes</button><button onClick={()=>open(active,'Cite & summarize')}><Quote/>Cite & summarize</button><button onClick={()=>add('experiment',{dataset:active.dataset||'',refs:active.id,links:active.links||'',title:active.gap||''})}><FlaskConical/>Create experiment idea</button>{statuses.filter(s=>s!==active.state).map(s=><button key={s} onClick={()=>void save({...active,state:s},true)}><CheckCircle2/>{s==='Read next'?'Add to Read next':'Mark '+s.toLowerCase()}</button>)}</div></Modal>}
 {modal==='export'&&<Modal title="Export" close={close} dialog><div className="panelbody menulist"><p className="muted">{exported.length} {chosen.length&&book?'selected':'matching'} entries in {plural[view].toLowerCase()}</p>
 <button disabled={!exported.length} onClick={()=>exportFile('csv')}><FileSpreadsheet/>All fields · CSV</button>
 {book&&<><button disabled={!exported.length} onClick={()=>exportFile('references')}><Quote/>IEEE-style references · TXT</button><button disabled={!exported.length} onClick={()=>exportFile('summaries')}><FileText/>Summaries and gaps · TXT</button></>}
 <button onClick={()=>exportFile('backup')}><Database/>Entire workspace · JSON</button></div></Modal>}
 {modal==='columns'&&<Modal title="Matrix columns" close={close} dialog><div className="panelbody"><p className="helper">The paper title and authors stay visible. Scroll across the table to see additional fields.</p><div className="choices">{unique([...defaults,...fields.paper]).filter(k=>k!=='authors').map(k=><label className="check" key={k}><input type="checkbox" checked={cols.includes(k)} onChange={()=>prefs(setPick(cols,k),false)}/>{labels[k]}</label>)}</div></div><div className="panelbottom"><button onClick={()=>prefs(defaults,false)}>Reset</button><button className="primary" onClick={close}>Done</button></div></Modal>}
 {modal==='filters'&&<Modal title="Filter papers" close={close} dialog><div className="panelbody formgrid">
 {chooser('year',matrixYears,'All years')}{chooser('focus',topics,'All topics')}{chooser('venue',unique(papers.map(p=>p.venue)).sort(),'All venues')}{chooser('dataset',unique(papers.flatMap(p=>split(p.dataset))).sort(),'All datasets')}{view==='paper'&&chooser('state',statuses,'All statuses')}{view!=='rank'&&chooser('review',reviewed,'All publications')}{chooser('kind',unique(papers.map(p=>p.kind)).sort(),'All designs')}{chooser('links',data.filter(d=>d.type==='objective').map(x=>x.id),'All objectives')}
 <label>Sort by<select value={sort} disabled={view==='rank'} onChange={e=>sortField(e.target.value)}>{sortKeys.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>
 <label>Order<select value={asc?'asc':'desc'} disabled={view==='rank'} onChange={e=>direction(e.target.value==='asc')}><option value="desc">Descending</option><option value="asc">Ascending</option></select></label>
 </div><div className="panelbottom"><button onClick={reset}>Reset</button><button className="primary" onClick={close}>Show {list.length} papers</button></div></Modal>}
 {['help','account'].includes(modal)&&<Modal title={modal==='help'?'Workspace guide':'Your workspace'} close={close}><div className="panelbody guide">
 <h2>Local workspace</h2><p>{persistent?'Changes are saved in this browser with your passphrase. Close this tab to lock it.':'This workspace is in memory. Export before closing this tab.'} Keep a private backup. Clearing site data or changing devices can remove access. The JSON backup is unencrypted and separate from any original files. Changes do not sync to other devices or services.</p>
 <div className="row wrap"><button className="primary" onClick={()=>exportFile('backup')}><Download/>Export workspace JSON</button>
 {persistent&&<button disabled={busy} onClick={()=>location.reload()}><LockKeyhole/>Lock</button>}
 <button className="danger" disabled={busy} onClick={async()=>{if(window.confirm('Remove this workspace from this browser and return to the import screen? Export first to keep your edits.')){try{await removeLocal()}catch{setError('Could not remove this copy. Reload and retry.')}}}}>Remove local copy</button></div>
 <h3>Collect and review</h3><p>Press / to search. Use Columns to compare validation strategies and missing evidence. Only searches you submit to Crossref send search terms to Crossref. Opening external links takes you to the named service.</p>
 <button onClick={()=>panel('discover')}><ScanSearch/>Find papers</button>
 {!!workspace.papers.length&&<><h3>Source files</h3><p>{workspace.papers.length} PDFs indexed. Select the original ZIP from this device in Paper files to open each verified PDF. The archive stays local. Check provisional publication details before citing. Workbooks and the roadmap are snapshots.</p></>}
 <h3>Track your reading</h3><p>Bookmark a paper to read next. Open its title to review, update notes, generate a citation or mark it completed. Select multiple papers in table view to summarize them or create a gap mapping.</p>
 <h3>Evidence boundaries</h3><p>The main review window is 2016–2026. Each topic groups related methods and background studies. Check Modalities to see whether an individual study uses multiple inputs. Verify missing fields. A proposed test is an interpretation of the evidence.</p>
 <p>Charts count each paper once by its primary topic. The shortlist uses editable evidence fields and explicit weights. Summaries, gaps and citations are assembled from saved fields. Check the source before using them in a manuscript.</p>
 <h3>Experiments and privacy</h3><p>Keep preliminary results unverified. Before completing an experiment, record the result and an evidence reference. Use study-level details and anonymous aggregate results only. Do not enter patient identifiers, raw transcripts or restricted data.</p></div></Modal>}
 {confirm&&<Modal title="Remove this entry?" dialog close={()=>ask(false)}><div className="panelbody"><p>{active.title}</p><p className="muted">It will be removed from your workspace.</p></div><div className="panelbottom"><button onClick={()=>ask(false)}>Cancel</button><button className="danger" onClick={()=>void save({...active,deleted:'yes'},true)}>Remove</button></div></Modal>}
 {error&&<Modal title="Couldn’t save this change" dialog close={()=>setError('')}><div className="panelbody"><p>{error}</p></div><div className="panelbottom"><button onClick={()=>setError('')}>Back to entry</button></div></Modal>}
 {notice&&!modal&&<div className="toast" role="status"><CheckCircle2/>{notice}</div>}
 </div>
}

