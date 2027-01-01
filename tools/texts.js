// ゲームの中で読み上げる文を全部取り出す
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  let js=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
  js=js.slice(0,js.lastIndexOf('}'))+';globalThis.OUT=[S,END,CARD,TEN,PHASE,KOTOBA,zuTexts(),[...YOMU,...Object.values(HTX),HOUT]]}';
  const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':any,set:()=>true,apply:()=>any,construct:()=>any});
  const c={document:any,window:{},matchMedia:()=>({matches:true}),localStorage:{getItem:()=>null,setItem(){}},performance,requestAnimationFrame(){},speechSynthesis:any,Audio:any,Image:any,addEventListener(){},console};
  vm.createContext(c);vm.runInContext(js,c);
  const [S,END,CARD,TEN,PHASE,KOTOBA,ZU,YO]=c.OUT,out=[];
  S.forEach(s=>s.steps.forEach(p=>out.push(p.t,p.win)));END.forEach(e=>out.push(e[0]));CARD.forEach(e=>out.push(e[2]));out.push(...TEN,...PHASE.map(p=>p[1]),...KOTOBA.map(q=>q[0]+"！"));
  for(const k of['しんでんだよ','いえが できた','ニーファイは なんども','あと すこし'])out.push(js.match(new RegExp(`'([^']*${k}[^']*)'`))[1]);
  for(const m of js.matchAll(/note\((?:[^'()]*\?)?'([^']+)'(?::'([^']+)')?\)/g))out.push(m[1],m[2]);
  for(const d of[1,2,3])out.push(`${d}にちめが おわったよ。 つぎは どっちかな？ はりを みてね。`);
  out.push(...ZU,...YO);
  return [...new Set(out.filter(Boolean))];
};
if(require.main===module)module.exports().forEach((t,i)=>console.log(i,t));
