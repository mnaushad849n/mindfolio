export async function lookup(input:string){
 const q=input.trim().replace(/^(doi:\s*|https?:\/\/(dx\.)?doi\.org\/)/i,'')
 if(!q || q.length>550) return []
 const single=/^10\.\d+\//.test(q)
 const url='https://api.crossref.org/works'+(single?'/'+encodeURIComponent(q):'?'+new URLSearchParams({'query.bibliographic':q,rows:'15',filter:'from-pub-date:2016-01-01,until-pub-date:2026-12-31',select:'DOI,title,author,published,container-title,type,volume,issue,page'}))

  const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)})
  if(res.status===404)return []
  if(!res.ok)throw Error()
  const {message}=await res.json() as {message:any}
  const results=(single?[message]:message.items).map((m:any)=> {
   const names=(m.author||[]).map((a:any)=>a.name||[((a.given||'') as string).split(/\s+/).filter(Boolean).map(x=>x[0]+'.').join(' '),a.family].filter(Boolean).join(' '))
   const authors=names.length>6?names[0]+' et al.':names.length>1?names.slice(0,-1).join(', ')+(names.length>2?', and ':' and ')+names.at(-1):names.join('')
   return {title:(m.title?.[0]||'').replace(/<[^>]*>/g,''),authors,doi:m.DOI||'',venue:m['container-title']?.[0]||'',kind:m.type||'',year:String(m.published?.['date-parts']?.[0]?.[0]||''),details:[m.volume&&'vol. '+m.volume,m.issue&&'no. '+m.issue,m.page&&'pp. '+m.page].filter(Boolean).join(', '),origin:'Crossref metadata. Verify publication status and author list.'}
  }).filter((m:any)=>m.title&&Number(m.year)>=2016&&Number(m.year)<=2026)
  return results
}
