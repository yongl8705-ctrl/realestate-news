// 부동산 뉴스 제목과 링크를 모아 docs/live.json으로 저장한다. 설치할 것 없음(Node 18+)
import{G,HOUSE,SKIP,RG,AD}from"./rules.mjs";
import{readFile,writeFile,mkdir}from"node:fs/promises";
const FEEDS=(process.env.FEEDS?JSON.parse(process.env.FEEDS):[["한국경제","https://www.hankyung.com/feed/realestate"],["매일경제","https://www.mk.co.kr/rss/50300009/"],["국토교통부","http://www.molit.go.kr/dev/board/board_rss.jsp?rss_id=NEWS"]]);
const OUT=process.env.OUT||"docs/live.json",KEEP=60;
const un=s=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]+>/g,"").replace(/&(#x?[0-9a-f]+|\w+);/gi,(m,e)=>e[0]=="#"?String.fromCodePoint(e[1]=="x"?parseInt(e.slice(2),16):+e.slice(1)):({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",hellip:"…",middot:"·"})[e]??m).replace(/\s+/g," ").trim();
const tag=(x,t)=>un(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`,"i"))?.[1]||"");
export function parse(xml,s){return[...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map(([x])=>{const t=tag(x,"title"),u=tag(x,"link").replace(/^http:/,"https:"),at=Date.parse(tag(x,"pubDate")||tag(x,"dc:date"));if(!t||!/^https:\/\//.test(u)||!(at>0)||at>Date.now()+36e5||SKIP.test(t)||AD(t)||!HOUSE.test(t))return null;const r=Object.keys(RG).filter(k=>RG[k].test(t)),g=G.find(g=>g[1].test(t))?.[0];return g?{d:new Date(at+324e5).toISOString().slice(0,10),at,g,t:t.length>70?t.slice(0,69)+"…":t,s,u,...(r.length?{r}:{})}:null}).filter(Boolean)}
const old=await readFile(OUT,"utf8").then(JSON.parse).catch(()=>({news:[]}));let all=[],ok=0;
for(const[s,u]of FEEDS)try{const r=await fetch(u,{signal:AbortSignal.timeout(2e4),headers:{"user-agent":"Mozilla/5.0 (news-reader)"}});if(!r.ok)throw Error(r.status);const b=Buffer.from(await r.arrayBuffer()),h=b.subarray(0,200).toString("latin1"),L=parse(new TextDecoder(/euc-kr|ks_c/i.test(h)?"euc-kr":"utf-8").decode(b),s);console.log(s,L.length+"개");ok++;all.push(...L)}catch(e){console.log(s,"받지 못함:",e.message)}
if(!ok){console.log("모두 받지 못해서 예전 소식을 그대로 둬요.");process.exit(old.news.length?0:1)}
const seen=new Set(),key=t=>t.replace(/[^가-힣0-9A-Za-z]/g,"").slice(0,16),news=[...all,...old.news].sort((a,b)=>b.at-a.at).filter(x=>Date.now()-x.at<7*864e5&&!AD(x.t)&&!seen.has(x.u)&&!seen.has(key(x.t))&&seen.add(x.u)&&seen.add(key(x.t))).slice(0,KEEP);
await mkdir(OUT.replace(/\/[^/]*$/,"")||".",{recursive:true});await writeFile(OUT,JSON.stringify({at:Date.now(),news}));console.log("저장",news.length+"개");
