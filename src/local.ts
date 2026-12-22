import type {Item} from './model'
import type {PaperFile,Sheet} from './research'

type Plan={
  steps:string[][], goals:string[][], study:[string,string[][]][], queries:string[], phases:string[],
  queryTitles:string[], design:string[][], referenceMap:Item, main:string, subtitle:string, question:string,
  explanation:string, dated:string
}

export type Workspace={
  schema:string, records:Item[], papers:PaperFile[], books:{id:string,name:string}[], sheets:Sheet[],
  names:string[], captions:string[], zip:string, archiveName:string, notes:Item, pageUrl:string,
  priority:string[], compare:string[], register:Item[], flags:Item,
  cross:Record<string,{number:number,rows:number[][]}>, plan:Plan
}

export function empty():Workspace{
  return {schema:'mindfolio-v1',records:[],papers:[],books:[],sheets:[],names:[],captions:[],
    zip:'',archiveName:'',notes:{},pageUrl:'',priority:[],compare:[],register:[],flags:{},cross:{},
    plan:{steps:[],goals:[],study:[],queries:[],phases:[],queryTitles:[],design:[],referenceMap:{},
      main:'',subtitle:'',question:'',explanation:'',dated:''}}
}

export function validate(doc:Workspace){
  const bad=()=>{throw Error('Select an intact Mindfolio workspace JSON file.')}
  if(!doc||doc.schema!=='mindfolio-v1'||!doc.plan)bad()
  for(const key of ['records','papers','books','sheets','names','captions','priority','compare','register'] as const)
    if(!Array.isArray(doc[key]))bad()
  for(const key of ['steps','goals','study','queries','phases','queryTitles','design'] as const)
    if(!Array.isArray(doc.plan[key]))bad()
  if(!doc.notes||!doc.flags||!doc.cross||!doc.plan.referenceMap||
    (doc.pageUrl&&!/^https:\/\/chatgpt\.com\/space\//.test(doc.pageUrl))||
    doc.books.length!==doc.names.length||doc.sheets.some(s=>!doc.books[s.b]||!Array.isArray(s.rows)))bad()
  const ids=new Set<string>()
  for(const item of doc.records){
    if(!item?.id||ids.has(item.id)||!item.title||!item.state||
      !['paper','dataset','experiment','question','objective','gap','milestone'].includes(item.type)||
      Object.values(item).some(v=>typeof v!=='string'))bad()
    ids.add(item.id)
  }
  for(const p of doc.papers){
    if(!p?.n||!Number.isSafeInteger(p.start)||!Number.isSafeInteger(p.length)||
      !/^[a-f0-9]{64}$/.test(p.sha)||!Array.isArray(p.refs)||!p.marks)bad()
  }
  return doc
}

export const workspace=empty()
const encoder=new TextEncoder()
type Snapshot={token:string,salt:Uint8Array<ArrayBuffer>,iv:Uint8Array<ArrayBuffer>,cipher:ArrayBuffer}
let db:IDBDatabase|undefined
let secret:CryptoKey|undefined
let current:Snapshot|undefined
export let persistent=false

export async function connect(){
  const request=indexedDB.open('mindfolio-private-v1',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('local')
  db=await new Promise<IDBDatabase>((resolve,reject)=>{
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>resolve(request.result)
  })
  const read=db.transaction('local').objectStore('local').get('active')
  current=await new Promise<Snapshot|undefined>((resolve,reject)=>{
    read.onsuccess=()=>resolve(read.result)
    read.onerror=()=>reject(read.error)
  })
  return !!current
}

async function derive(pass:string,salt:Uint8Array<ArrayBuffer>){
  const source=await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},source,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}

async function write(next?:Snapshot){
  if(!db)throw Error('Browser storage unavailable. Open for this session or allow site storage.')
  const tx=db.transaction('local','readwrite')
  const store=tx.objectStore('local')
  const read=store.get('active')
  await new Promise<void>((resolve,reject)=>{
    read.onsuccess=()=>{
      if(read.result?.token!==current?.token){
        tx.abort()
        reject(Error('This workspace changed in another tab. Reload before editing.'))
        return
      }
      if(next)store.put(next,'active')
      else store.delete('active')
    }
    tx.oncomplete=()=>{current=next;resolve()}
    tx.onabort=()=>reject(Error('Could not save locally. Check available browser storage and try again.'))
  })
}

async function protect(doc:Workspace,key:CryptoKey,salt:Uint8Array<ArrayBuffer>){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(doc)))
  await write({token:crypto.randomUUID(),salt,iv,cipher})
}

export async function unlock(pass:string){
  if(!current)throw Error('No local copy found.')
  const key=await derive(pass,current.salt)
  let text:string
  try{
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:current.iv},key,current.cipher)
    text=new TextDecoder().decode(bytes)
  }catch{throw Error('Could not unlock this copy. Check your passphrase.')}
  Object.assign(workspace,validate(JSON.parse(text)))
  secret=key
  persistent=true
}

export async function start(doc:Workspace,pass:string){
  validate(doc)
  if(current)throw Error('Unlock or remove the existing local copy first.')
  if(pass){
    const salt=crypto.getRandomValues(new Uint8Array(16))
    const key=await derive(pass,salt)
    await protect(doc,key,salt)
    secret=key
    persistent=true
  }
  Object.assign(workspace,doc)
}

let changed=false
export async function saveEntry(item:Item){
  if(!item.deleted&&item.type==='experiment'&&item.state==='Completed'&&
    (!item.results?.trim()||!item.artifact?.trim()))throw Error('Record a result and a run ID, commit or evidence before marking this experiment completed.')
  const records=[JSON.parse(JSON.stringify(item)),...workspace.records.filter(r=>r.id!==item.id)]
  const next=validate({...workspace,records})
  if(secret&&current)await protect(next,secret,current.salt)
  else changed=true
  workspace.records=records
  return item
}

export function backedUp(){changed=false}
export function warnBeforeExit(e:BeforeUnloadEvent){
  if(changed){e.preventDefault();e.returnValue=true}
}
export async function removeLocal(){
  if(current)await write()
  changed=false
  location.reload()
}
