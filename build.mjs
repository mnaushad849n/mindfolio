import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const licenses=await Promise.all(['react','react-dom','scheduler','lucide-react'].map(async name=>
  name+'\n\n'+await readFile('./node_modules/'+name+'/LICENSE','utf8')))
await writeFile('docs/NOTICE.txt',licenses.join('\n\n'))
await build({entryPoints:['src/main.tsx'],bundle:true,target:'es2022',jsx:'automatic',minify:true,
  define:{'process.env.NODE_ENV':'"production"'},legalComments:'inline',loader:{'.svg':'file'},
  assetNames:'[name]',outfile:'docs/mindfolio.js',charset:'utf8',logLevel:'info'})

