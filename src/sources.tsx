'use client'
import {useState,useEffect,useMemo,useRef,useDeferredValue} from 'react'
import {BookOpen,ExternalLink,FileText,FileSpreadsheet,Search,FolderOpen,Plus,ChevronRight,Paperclip,FlaskConical} from 'lucide-react'
import {Item,source,unique} from './model'
import {Pointer,PaperFile,Entry,readIndex,existing,extract,citePath,library,names,captions,zip} from './research'
import {Modal,Output} from './panels'
import {workspace} from './local'
const {books,plan:roadmap,notes,pageUrl}=workspace
type Props={view:string,data:Item[],open:(p:Item)=>void,edit:(p:Item)=>void,add:(p:Item)=>void,save:(p:Item)=>void,busy:boolean,locate:(x:Pointer)=>void,at:Pointer,file:File|null,setFile:(f:File|null)=>void}
function Reader({p,file,setFile}:Pick<Props,'file'|'setFile'>&{p:PaperFile}){
 const input=useRef<HTMLInputElement>(null),[url,set]=useState(''),[err,error]=useState('')
 useEffect(()=>{
  let href='',cancel=false
  set('');error('')
  if(file)extract(file,p).then(s=>{if(cancel)URL.revokeObjectURL(s);else{href=s;set(s)}}).catch(()=>{if(!cancel)error('Couldn’t verify this PDF. Disconnect and select the unchanged original ZIP in a current browser.')})
  return ()=>{cancel=true;if(href)URL.revokeObjectURL(href)}
 },[file,p])
 return <div className="reader">
 <input type="file" accept=".zip" hidden ref={input} onChange={e=>{setFile(e.target.files?.[0]||null);e.target.value=''}}/>
 <div className="row between wrap"><strong>Original PDF</strong><a className="textbtn" href={library(zip)} target="_blank" rel="noreferrer">Get ZIP <ExternalLink/></a></div>
 <p>{p.name}</p>
 {url?<div className="row wrap"><a className="btn primary" target="_blank" href={url} rel="noreferrer"><BookOpen/>Open PDF</a><a className="textbtn" download={p.name} href={url}>Save PDF</a><span className="muted">File verified</span></div>:<p>{err||(file?'Verifying file…':'Select '+workspace.archiveName+' once per session. Your browser reads the PDF locally without uploading the file.')}</p>}
 <button className="textbtn" onClick={()=>file?setFile(null):input.current?.click()}><Paperclip/>{file?'Disconnect ZIP':'Select local ZIP'}</button></div>
}
function Detail({item,known,close,props}:{item:Entry,known?:Item,close:()=>void,props:Props}){
 const {row,p,draft,blocked}=item
 const pub=draft&&source(draft)
 const action=()=>{close();if(known)props.open(known);else if(draft)props.add(draft)}
 return <Modal title={p?'Paper file':'Workbook row'} close={close}><div className="panelbody origin">
 <div className="metadata">{item.source}</div><h2 className="title">{item.title}</h2>
 <div className="row wrap"><span className={'token '+(blocked?'warn':'')}>{blocked||known?.review||item.label}</span>{item.year}<span className="grow"/>{pub&&<a className="textbtn" target="_blank" rel="noreferrer" href={pub}>{row?.[0]===8?'Search PubMed':'Check source'} <ExternalLink/></a>}</div>
 {blocked&&<p className="caution">{known?'Excluded from the main evidence review.':'Excluded from paper imports.'} {blocked==='Outside 2016–2026'?'Kept as background material.':'Check the original publication and any related notices.'}</p>}
 {p&&<>
 {draft?.doi&&<p className="muted">DOI {draft.doi}</p>}
 {p.arxiv&&<a target="_blank" rel="noreferrer" href={'https://arxiv.org/abs/'+p.arxiv}>arXiv {p.arxiv}</a>}
 <Reader p={p} file={props.file} setFile={props.setFile}/>
 {notes[p.n]&&<><h3>Reading note</h3><p>{notes[p.n]}</p></>}
 {p.refs.length>0&&<><h3>Matching workbook rows</h3><div className="tags">{p.refs.map(r=><button key={r.join()} className="mini" onClick={()=>props.locate({row:r})}>{names[r[0]]} · row {r[2]}</button>)}</div></>}
 <h3>Page references</h3><p className="helper">Text matches by PDF page. A mention can refer to another study. Confirm methods and results before adding them to the matrix.</p>
 {Object.keys(p.marks).length?<div className="definition">{Object.entries(p.marks).map(([label,pages])=><div key={label}><span>{label}</span>{pages.join(', ')}</div>)}</div>:<p>No indexed terms found. Check the original PDF.</p>}</>}
 {row&&<><p className="muted">{books[row[0]].name}</p>
 <a href={citePath(row[0])} target="_blank" rel="noreferrer" className="textbtn"><ExternalLink/>Original workbook</a><p className="helper">{captions[row[0]]}</p>
 <div className="definition">{(item.fields||[]).map((f,i)=>i&&f?<div key={i}><span>{item.head?.[i]||'Column '+String.fromCharCode(64+i)}</span>{/^https?:\/\/\S+$/.test(f)?<a href={f} target="_blank" rel="noreferrer">{f}</a>:f}</div>:null)}</div></>}
 </div><div className="panelbottom"><button onClick={close}>Back</button><div className="grow"/>{(known||(!blocked&&draft))&&<button className="primary" onClick={action}>{known?<><BookOpen/>Open matrix entry</>:<><Plus/>Review for import</>}</button>}</div></Modal>
}
const fileFilters=[['linked','In matrix'],['unlinked','Outside matrix'],['Preprint','Likely preprints'],['Background','Background'],['Retracted','Retracted'],['Outside 2016–2026','Before 2016']]
const rowFilters=[['papers','Paper leads'],['Appraisal','Appraisals'],['Matrix record','Matrix records'],['linked','In matrix'],['Check record','Check record'],['Protocol / design','Protocol / design'],['alerts','Publication alerts'],['Retracted','Retracted'],['Correction','Corrections'],['Retraction notice','Retraction notices'],['Concern','Concerns'],['Prompt only','Gap prompts']]
function Sources(props:Props){
 const {at,view}=props,pdf=view==='files'
 const [rows,set]=useState<Entry[]>([]),[fail,error]=useState(false),[attempt,retry]=useState(0)
 const [q,type]=useState(''),[book,pick]=useState(at.row?.[0]??-1),[sheet,tab]=useState(at.row?.[1]??-1),[kind,filter]=useState(''),[year,date]=useState(''),[page,paginate]=useState(0),[detail,show]=useState<Entry>()
 const query=useDeferredValue(q)
 const known=useMemo(()=>existing(props.data),[props.data])
 useEffect(()=>{let alive=true;error(false);readIndex(pdf).then(r=>{if(!alive)return;set(r);if(at.pdf||at.row)show(r.find(v=>at.pdf?v.pdf===at.pdf:v.row?.join()===at.row?.join()))}).catch(()=>{if(alive)error(true)});return()=>{alive=false}},[pdf,attempt,at])
 const visible=useMemo(()=>{
 const words=query.toLowerCase().trim().split(/\s+/)
 return rows.filter(row=>(book===-1||book===row.row?.[0])&&(sheet===-1||sheet===row.row?.[1])&&(!year||row.year===year)&&(!kind||kind==='linked'&&known(row)||kind==='unlinked'&&!known(row)||kind==='papers'&&row.draft&&!row.blocked||kind==='alerts'&&row.blocked&&row.blocked!=='Outside 2016–2026'||kind===row.label)&&words.every(w=>row.text.includes(w)))},[rows,book,sheet,year,kind,known,query])
 const list=useMemo(()=>Array.from(new Map(rows.filter(r=>r.row?.[0]===book).map(r=>[r.row![1],r.tab]))),[rows,book])
 const years=useMemo(()=>unique(rows.map(r=>r.year)).filter(y=>/^\d{4}$/.test(y)).sort().reverse(),[rows])
 const cap=15,total=visible.length,current=Math.min(page,Math.max(0,Math.ceil(total/cap)-1))
 function go(n:number){paginate(n);window.scrollTo(0,0)}
 function chooseBook(i:number){pick(i);tab(-1);filter('');date('');go(0)}
 function clear(){chooseBook(-1);type('')}
 return <>
 <div className="pagehead"><div className="heading"><h1>{pdf?'Paper files':'Excel sources'}</h1><span className="count">{pdf?workspace.papers.length+' PDFs':books.length+' workbooks'}</span></div>
 {pdf?<a href={library(zip)} className="btn" target="_blank" rel="noreferrer"><FolderOpen/>Original ZIP</a>:book>=0?<a className="btn" href={citePath(book)} target="_blank" rel="noreferrer"><ExternalLink/>Open workbook</a>:null}</div>
 <p className="intro">{pdf?'Search by title, filename, DOI or indexed term. Open a file to see matching pages and review publication details.':'Search all worksheets, including planning notes, overlapping lists and publication alerts. Row counts include repeated views of the same papers.'}</p>
 {!pdf&&<div className="bookgrid">{names.map((name,i)=><button className={i===book?'on':''} key={i} onClick={()=>chooseBook(i===book?-1:i)} title={books[i].name}><FileSpreadsheet/>{name}</button>)}</div>}
 {!pdf&&book>=0&&<div className="booknote"><strong>{books[book].name}</strong><p>{captions[book]}</p></div>}
 <div className="srcbar"><div className="search"><Search/><input aria-label="Search sources" placeholder={pdf?'Search files, datasets or terms':'Search workbook rows'} type="search" value={q} onChange={e=>{type(e.target.value);paginate(0)}}/></div>
 {book>=0&&<select aria-label="Worksheet" value={sheet} onChange={e=>{tab(Number(e.target.value));paginate(0)}}><option value="-1">All sheets</option>{list.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>}
 <select aria-label="Year" value={year} onChange={e=>{date(e.target.value);paginate(0)}}><option value="">All years</option>{years.map(y=><option key={y}>{y}</option>)}</select>
 <select aria-label="Source status" value={kind} onChange={e=>{filter(e.target.value);paginate(0)}}><option value="">All records</option>{(pdf?fileFilters:rowFilters).map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></div>
 {fail?<p className="error">Couldn’t load this index. <button onClick={()=>retry(n=>n+1)}>Retry</button></p>:!rows.length?<p role="status">Opening source index…</p>:<>
 <div className="row wrap resultcount"><strong>{total.toLocaleString('en-US')} {pdf?'files':'rows'}</strong><span className="muted">{pdf?'Publication details and text matches need checking.':'New imports start pending verification.'}</span>
 <div className="grow"/>{(q||kind||year||book>=0)&&<button className="textbtn" onClick={clear}>Clear filters</button>}</div>
 <div className="sourcelist">{visible.slice(current*cap,(current+1)*cap).map(r=>{
 const match=known(r)
 return <button key={r.row?.join()||r.pdf} className="sourcerow" onClick={()=>show(r)}>
 <span className={'glyph '+(pdf?'':'greenfile')}>{pdf?<FileText/>:<FileSpreadsheet/>}</span>
 <span className="rowbody"><span className="metadata">{r.source}{r.year?' · '+r.year:''}</span><strong>{r.title}</strong><span className="muted">{r.details}</span></span>
 <span className={'token '+(r.blocked?'warn':match?'found':'')}>{r.blocked||(match?'In matrix':r.label)}</span><ChevronRight/></button>})}
 {!total&&<div className="blank"><h2>No matching records</h2><button onClick={clear}>Clear filters</button></div>}
 </div>
 {total>cap&&<div className="row between srcpages"><button disabled={!current} onClick={()=>go(current-1)}>Previous</button><span>Page {current+1} of {Math.ceil(total/cap)}</span><button disabled={(current+1)*cap>=total} onClick={()=>go(current+1)}>Next</button></div>}</>}
 {detail&&<Detail close={()=>show(undefined)} item={detail} known={known(detail)} props={props}/>}
 </>
}
const {phases}=roadmap
function Roadmap({data,open,edit,save,busy}:Props){
 const [tab,pick]=useState('90-day plan'),[current,show]=useState<Item>()
 const byId=(id:string)=>data.find(p=>p.id===id)
 const steps=roadmap.steps.map(([days,task,goal],i)=>byId('road'+i)||{id:'road'+i,title:phases[i],type:'milestone',state:'Planned',notes:''} as Item)
 const done=steps.filter(s=>s.state==='Done').length
 const main=byId(roadmap.main)
 return <>
 <div className="pagehead"><div className="heading"><h1>Research roadmap</h1></div>
 <a className="btn" href={pageUrl} target="_blank" rel="noreferrer"><ExternalLink/>Open original Page</a></div>
 <section className="roadtop"><div><div className="row wrap"><span className="token found">Proposed first study</span><span className="muted">{roadmap.subtitle}</span></div>
 <h2>{roadmap.question}</h2>
 <p>{roadmap.explanation}</p>
 {main&&<button className="textbtn" onClick={()=>edit(main)}><FlaskConical/>View experiment</button>}</div>
 <div className="roadstat"><p>Milestones completed</p><strong>{done} <span>of {steps.length}</span></strong><progress value={done} max={steps.length}/><small>{roadmap.dated}</small></div></section>
 <div className="tabs roadtabs">{['90-day plan','Study design','Objectives','Reading order','Search queries'].map(s=><button key={s} className={tab===s?'chosen':''} onClick={()=>pick(s)}>{s}</button>)}</div>
 {tab==='90-day plan'&&<>
 <p className="srcsub">Open a milestone to log progress and evidence. Marking a milestone done leaves experiment results unchanged.</p>
 <div className="sourcelist">{steps.map((p,i)=><button className="sourcerow milestone" key={p.id} onClick={()=>show(p)}>
 <span className="days">{roadmap.steps[i][0]}</span><span className="rowbody"><strong>{p.title}</strong><span>{roadmap.steps[i][1]}</span></span>
 <span className={'token '+(p.state==='Done'?'found':p.state==='Blocked'?'warn':'')}>{p.state}</span><ChevronRight/></button>)}</div>
 {current&&<Modal title={roadmap.steps[steps.findIndex(p=>p.id===current.id)][0]} close={()=>show(undefined)}>
 <div className="panelbody"><h2 className="title">{current.title}</h2><p>{roadmap.steps[steps.findIndex(p=>p.id===current.id)][1]}</p><h3>Expected output</h3><p>{roadmap.steps[steps.findIndex(p=>p.id===current.id)][2]}</p>
 <h3>Progress</h3><select aria-label="Milestone progress" value={current.state} onChange={e=>show({...current,state:e.target.value})}>{['Planned','In progress','Blocked','Done'].map(s=><option key={s}>{s}</option>)}</select>
 <h3>Notes and evidence</h3><textarea aria-label="Notes and evidence" rows={6} maxLength={18000} placeholder="Record a decision, unresolved question, run ID or commit." value={current.notes||''} onChange={e=>show({...current,notes:e.target.value})}/>
 <p className="helper">Use aggregate study details only. Keep participant identifiers and transcripts out of this workspace.</p></div>
 <div className="panelbottom"><button onClick={()=>show(undefined)}>Cancel</button><button className="primary" disabled={busy} onClick={()=>{save(current);show(undefined)}}>Save progress</button></div></Modal>}
 </>}
 {tab==='Study design'&&<div className="roadcopy">
 {roadmap.design.map(([tag,text],i)=>tag==='h3'?<h3 key={i}>{text}</h3>:tag==='strong'?<div className="measure" key={i}><strong>{text}</strong></div>:<p key={i}>{text}</p>)}</div>}
 {tab==='Objectives'&&<div className="stack">{roadmap.goals.map(([name,q,m],i)=><article className="researchcard" key={i}><h2>{name}</h2><p>{q}</p><p className="muted">{m}</p><div className="tags">{['o','q','g','x'].map((type,j)=>{const p=byId(type+(i+1));return p?<button className="mini" key={j} onClick={()=>edit(p)}>{['Objective','Question','Gap mapping','Experiment'][j]}</button>:null})}</div></article>)}</div>}
 {tab==='Reading order'&&<div className="stack"><p>Use the roadmap’s order to check label quality and prior work first. Evidence numbers refer to the original index. Reading status changes only when you update it.</p>
 {roadmap.study.map(([why,refs],i)=><article className="researchcard" key={i}><h2>{i+1}. {why as string}</h2><div className="tags">{(refs as string[][]).map(([id,name,url])=>{
 const p=byId(roadmap.referenceMap[id]||'p'+id)
 return p?<button key={id} className="mini" onClick={()=>open(p)}><BookOpen/>[{id}] {name} · {p.state}</button>:/^https:\/\//.test(url)?<a key={id} className="textbtn" target="_blank" rel="noreferrer" href={url}>[{id}] {name} <ExternalLink/></a>:<span key={id}>[{id}] {name}</span>
 })}</div></article>)}</div>}
 {tab==='Search queries'&&<div className="roadcopy"><p>Look for studies that already test the proposed comparison. Record database, date, exact query, inclusion decisions and DOI. A search with no matches cannot establish novelty.</p>{roadmap.queries.map((v,i)=><div key={i}><Output title={roadmap.queryTitles[i]} value={v}/><a className="textbtn" href={'https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent('('+v+') AND 2016:2026[dp]')} target="_blank" rel="noreferrer">Search PubMed <ExternalLink/></a></div>)}</div>}
 </>
}
export function SourceViews(props:Props){return <div className="origin">{props.view==='roadmap'?<Roadmap {...props}/>:<Sources {...props}/>}</div>}

