'use client'
import {useState} from 'react'
import {Item,years,topics,colors} from './model'
import {CalendarDays} from 'lucide-react'
export function Charts({papers,filters,choose}:{papers:Item[],filters:Item,choose:(key:string,value:string)=>void}){
 const [hover,set]=useState(-1)
 const counts=years.map(y=>papers.filter(p=>p.year===y).length)
 const step=Math.max(1,Math.ceil(Math.max(...counts)/4))
 const areas=topics.map(f=>papers.filter(p=>p.focus===f).length)
 const total=papers.length
 const older=total-counts.reduce((a,b)=>a+b,0)
 let offset=0
 return <div className="charts">
 <section className="chart timeline"><div className="row between"><h2>Papers by year</h2><span className="subtle"><CalendarDays/>2016 – 2026{older>0?' · '+older+' outside range':''}</span></div>
 <div className="plot">
 {[4,3,2,1,0].map(n=><div key={n} className="gridline" style={{bottom:n*25+'%'}}><span>{n*step}</span></div>)}
 <div className="bars">{years.map((year,i)=><button key={year} aria-label={year+', '+counts[i]+' papers'} aria-pressed={filters.year===year} className={filters.year&&year!==filters.year?'dim':''} onClick={()=>choose('year',year)}><i style={{height:counts[i]*25/step+'%'}}><b>{counts[i]} papers</b></i><span>{year}</span></button>)}</div>
 </div></section>
 <section className="chart focus"><h2>Research focus</h2>
 <div className="donutarea">
 <div className="donut">
 <svg viewBox="0 0 136 136" aria-label="Papers by primary focus">
 {areas.map((n,i)=>{
 const len=total?100*n/total:0,at=offset;offset+=len
 if(!n)return null
 const segment=Math.max(.05,len-(len<100?Math.min(.82,len*.2):0))
 return <circle key={i} cx="68" cy="68" r="56" fill="none" strokeWidth={hover===i?21:17} pathLength="100" stroke={colors[i]} strokeDasharray={segment+' '+(100-segment)} strokeDashoffset={-at} transform="rotate(-90 68 68)" onMouseEnter={()=>set(i)} onMouseLeave={()=>set(-1)} onClick={()=>choose('focus',topics[i])} style={{cursor:'pointer',opacity:filters.focus&&filters.focus!==topics[i] ? .32:1}}/>
 })}
 </svg><div><strong>{hover>=0?areas[hover]:total}</strong><span>{hover>=0?'in focus':'Papers'}</span></div>
 </div><div className="legend">{topics.map((label,i)=><button aria-pressed={filters.focus===label} className={hover===i?'picked':''} key={label} onMouseEnter={()=>set(i)} onMouseLeave={()=>set(-1)} onClick={()=>choose('focus',label)}><i style={{background:colors[i]}}/><span>{label}</span><b>{areas[i]}</b></button>)}</div></div></section>
 </div>
}

