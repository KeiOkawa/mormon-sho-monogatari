// VOICEVOX（No.7・読み聞かせ）で音声を作る。 node voice.js check → 読みの確認 / node voice.js make 出力先 → WAV作成
const fs=require('fs'),path=require('path'),texts=require('./texts.js')();
const API='http://127.0.0.1:50021',ID=31;
const id=t=>{let h=7;for(const c of t.replace(/\s/g,''))h=(Math.imul(h,31)+c.codePointAt(0))>>>0;return h.toString(36)};
// ゲームのひらがな文と同じ順番の、読み上げ用の漢字まじり文
const MAP=require('./readings.json'),READ=texts.map(t=>{if(!MAP[t])throw Error('読みがない: '+t);return MAP[t]});
// アクセントの直し：[読み, 高さが下がる位置]
const ACC={'ニイファイ':1,'リイハイ':1,'シュ':1,'ナンボン':1,'ユミ':2,'ネホム':1,'レムエル':1,'レエマンガワ':4,'モオサヤオオ':4,'ヘラム':1,'アミュロン':3,'アビナドム':4,'モロナイ':2,'アマリキヤ':3,'ジェルション':1,'アマロン':3,'アミナダブ':4,'コリアンタマア':5,'ヤレド':1,'エテル':1};
// 下がらずに平らに読む言葉（うしろに助詞が付いても下げない）
const FLAT=['フツカ','ミッカ','ヨッカ','トオカ','フタバン'];
// 途中で切れて読まれる名前：[読み, 高さが下がる位置]。1つにつなげる
const NAMES=[['パホオラン',3],['ミドオナイ',3],['ラコオニアス',4],['ガデアントン',4],['モリアントン',4],['クメノンハイ',4],['ゼラケムナ',4],['ギデアンハイ',4],['ギルガル',2],['アムニガダ',4],['ヒアルサム',3],['モロン',1],['エムロン',1],['メエハ',1],['キムノル',1],['アモロン',1],['アモオロン',3],['ギレアデ',2],['レホンタイ',3],['ケム',1],['アンタイ',1],['ゼネフアイ',2],['サバキツカサ',4]];
const JOIN=[['フタ','バン'],['リイ','ハイ'],['ネ','ホム'],['レム','エル'],['モオ','サヤ'],['ヘ','ラム'],['アミュ','ロン'],['ゼラ','ヘムラ'],['アビナ','ダイ'],['アビナ','ドム'],['シャ','イロム'],['モロ','ナイ'],['アマリ','キヤ'],['ジェル','ション'],['アマ','ロン'],['アミナ','ダブ'],['コリアン','タマ'],['ヤ','レド']];
const post=async(u,b)=>{const r=await fetch(API+u,{method:'POST',headers:{'Content-Type':'application/json'},body:b&&JSON.stringify(b)});if(!r.ok)throw Error(u+' '+r.status);return r};
const kata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/1/g,'イチ').replace(/2/g,'ニ').replace(/3/g,'サン').replace(/4/g,'ヨッ').replace(/[^ァ-ヶー]/g,'');
// 助詞と長音のちがいをならして比べる
const V={ア:'アカガサザタダナハバパマヤラワャァ',イ:'イキギシジチヂニヒビピミリィ',ウ:'ウクグスズツヅヌフブプムユルュゥ',エ:'エケゲセゼテデネヘベペメレェ',オ:'オコゴソゾトドノホボポモヨロヲョォ'};
const norm=s=>{s=s.replace(/ヲ/g,'オ').replace(/ヅ/g,'ズ').replace(/ヂ/g,'ジ');let o='';for(const c of s){const p=o.at(-1),v=p&&Object.keys(V).find(k=>V[k].includes(p));o+=(c=='ー'&&v)?v:(c=='ウ'&&v=='オ')?'オ':(c=='イ'&&v=='エ')?'エ':c}return o.replace(/ハ/g,'ワ').replace(/ヘ/g,'エ')};
(async()=>{
  if(texts.length!=READ.length)throw Error(`文の数がちがいます ${texts.length}/${READ.length}`);
  const out=process.argv[3],make=process.argv[2]=='make';if(make)fs.mkdirSync(out,{recursive:true});
  let bad=0,sec=0;
  for(let i=0;i<texts.length;i++){
    if(process.argv[4]&&!process.argv[4].split(',').includes(''+i))continue; // 番号を指定すると、その文だけ作る
    const q=await(await post(`/audio_query?speaker=${ID}&text=${encodeURIComponent(READ[i].replace(/ヘラム/g,"ケラム").replace(/ゼラヘムラ/g,"ゼラケムラ").replace(/ヘム(?!ラ)/g,"ケム"))}`)).json();
    const say=p=>p.moras.map(m=>m.text).join('');
    // 名前の「ヘ」が助詞の「エ」と読まれるので、「ケ」で読ませてから「ヘ」の音にもどす
    for(let k=0;k<q.accent_phrases.length-1;k++){const a=q.accent_phrases[k],b=q.accent_phrases[k+1];if(!a.pause_mora&&(say(a)=='ゼラ'&&say(b).startsWith('ケム')||say(a).endsWith('ケ')&&say(b).startsWith('ラム'))){b.moras.unshift(...a.moras);q.accent_phrases.splice(k,1)}}
    for(const p of q.accent_phrases){const j=say(p).search(/ケラム|ケムラ/);if(j>=0&&/ヘラム|ゼラヘムラ/.test(READ[i])){const m=p.moras[j];if(m.text!='ケ')throw Error('ヘの位置 '+say(p));m.text='ヘ';m.consonant='h';if(j==2)p.accent=3;if(j==0)p.accent=1}}
    for(let k=0;k<q.accent_phrases.length-1;k++){const a=q.accent_phrases[k],b=q.accent_phrases[k+1];if(!a.pause_mora&&JOIN.some(j=>say(a)==j[0]&&say(b).startsWith(j[1]))){b.moras.unshift(...a.moras);q.accent_phrases.splice(k,1)}}
    for(let k=0;k<q.accent_phrases.length;k++)for(const[n,ac]of NAMES){let j=k,r=say(q.accent_phrases[k]);const s0=r;while(r.length<n.length&&n.startsWith(r)&&!q.accent_phrases[j].pause_mora&&j+1<q.accent_phrases.length)r+=say(q.accent_phrases[++j]);if(!r.startsWith(n)||s0.length>=n.length&&r.length>n.length+3)continue;const a=q.accent_phrases[k];for(let i=k+1;i<=j;i++)a.moras.push(...q.accent_phrases[i].moras);a.pause_mora=q.accent_phrases[j].pause_mora;q.accent_phrases.splice(k+1,j-k);let L=0,m=0;while(L<ac){L++;m++}a.accent=m;
      // かわりの音で読ませた名前を、もとの音にもどす
      if(n=='ケム'||n=='ゼラケムナ'){const x=a.moras[n=='ケム'?0:2];if(x.text!='ケ')throw Error('ヘの位置');x.text='ヘ';x.consonant='h'}if(n=='ゼネフアイ')a.moras.splice(2,2,{...a.moras[3],text:'ファ',consonant:'f',consonant_length:.08});break}
    for(const p of q.accent_phrases){const r=p.moras.map(m=>m.text).join('');for(const k in ACC)if(r.startsWith(k)&&r.length<=k.length+2)p.accent=ACC[k];if(FLAT.some(k=>r==k||r==k+'ノ'))p.accent=p.moras.length}
    q.accent_phrases=await(await post(`/mora_data?speaker=${ID}`,q.accent_phrases)).json();
    const said=q.accent_phrases.map(p=>p.moras.map(m=>m.text).join('')).join('');
    const same=norm(said)==norm(kata(texts[i]));if(!same)bad++;
    if(!make){console.log(i,same?'OK':'ちがう',q.accent_phrases.map(p=>p.moras.map((m,j)=>m.text+(j+1==p.accent?"'":'')).join('')+(p.pause_mora?'、':'')).join('/'));if(!same)console.log('   ',norm(said),'\n   ',norm(kata(texts[i])));continue}
    Object.assign(q,{speedScale:1.08,volumeScale:1.2,prePhonemeLength:.1,postPhonemeLength:.2,outputSamplingRate:44100,outputStereo:false});
    const w=Buffer.from(await(await post(`/synthesis?speaker=${ID}`,q)).arrayBuffer());sec+=(w.length-44)/88200;
    fs.writeFileSync(path.join(out,id(texts[i])+'.wav'),w);
  }
  console.log('文',texts.length,'読みのちがい',bad,'ID重複なし',new Set(texts.map(id)).size==texts.length,'秒',sec.toFixed(0));
})();
