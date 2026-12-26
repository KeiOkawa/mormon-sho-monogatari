// 確認用の簡単なサーバー（このパソコンの中だけ）。/save/名前 は切り絵の素材を art/ に、アイコン（icon-数字）を png で保存する
const http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const TYPE={html:'text/html; charset=utf-8',mp3:'audio/mpeg',webp:'image/webp',png:'image/png',json:'application/json'};
http.createServer((q,r)=>{const u=q.url.split('?')[0],n=u=='/'?'index.html':u.slice(1),end=c=>{r.writeHead(c);r.end()};
  const m=n.match(/^save\/([a-z0-9-]+)$/);
  if(q.method=='POST'&&m&&/^http:\/\/(localhost|127\.0\.0\.1):8765$/.test(q.headers.origin||'')){const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{fs.mkdirSync(path.join(root,'art'),{recursive:true});fs.writeFileSync(path.join(root,/^icon-\d+$/.test(m[1])?m[1]+'.png':'art/'+m[1]+'.webp'),Buffer.concat(b));end(200)});return}
  const v=n.match(/^wav\/(\d{1,2})$/);
  if(q.method=='POST'&&v&&/^http:\/\/(localhost|127\.0\.0\.1):8765$/.test(q.headers.origin||'')){const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{fs.mkdirSync(path.join(root,'tools','wav'),{recursive:true});fs.writeFileSync(path.join(root,'tools','wav',v[1]+'.wav'),Buffer.concat(b));end(200)});return}
  if(!/^(index\.html|icon-\d+\.png|tools\/art\.html|tools\/music\.html|music\/\d{1,2}\.mp3|seven\/[a-z0-9]+\.mp3|art\/[a-z0-9-]+\.webp|tools\/voices\.json)$/.test(n)||!fs.existsSync(path.join(root,n)))return end(404);
  r.writeHead(200,{'Content-Type':TYPE[n.split('.').pop()],'Cache-Control':'no-store'});fs.createReadStream(path.join(root,n)).pipe(r);
}).listen(8765,'127.0.0.1');
