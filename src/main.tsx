import {useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowRight,FileUp,ShieldCheck,LockKeyhole,FileCheck2,Plus,ChevronLeft} from 'lucide-react'
import {empty,connect,unlock,start,removeLocal,warnBeforeExit,validate} from './local'
import type {Workspace} from './local'
import './globals.css'
import './sources.css'
import './welcome.css'

const root=createRoot(document.getElementById('root')!)
window.addEventListener('beforeunload',warnBeforeExit)

function Welcome({locked,storage}:{locked:boolean,storage:boolean}){
  const [doc,choose]=useState<Workspace>()
  const [remember,setRemember]=useState(storage)
  const [pass,change]=useState(''),[repeat,confirmPass]=useState('')
  const [problem,show]=useState(''),[busy,setBusy]=useState(false),[drag,over]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  async function selectFile(file?:File){
    if(!file||busy)return
    show('');setBusy(true)
    try{
      if(file.size>64000000||!file.name.toLowerCase().endsWith('.json'))throw Error()
      choose(validate(JSON.parse(await file.text())))
    }catch{show('Choose a valid Mindfolio JSON backup under 64 MB. The original ZIP connects inside Paper files.')}
    finally{setBusy(false)}
  }
  async function launch(){
    if(busy)return
    setBusy(true);show('')
    try{
      if(locked)await unlock(pass)
      else if(doc){
        if(remember&&(pass.length<10||pass!==repeat))throw Error('Enter the same passphrase twice, at least 10 characters long.')
        await start(doc,remember?pass:'')
      }else return
      const {default:Page}=await import('./page')
      root.render(<Page/>)
    }catch(e){show(e instanceof Error?e.message:'Unable to open this workspace.');setBusy(false)}
  }
  return <div className="gate">
    <div className="gatebar"><div><img alt="" width="35" height="35" src="./favicon.svg"/>Mindfolio</div><span><ShieldCheck/>Local workspace</span></div>
    <div className="gatebody">
      <div className="gateintro"><div className="gateeyebrow">Mental health research</div>
        <h1>From reading<br/>to <span>research.</span></h1>
        <p>Compare studies, connect evidence to your questions and track experiments in one place.</p>
        <div className="gateridge" aria-hidden="true"/>
      </div>
      <div className="gatecard">
        {locked||doc?<form onSubmit={e=>{e.preventDefault();void launch()}}>
          {!locked&&<button type="button" className="textbtn" onClick={()=>{choose(undefined);show('');change('');confirmPass('')}}><ChevronLeft/>Back</button>}
          <h2>{locked?'Unlock your workspace':doc?.records.length?'Workspace ready':'New workspace'}</h2>
          {!!doc?.records.length&&<div className="gatecount"><FileCheck2/>{doc.records.filter(p=>p.type==='paper'&&!p.deleted).length} papers · {doc.books.length} workbooks · {doc.papers.length} PDF links</div>}
          {!locked&&<label className="check"><input type="checkbox" checked={remember} disabled={!storage} onChange={e=>setRemember(e.target.checked)}/>Save an encrypted copy in this browser</label>}
          {locked||remember?<><p>{locked?'Enter the passphrase for the copy saved in this browser.':'Choose a new passphrase of at least 10 characters. Keep it safe. It can’t be reset.'}</p>
            <label>{locked?'Passphrase':'New passphrase'}<input type="password" required autoComplete={locked?'current-password':'new-password'} value={pass} onChange={e=>change(e.target.value)}/></label>
            {!locked&&<label>Confirm passphrase<input type="password" required autoComplete="new-password" value={repeat} onChange={e=>confirmPass(e.target.value)}/></label>}</>:<p>{!storage&&'Browser storage is unavailable. '}This copy will close with the tab. Export your changes before leaving.</p>}
          <button className="primary" disabled={busy}>{busy?'Opening…':locked?'Unlock workspace':remember?'Save and open':'Open for this session'}<ArrowRight/></button>
          {locked&&<button type="button" className="textbtn" disabled={busy} onClick={async()=>{if(window.confirm('Permanently remove this browser copy? Any edits missing from your last export will be lost.'))try{await removeLocal()}catch{show('Removal failed. Reload and retry.')}}}>Remove local copy and start over</button>}
        </form>:<>
          <h2>Open your workspace</h2>
          <p>Choose a Mindfolio backup from this device or start a new collection.</p>
          <input type="file" ref={input} accept=".json,application/json" hidden onChange={e=>{void selectFile(e.target.files?.[0]);e.target.value=''}}/>
          <button className={'dropzone '+(drag?'drag':'')} disabled={busy} onClick={()=>input.current?.click()} onDragOver={e=>{e.preventDefault();over(true)}} onDragLeave={()=>over(false)} onDrop={e=>{e.preventDefault();over(false);void selectFile(e.dataTransfer.files[0])}}>
            <i><FileUp/></i><strong>{busy?'Reading file…':'Import workspace'}</strong><span>Choose or drop a JSON file</span>
          </button>
          <button className="starter" disabled={busy} onClick={()=>{choose(empty());show('')}}><Plus/>Start an empty workspace</button>
        </>}
        {problem&&<div role="alert" className="error">{problem}</div>}
        <div className="gateinfo"><LockKeyhole/><span>Files and edits stay on this device. No cloud sync. JSON exports are unencrypted.</span></div>
      </div>
    </div>
    <div className="gatefoot">Mindfolio &nbsp; / &nbsp; Research workspace</div>
  </div>
}

connect().then(locked=>root.render(<Welcome locked={locked} storage={true}/>))
  .catch(()=>root.render(<Welcome locked={false} storage={false}/>))

