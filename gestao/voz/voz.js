// voz das respostas: roda no aparelho da pessoa. O texto nao sai daqui.
importScripts('ort.js','falar.js');
const C='gestao-voz-2',A=['faber2.onnx','ort-wasm-simd-threaded.wasm','falar.wasm','falar.data'];
let S,W,D,pronto;try{caches.delete('gestao-voz-1')}catch{}

const pega=async u=>{let c=null;try{c=await caches.open(C);const r=await c.match(u);if(r)return await r.arrayBuffer()}catch{c=null}
  const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const b=await r.arrayBuffer();try{await c?.put(u,new Response(b.slice(0)))}catch{}return b};
const liga=()=>pronto||=(async()=>{const [m,o,w,d]=await Promise.all(A.map(pega));W=w;D=d;ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=o;ort.env.wasm.wasmPaths=new URL('.',self.location.href).href;S=await ort.InferenceSession.create(new Uint8Array(m),{executionProviders:['wasm'],graphOptimizationLevel:'all'});await fala('Olá.')})().catch(e=>{pronto=null;throw e});
// texto para sons da fala (espeak-ng)
// o leitor do navegador e mais antigo que a voz: troca os sons pelos que ela aprendeu
const VG='aeiouɐɛɔɪʊæyəɨ',nov=s=>s.normalize('NFD')
 .replace(/ɾə/g,'ɾ').replace(/æ/g,'ɐ').replace(/y/g,'ɪ').replace(/r/g,'ɾ').replace(/lj/g,'ʎ').replace(/ow/g,'oʊ').replace(/mwˈiŋt/g,'mˈu\u0303ɪ\u0303t').replace(/mwiŋt/g,'mu\u0303ɪ\u0303t')
 .replace(/ɐ\u0303ɪ/g,'ɐ\u0303j')
 .replace(/(ɐ\u0303|eɪ|i|o|u|ʊ)ŋ(?=[ˈˌ]?([a-zɡʃʒɲʎɾ]))/g,(m,v,c,k,t)=>{const n='pbm'.includes(c)?'m':'kɡx'.includes(c)?'ŋ':'n';return (v==='eɪ'?'e\u0303':v.length>1?v:v+'\u0303')+n})
 .replace(/u\u0303ŋ/g,'u\u0303n')
 .replace(/(ɐ\u0303|i|o|u)ŋ/g,(m,v)=>(v.length>1?v:v+'\u0303')+(v==='i'||v==='o'||v==='u'?'m':'ŋ'))
 .replace(/(eɪ|i|o)m(?=[ˈˌ]?[pb])/g,(m,v)=>(v==='eɪ'?'e':v)+'\u0303m')
 .replace(/([iɪ])([ˈˌ]?)(?=[aeouɐɛɔ])/g,'$1ʲ$2');
const MP=new Map(["_","^","$"," ","!","'","(",")",",","-",".",":",";","?","a","b","c","d","e","f","h","i","j","k","l","m","n","o","p","q","r","s","t","u","v","w","x","y","z","æ","ç","ð","ø","ħ","ŋ","œ","ǀ","ǁ","ǂ","ǃ","ɐ","ɑ","ɒ","ɓ","ɔ","ɕ","ɖ","ɗ","ɘ","ə","ɚ","ɛ","ɜ","ɞ","ɟ","ɠ","ɡ","ɢ","ɣ","ɤ","ɥ","ɦ","ɧ","ɨ","ɪ","ɫ","ɬ","ɭ","ɮ","ɯ","ɰ","ɱ","ɲ","ɳ","ɴ","ɵ","ɶ","ɸ","ɹ","ɺ","ɻ","ɽ","ɾ","ʀ","ʁ","ʂ","ʃ","ʄ","ʈ","ʉ","ʊ","ʋ","ʌ","ʍ","ʎ","ʏ","ʐ","ʑ","ʒ","ʔ","ʕ","ʘ","ʙ","ʛ","ʜ","ʝ","ʟ","ʡ","ʢ","ʲ","ˈ","ˌ","ː","ˑ","˞","β","θ","χ","ᵻ","ⱱ","0","1","2","3","4","5","6","7","8","9","̧","̃","̪","̯","̩","ʰ","ˤ","ε","↓","#","\"","↑","̺","̻","g","ʦ","X","̝","̊","ɝ","ʷ"].map((c,i)=>[c,i]));for(const [c,i] of [['aɪ',161],['aʊ',162],['ɔɪ',163],['eɪ',164],['oʊ',165]])MP.set(c,i);
const ids=t=>{const l=[...nov(t)],o=[1,0];for(let k=0;k<l.length;k++){let c=l[k];if(MP.get(c+l[k+1])>160){c+=l[k+1];k++}if(MP.has(c))o.push(MP.get(c),0)}o.push(2);return o};
const sons=async x=>{let r='';const M=await createPiperPhonemize({print:t=>r+=t,printErr(){},wasmBinary:W,getPreloadedPackage:()=>D,locateFile:u=>u});M.callMain(['-l','pt-br','--input',JSON.stringify([{text:x}]),'--espeak_data','/espeak-ng-data']);return ids(JSON.parse(r).phonemes.join(''))},
 fala=async x=>{const i=await sons(x);if(i.length<4)return new Float32Array(0);const o=await S.run({input:new ort.Tensor('int64',BigInt64Array.from(i,BigInt),[1,i.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.from([BigInt(i.length)]),[1]),scales:new ort.Tensor('float32',Float32Array.from([.5,1,.333]),[3])});
  const a=o[Object.keys(o)[0]].data;let p=0;for(const v of a){const z=Math.abs(v);if(z>p)p=z}let s=0,e=a.length-1;while(s<e&&Math.abs(a[s])<.01*p)s++;while(e>s&&Math.abs(a[e])<.01*p)e--;return Float32Array.from(a.subarray(Math.max(0,s-900),Math.min(a.length,e+1800)),v=>v/p*.8)};
// texto escrito para texto falado: numeros, dinheiro, datas, siglas e nomes
const U='zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' '),DZ=',,vinte,trinta,quarenta,cinquenta,sessenta,setenta,oitenta,noventa'.split(','),CT=',cento,duzentos,trezentos,quatrocentos,quinhentos,seiscentos,setecentos,oitocentos,novecentos'.split(','),
 cem=n=>n===100?'cem':[n>99&&CT[n/100|0],n%100>19?DZ[n%100/10|0]:n%100&&U[n%100],n%100>19&&n%10&&U[n%10]].filter(Boolean).join(' e '),
 ext=n=>{n=Math.round(n);if(!n)return 'zero';if(n>=1e12)return String(n);const g=[n/1e9|0,(n%1e9)/1e6|0,(n%1e6)/1e3|0,n%1e3],p=[];if(g[0])p.push([cem(g[0])+(g[0]>1?' bilhões':' bilhão'),g[0]]);if(g[1])p.push([cem(g[1])+(g[1]>1?' milhões':' milhão'),g[1]]);if(g[2])p.push([g[2]===1?'mil':cem(g[2])+' mil',g[2]]);if(g[3])p.push([cem(g[3]),g[3]]);return p.map(([t,v],i)=>!i?t:(i===p.length-1&&(v<100||v%100===0)?' e ':n>=1e6?', ':' ')+t).join('')},
 fem=t=>t.replace(/\bum$/,'uma').replace(/\bdois\b(?! milh| bilh)/g,'duas').replace(/entos\b(?! milh| bilh)/g,'entas').replace(/\bum(?= mil\b)/,'uma'),
 nu=s=>{const [a,b]=s.replace(/\./g,'').split(',');return [+a,b||'']},
 dec=(s,f)=>{const [a,b]=nu(s),z=b.replace(/0+$/,''),x=f?fem(ext(a)):ext(a);return z?x+' vírgula '+(z.match(/^0+/)?[...z].map(c=>U[c]).join(' '):ext(+z)):x},
 MS='janeiro,fevereiro,março,abril,maio,junho,julho,agosto,setembro,outubro,novembro,dezembro'.split(','),LE={A:'á',B:'bê',C:'cê',D:'dê',E:'é',F:'éfe',G:'gê',H:'agá',I:'i',J:'jota',K:'cá',L:'éle',M:'ême',N:'êne',O:'ó',P:'pê',Q:'quê',R:'érre',S:'ésse',T:'tê',U:'u',V:'vê',W:'dáblio',X:'xis',Y:'ípsilon',Z:'zê'},
 solet=s=>[...s].map(c=>LE[c]||U[c]).join(/\d/.test(s)?' ':'-'),N='\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?',
 FE='(?:caçamba|coleta|tonelada|nota|conta|carga|hora|viage[mn]|pessoa|medi[çc]|pergunta|foto|semana|vez|parcela|empresa|ficha|linha|pendência|compra|despesa|receita|meta|placa|baixa|folha|retirada|troca|fatura|máquina|diária|entrada|saída|cobrança|venda)',
 TR=[[/TIMAC/gi,'Tímac'],[/\bYara\b/gi,'Iára'],[/Ambientallis/gi,'Ambientális'],[/WhatsApp/gi,'uátis ép'],[/roll?[\s-]*on(?:[\s-]*roll?[\s-]*off)?/gi,'rolôn'],[/\bBunge\b/gi,'Bânge'],[/poli[\s-]?guindaste/gi,'póli guindaste'],[/\bpoli\b/gi,'póli'],[/\bXFIN\b/gi,'xis fín'],[/\bdiesel\b/gi,'dísel'],[/\bFEPAM\b/gi,'Fepám'],[/\bLTDA\b\.?/gi,'limitada'],[/\bS[./]?A\b\.?/g,'ésse á'],[/\bnº\s*/gi,'número '],[/\bPIX\b/gi,'pics'],[/\bDAS\b/g,'dáss'],[/\bPIS\b/g,'píss'],[/\bCOFINS\b/gi,'cofíns'],[/\bRAT\b/g,'rát'],[/\bCATRE\b/g,'catre'],[/\bPDF\b/g,'pê dê éfe'],[/\bvs\.?\b/gi,'contra'],[/\bkm(?=\s+[\d])/gi,'quilômetro'],[/\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\/(?:20)?(\d\d)\b/gi,(_,m,a)=>MS['janfevmarabrmaijunjulagosetoutnovdez'.indexOf(m.toLowerCase())/3]+' de 20'+a],[/\bBMs\b/g,'bê êmes'],[/\bMTRs\b/g,'ême tê érres'],[/\bNFs\b/g,'notas fiscais'],[/\bNFS?-?e?\b/g,'nota fiscal'],[/\bR\$\s*\/\s*t\b/g,'reais por tonelada']],
 falado=t=>{t=' '+t.replace(/[*_#`]/g,'').replace(/[−–—](?=\s*(?:R\$|\d))/g,'-')+' ';
  for(const [a,b] of TR)t=t.replace(a,b);
  const din=(sg,v,esc)=>{const [a,b]=nu(v);if(esc){return sg+dec(v)+' '+esc+' de reais'}const c=b?+b.padEnd(2,'0').slice(0,2):0,r=a?ext(a)+(a>=1e6&&a%1e6===0?' de':'')+(a===1?' real':' reais'):'',k=c?ext(c)+(c===1?' centavo':' centavos'):'';return sg+([r,k].filter(Boolean).join(' e ')||'zero reais')};
  return t.replace(new RegExp('(-\\s*)?R\\$\\s*(-\\s*)?('+N+')(?:\\s+(mil|milh(?:ão|ões)|bilh(?:ão|ões))(?!\\p{L}))?','gu'),(_,a,b,v,e)=>{const s=a||b?'menos ':'';return e==='mil'?s+dec(v)+' mil reais':din(s,v,e)})
  .replace(/\b([A-Z]{3})-?(\d[A-Z0-9]\d{2})\b/g,(_,a,b)=>solet(a)+' '+solet(b))
  .replace(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/g,(x,d,m,a)=>MS[m-1]?`${+d===1?'primeiro':ext(+d)} de ${MS[m-1]} de ${ext(+a)}`:x)
  .replace(/\b(0?[1-9]|1[0-2])\/(20\d\d)\b/g,(_,m,a)=>`${MS[m-1]} de ${ext(+a)}`).replace(/\b(20\d\d)-(0[1-9]|1[0-2])\b(?!-)/g,(_,a,m)=>`${MS[m-1]} de ${ext(+a)}`)
  .replace(/\b(0?[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\b/g,(_,d,m)=>`${+d===1?'primeiro':ext(+d)} de ${MS[m-1]}`)
  .replace(/\b([01]?\d|2[0-3])(?::|h)([0-5]\d)\b/g,(_,h,m)=>fem(ext(+h))+(+h===1?' hora':' horas')+(+m?' e '+ext(+m):'')).replace(/\b(\d{1,2})h\b/g,(_,h)=>fem(ext(+h))+(+h===1?' hora':' horas'))
  .replace(new RegExp('(^|[\\s(])([+-])\\s*(?='+N+')','g'),(_,a,s)=>a+(s==='-'?'menos ':'mais '))
  .replace(new RegExp('\\b('+N+')\\s*%','g'),(_,v)=>dec(v)+' por cento').replace(/%/g,' por cento')
  .replace(new RegExp('\\b('+N+')\\s*m³','g'),(_,v)=>dec(v)+(nu(v)[0]===1?' metro cúbico':' metros cúbicos')).replace(/m³/g,'metro cúbico')
  .replace(new RegExp('\\b('+N+')\\s*(t|ton|kg|km|L)\\b(?!\\p{L})','gu'),(_,v,u)=>{const k=nu(v),um=k[0]<2&&(k[0]===1||+k[1]),f=u[0]==='t';return dec(v,f)+' '+{t:'tonelada',ton:'tonelada',kg:'quilo',km:'quilômetro',L:'litro'}[u]+(um?'':'s')})
  .replace(/\b(nota|número|documento|fiscal|cupom|MTR)(\s+)(\d{4,})\b/gi,(_,a,b,n)=>a+b+solet(n)).replace(/\b\d{7,}\b/g,solet)
  .replace(/\b(\d+)[ªº°]/g,(x,n)=>x.endsWith('ª')?(['','primeira','segunda','terceira','quarta','quinta'][n]||ext(+n)):(['','primeiro','segundo','terceiro','quarto','quinto'][n]||ext(+n)))
  .replace(new RegExp('\\b('+N+')(?=\\s+(?:mil\\s+)?'+FE+')','gi'),(_,v)=>dec(v,1)).replace(new RegExp(N,'g'),v=>dec(v))
  .replace(/\b(?:DRE|CBS|IBS|MTR|BM|RH|CNPJ|CPF|RCC|INSS|FGTS|IRPJ|CSLL|ISS|ICMS|NCM|TI|IA|OS|RS|IR|BPO)\b/g,s=>solet(s))
  .replace(/\b(\p{Lu}{4,})\b/gu,s=>s[0]+s.slice(1).toLowerCase()).replace(/\s*[()[\]"“”]\s*/g,', ').replace(/\s[–—-]\s/g,', ').replace(/\//g,' por ').replace(/,\s*(?=[,.!?;:])/g,'').replace(/^[\s,]+/,'').replace(/[ \t]+/g,' ').trim()},
 // frases; as muito longas quebram na virgula e a primeira sai curta, para a voz comecar logo
 frases=t=>falado(t.replace(/\n\s*[-•·]\s*/g,'\n').replace(/([^.!?:;\n])\n+/g,'$1. ')).split(/(?<=[.!?:;])\s+|\n+/).flatMap((f,i)=>{const L=i?200:90,r=[];let a='';for(const p of f.split(/(?<=,)(?<!(?:mil|milhão|milhões|bilhão|bilhões),)\s/)){if(a&&(a+p).length>L){r.push(a.trim());a=''}a+=p+' '}r.push(a.trim());return r}).filter(f=>/\p{L}/u.test(f));
let vez=Promise.resolve(),cor=0;
onmessage=({data:m})=>{if(m.para){cor=0;return}if(m.liga){liga().then(()=>postMessage({pronto:1}),e=>postMessage({erro:String(e)}));return}cor=m.id;
  vez=vez.then(async()=>{const P=frases(m.t);postMessage({id:m.id,n:P.length});for(let i=0;i<P.length;i++){if(cor!==m.id)return;try{const a=await fala(P[i]);postMessage({id:m.id,i,a},[a.buffer])}catch(e){postMessage({id:m.id,i,falha:String(e)})}}})};
