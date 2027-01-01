'use strict';
(() => {
const el = id => document.getElementById(id);
const main = el('main'), modal=el('dialog');
const {items,sources,topics,topicsLong,topicsIcons,levels,dayKey}=QB;
const ALL = [...items.values()], sourceList=[...sources.values()];
const firms=[...new Set([...QB.firms,...sourceList.map(s=>s.firm)])].filter(f=>ALL.some(q=>q.src.firm===f));
const isCompany=f=>f!=='经典题'&&f!=='绿皮书';
const groups=new Map([
  ['focus',{name:'重点 28 家',members:QB.firms}],
  ['cn25',{name:'国内重点 25 家',members:QB.firms.slice(0,25)}],
  ['intl3',{name:'海外重点 3 家',members:QB.firms.slice(25)}],
  ['global4',{name:'Jump、HRT、Citadel、Citadel Securities',members:['Jump Trading','HRT','Citadel','Citadel Securities']}],
  ['more',{name:'其他公司',members:firms.filter(f=>isCompany(f)&&!QB.firms.includes(f))}]
]);
const firmMatches=(name,filter)=>!filter||name===filter||!!groups.get(filter)?.members.includes(name);
const aliases=new Map([['Jane Street','janestreet 简街'],['Tower','towerresearch tower research capital'],['半鞅','半鞍'],['幻方','highflyer high-flyer'],['九坤','ubiquant'],
  ['Jump Trading','jumptrading'],['HRT','hudson river trading hudsonrivertrading 哈德逊河'],
  ['Citadel','citedal 城堡'],['Citadel Securities','citedal securities citadelsecurities 城堡证券'],
  ['绿皮书','green book greenbook']]);
const book=globalThis.QuantBook||new Map();
const commute=new Map([...(globalThis.QuantCommute||[])].filter(([id])=>items.has(id)));
const bookText=' 绿皮书 greenbook green book '+(sources.get('green')?.name||'');
const featuredName='精选10题', bankName='精选练习'+commute.size;
const curriculum=()=>({set:'featured',sort:'new',size:'10',scope:'featured10',mode:'think'});
const isShort=r=>r.config?.scope==='featured10'&&!r.deadline;
function previousDefault(r){
  if(r.deadline)return false;
  const c=r.config;
  if(!c)return ['精选练习','巧解精选'].includes(r.name);
  return c.scope==='commute'||(c.set==='featured'&&!c.scope&&c.size==='20'&&Object.keys(c).length<=4);
}
const runConfig=r=>r.config?.scope==='legacy'?curriculum():(r.config||{});
function isMatch(query,firm,text){
  if(!query)return true;
  const body=text.toLowerCase()+' '+(aliases.get(firm)||'');
  return query.trim().toLowerCase().split(/\s+/).every(piece=>body.includes(piece));
}
const decks=new Map(QuantSets.flatMap(t=>t.ids.map(id=>[id,t])));
const sims=QuantLabDemo.labs;
const comparisons=new Map();
for(const [a,b,takeaway] of QuantPairs){
  if(!items.has(a)||!items.has(b))continue;
  comparisons.set(a,{other:b,takeaway});
  comparisons.set(b,{other:a,takeaway});
}
const newCount=ALL.filter(q=>q.id.startsWith('k')).length;
const setOpts=[['','全部练习'],['featured',bankName],['book','绿皮书 · '+book.size+' 题'],['lab','有模拟验证 · '+sims.size+' 题'],['ideas','新题 · '+newCount+' 题'],['pairs','变式对练 · '+comparisons.size/2+' 对'],...QuantSets.map(s=>[s.key,s.name])];
const KEY='quantdeck.cn.v1', letters='ABCDEF';
const tabs=[['practice','BookOpen','刷题练习'],['bank','Layers','题库'],['wrong','BookMarked','错题本'],['stars','Bookmark','收藏夹'],['progress','ChartColumn','学习记录']];
const h = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,size=18,cls='')=>`<svg class="icon ${cls}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" focusable="false">${glyphs[name]||''}</svg>`;
const key=t=>`<kbd>${h(t)}</kbd>`;
const pad=n=>String(n).padStart(2,'0');
const pct=(n,total)=>total?Math.round(100*n/total)+'%':'—';
const labelTime=s=>s>=3600?Math.floor(s/3600)+' 小时 '+Math.floor(s%3600/60)+' 分钟':s>=60?Math.floor(s/60)+' 分 '+s%60+' 秒':s+' 秒';
const clock=secs=>[...(secs>=3600?[Math.floor(secs/3600)]:[]),Math.floor(secs%3600/60),Math.floor(secs%60)].map(pad).join(':');
const action=(a,v='')=>`data-act="${a}" data-val="${h(v)}"`;
const btn=(a,body,cls='',v='',extra='')=>`<button type="button" class="btn ${cls}" ${action(a,v)} ${extra}>${body}</button>`;
const ib=(a,i,desc,v='',cls='',size=19,extra='')=>btn(a,icon(i,size),'icon-btn '+cls,v,`aria-label="${h(desc)}" title="${h(desc)}" ${extra}`);
const pill=(s,c='')=>`<span class="pill ${c}">${h(s)}</span>`;
const select=(name,opts,v='',label='',className='')=>`<label class="select ${className}">${label?`<span>${h(label)}</span>`:''}<span><select name="${name}" aria-label="${h(label||opts[0][1])}">${opts.map(([val,txt])=>`<option value="${h(val)}" ${String(val)===String(v)?'selected':''}>${h(txt)}</option>`).join('')}</select>${icon('ChevronDown',15)}</span></label>`;
const storeWarning = msg=>{el('storage-warning').textContent=msg;el('storage-warning').hidden=!msg;};
let toastTimer;
function toast(msg){const box=el('toast');box.textContent=msg;box.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('show'),2400);}
let locked=false, rawBefore, data;
try {
  rawBefore=localStorage.getItem(KEY);
  data=rawBefore?QB.decode(JSON.parse(rawBefore)):QB.empty();
} catch(e) {
  locked=true; data=QB.empty();
  storeWarning('无法读取本地记录，已暂停写入。请在设置中导出备份，或换用允许本地存储的浏览器。');
}
function save(){
  if(locked)return;
  try{
    const existing=localStorage.getItem(KEY);
    // A closing tab must not overwrite a newer study session saved in another tab.
    if(existing!=null && existing!==rawBefore)return;
    const s=JSON.stringify(data);
    localStorage.setItem(KEY,s); rawBefore=s;
  }catch(e){storeWarning('浏览器存储空间不足或已被禁用。当前记录只在本页有效，请在设置中导出。');}
}
function firstRun(){
  const seen=QB.stats(data).byId;
  const ids=[...commute.keys()].sort((a,b)=>(seen.get(a)?.last||0)-(seen.get(b)?.last||0)).slice(0,10);
  const first=QB.makeRun(ids.length?ids:ALL.slice(0,10).map(q=>q.id),{name:featuredName,mix:data.prefs.shuffle,config:curriculum()});
  if(first.order.p001)first.order.p001=items.get('p001').choices.map((_,idx)=>idx);
  return first;
}
function prepareRun(){
  const r=data.run;
  if(!r){data.run=firstRun();return;}
  // Keep custom sets and timed papers intact. Only replace the former default and its short form.
  if(!previousDefault(r))return;
  if(!data.parked&&(r.finished||r.idx||r.hints.length||QB.tally(r).done)){
    r.name='上次练习';
    r.config={scope:'legacy'};
    data.parked=r;
  }
  data.run=firstRun();
}
prepareRun();
let stats=QB.stats(data), page='practice', peek=null, lastList='bank', explain=false, hint=false, summary=!!data.run.finished;
let pairBase=null, revealed=false;
const covered=()=>!current().open&&isShort(view())&&view().config.mode==='think'&&!revealed&&!view().finished&&view().answers[current().id]==null;
const shortButton=()=>btn('short',icon('Gem',16)+featuredName,'secondary commute-btn');
let qStart=0, paused=false, pending=null, pendingData=null, lastDate=dayKey(), lastStamp=0;
const pages={bank:{},wrong:{collection:'active'},stars:{collection:'saved'},sources:{}};
const view=()=>peek||data.run;
const current=()=>items.get(view().ids[view().idx]);
const exam=()=>!!data.run.deadline&&!data.run.finished;
const marked=id=>data.marks.includes(id);
const update=()=>{stats=QB.stats(data);save();};
function tickTime(){
  const t=Date.now(), r=view();
  if(qStart && page==='practice'&&!summary&&!paused&&!document.hidden&&!r.finished){
    const id=r.ids[r.idx];
    if (r.deadline || r.answers[id]==null) r.elapsed[id]=(r.elapsed[id]||0)+Math.max(0,Math.min(t-qStart,3000));
  }
  qStart=t;
}
function timer(){
  tickTime();
  const t=Date.now();
  if(exam() && t>=data.run.deadline) {closeModal();finishRun();toast('时间到，模拟笔试已自动交卷');return;}
  if(dayKey(t)!==lastDate){lastDate=dayKey(t); stats=QB.stats(data);if(!modal.open)render();}
  const target=el('time');
  if(target) {
    const r=view();
    target.textContent=clock(exam()?Math.max(0,Math.ceil((r.deadline-t)/1000)):Math.floor((r.elapsed[current().id]||0)/1000));
    target.classList.toggle('urgent',exam()&&r.deadline-t<60000);
  }
  if(t-lastStamp>15000&&page==='practice'&&!document.hidden&&!summary&&!peek&&!modal.open){lastStamp=t;save();}
}
function setTheme(){
  document.documentElement.dataset.theme=data.prefs.theme;
  document.querySelector('meta[name=theme-color]').setAttribute('content',data.prefs.theme==='light'?'#f6f7fb':'#10121d');
}
function header(){
  const night=data.prefs.theme==='dark';
  el('header').innerHTML=`<div class="wrap bar">
    <button type="button" class="brand" ${action('nav','practice')} aria-label="QuantDeck 刷题首页"><img src="./src/art/logo.svg" alt="" width="36" height="36">QuantDeck</button>
    <nav aria-label="主导航">${tabs.map(([id,i,t])=>btn('nav',icon(i,18)+t+(id==='wrong'&&stats.wrong.length?`<span class="count">${stats.wrong.length}</span>`:''),'navitem',id,page===id||page==='sources'&&id==='bank'?'aria-current="page"':'')).join('')}</nav>
    <div class="tools">${ib('keys','Keyboard','快捷键  ?','','desktop',20)}${ib('theme',night?'Sun':'Moon',night?'切换浅色':'切换深色')}${ib('settings','Settings','设置与备份')}</div></div>`;
  el('footer').innerHTML=`<div class="wrap foot"><span>${icon('HardDrive',15)}进度保存在本机浏览器</span><span>${btn('nav','题目来源','link','sources')}<i></i>${btn('keys','快捷键','link')}<i></i>${btn('settings','数据备份','link')}</span></div>`;
}
function render(top=false){
  setTheme();header();
  if(page==='practice') main.innerHTML=summary?resultScreen():practice();
  else if(page==='progress') main.innerHTML=progress();
  else if(page==='sources') main.innerHTML=sourceScreen();
  else main.innerHTML=bank();
  if(top){window.scrollTo({top:0,behavior:'instant'});main.focus({preventScroll:true});}
  qStart=Date.now();
  const squares=main.querySelector('.squares.many'),active=squares?.querySelector('.here');
  if(active)squares.scrollTop=active.offsetTop-squares.offsetTop-(squares.clientHeight-active.offsetHeight)/2;
  if(el('time')) timer();
}
function resetPanels(){explain=false;hint=false;revealed=false;}
function nav(to){
  if(exam() && to!=='practice'){toast('模拟笔试进行中，请先交卷');return;}
  tickTime();save();
  if(to!=='practice'){pairBase=null;peek=null;summary=!!data.run.finished;}
  page=to; resetPanels();stats=QB.stats(data);render(true);
}
function progressLine(done,goal,css=''){
  return `<div class="track ${css}" role="progressbar" aria-label="完成进度" aria-valuenow="${Math.min(done,goal)}" aria-valuemax="${goal}" aria-valuemin="0"><div style="width:${Math.min(done/Math.max(1,goal)*100,100)}%"></div></div>`;
}
function todayCard(){
  const t=stats.today, goal=data.prefs.goal;
  return `<section class="today card">
    <img src="./src/art/dice.svg" class="dice" alt="">
    <div class="goal-title">今日目标${goal!==data.run.ids.length?'<small>跨题组累计</small>':''} ${ib('goal','PencilLine','调整每日目标','','small',15)}</div>
    <div class="goal-count"><strong>${t.count}</strong><span>/ ${goal} 题</span></div>
    ${progressLine(t.count,goal,'goal-track')}
    <div class="today-sub">${t.count>=goal?icon('CircleCheck',16)+' 今日目标已完成':`还需完成 <b>${goal-t.count}</b> 题`}</div>
  </section>`;
}
function answerGrid(r,hidden=false,compact=false){
  return `<div class="squares ${r.ids.length>30?'many':''} ${compact?'compact':''}">${r.ids.map((id,i)=>{
    const n=r.answers[id],state=n==null?'':hidden?'chosen':items.get(id).open?'read':n===items.get(id).answer?'good':'bad';
    const status=({good:'正确',bad:'错误',chosen:'已选',read:'已读'})[state]||(items.get(id).open?'未读':'未作答');
    return btn('jump',i+1,'square '+state+(r.idx===i&&!summary?' here':''),i,`aria-label="第 ${i+1} 题，${status}" ${r.idx===i&&!summary?'aria-current="step"':''}`);
  }).join('')}</div>`;
}
function resumeButton(){
  const other=data.parked;
  if(!other||exam())return '';
  const t=QB.tally(other);
  const label=other.finished?'查看上组小结':isShort(other)?'返回精选10题':'继续上次练习';
  return btn('swap',icon('Undo2',15)+label+' · '+t.done+'/'+t.total,'link resume-previous');
}
function legend(r,t,hide=false){
  const n=r.ids.filter(id=>items.get(id).open).length;
  const scored=hide?`<span><i class="chosen"></i>已选 ${t.done}</span>`:n<t.total?`<span><i class="good"></i>答对 ${t.good}</span><span><i class="bad"></i>答错 ${t.bad}</span>`:'';
  return `<div class="legend">${scored}${n?`<span><i class="read"></i>已读 ${t.read}</span>`:''}<span><i></i>${n?'未完成':'未答'} ${t.blank}</span></div>`;
}
function roundCard(r){
  const hide=exam(), t=QB.tally(r);
  return `<section class="round card">
    <div class="together"><h2>答题卡</h2><div class="done">${t.done} / ${t.total}</div></div>
    ${answerGrid(r,hide)}
    ${legend(r,t,hide)}
    ${btn('end',r.finished?'查看小结':hide?'提交试卷':'结束练习','wide '+(hide?'primary':'secondary'))}${resumeButton()}
  </section>`;
}
function shortcutPanel(){
  return `<div class="keys-mini">${current().open?key('H')+' 提示':covered()?key('V')+' 显示选项':key('A')+'–'+key('F')+' 选项'} <i></i>${key('↵')} 下一题 <i></i>${key('E')} 解析</div>`;
}
function sourceCard(q){
  const s=q.src, pages=book.get(q.id);
  if(s.id==='green'&&pages)return `<div class="cite"><div class="together"><span class="book-page">${icon('BookOpen',16)} 绿皮书 · 第 ${h(pages)} 页</span><a href="${h(s.url)}" target="_blank" rel="noopener noreferrer">查看书目 ${icon('ExternalLink',14)}</a></div>
    <b>${h(s.name)}</b>${q.relation==='拓展'?'<p>根据本页考点设计的拓展题。</p>':''}</div>`;
  const reading=pages?`<p class="book-page">同类题见<a class="inline" href="${h(sources.get('green').url)}" target="_blank" rel="noopener noreferrer">《绿皮书》</a> · 第 ${h(pages)} 页</p>`:'';
  return `<div class="cite"><div class="together"><span>${icon('BookOpen',16)} ${h(s.firm)} · ${h(s.kind)}</span>${s.url?`<a href="${h(s.url)}" target="_blank" rel="noopener noreferrer">查看来源 ${icon('ExternalLink',14)}</a>`:''}</div>
  <b>${h(s.name)}</b>${reading}<p>${h(s.desc)}</p>${q.id==='p001'?`<p>另有一篇<a class="inline" href="${h(sources.get('as32').url)}" target="_blank" rel="noopener noreferrer">九坤二面回忆</a>提到与此题相似的题目，未提供具体人数与完整规则。</p>`:''}${q.relation==='拓展'?'<p>本题为拓展练习，仅参考材料中的考点。</p>':''}</div>`;
}
const isHosted=/^https?:$/.test(location.protocol);
function shareRow(q){
  return `<div class="share-row"><span>题号 ${h(q.id.toUpperCase())} · ${h(q.topic)} · ${levels[q.level]}</span>
    ${btn('share',isHosted?'复制本题链接':'复制题号','link')}</div>`;
}
async function copyQuestion(q){
  const value=isHosted?location.origin+location.pathname+'#q='+q.id:q.id.toUpperCase();
  try{
    await navigator.clipboard.writeText(value);
    toast(isHosted?'已复制本题链接':'题号已复制，可在题库中查找');
  }catch(err){
    showModal('手动复制',`<input id="share-value" readonly aria-label="本题地址或题号" value="${h(value)}">`);
    el('share-value').select();
  }
}
function optionText(text){
  const fraction=/^([−-]?\d{1,4})\/(\d{1,4}|e|π)$/.exec(text);
  if(fraction) return `<span class="fraction" aria-label="${h(text)}"><span>${h(fraction[1])}</span><span>${h(fraction[2])}</span></span>`;
  return h(text);
}
function labWidget(id,result){
  const {method}=sims.get(id);
  const number=x=>Number(x.toFixed(5)).toLocaleString('zh-CN',{maximumFractionDigits:5});
  let visual='';
  if(result){
    const {trace,avg,se,goal}=result;
    const radius=Math.max(...trace.map(x=>Math.abs(x-goal)),1e-7)*1.1;
    const y=x=>52-46*(x-goal)/radius;
    const points=trace.map((v,i)=>((i/(trace.length-1))*460+4).toFixed(2)+','+y(v).toFixed(2)).join(' ');
    visual=`<div class="lab-results" role="status">
       <div><span>理论值</span><b>${number(goal)}</b></div>
       <div><span>模拟均值</span><b>${number(avg)}</b></div>
       <div><span>模拟标准误</span><b>${number(se)}</b></div>
      </div>
      <svg viewBox="0 0 468 104" class="trace" role="img" aria-label="累计均值折线。中间虚线是理论值，模拟均值 ${number(avg)}">
        <path d="M4 12H464 M4 92H464" stroke="var(--line)" fill="none"/>
        <path d="M4 52H464" stroke="var(--soft)" stroke-width="1.2" stroke-dasharray="4 4"/>
        <polyline points="${points}" fill="none" stroke="var(--brand-ink)" stroke-width="2.3" stroke-linejoin="round"/>
        <circle cx="464" cy="${y(avg)}" r="3.6" fill="var(--brand-ink)"/>
      </svg>
      <div class="trace-labels"><span>500 次</span><span>虚线为理论值</span><span>20,000 次</span></div>
      <p>紫线每 500 次更新一个累计均值。重新抽样会出现波动，模拟用于检验直觉，严格结论见推导。</p>`;
  }
  return `<div class="together"><strong>${icon('Dices',19)} 蒙特卡洛验证</strong>${btn('simulate',icon('RefreshCw',15)+(result?'再试一次':'模拟 2 万次'),'secondary')}</div><p>${h(method)}</p>${visual}`;
}
function comparison(q){
  const pair=comparisons.get(q.id);
  if(!pair)return '';
  const other=items.get(pair.other);
  return `<div class="contrast-block">
    <div class="together"><strong>${icon('GitBranch',17)} 变式对练</strong><span>${h(other.src.firm)} · ${other.id.toUpperCase()}</span></div>
    <p>${h(pair.takeaway)}</p>
    ${pairBase?`<details><summary>对照原题 · ${h(other.title)}</summary><p>${h(other.body)}</p>
      <strong>原题答案　${h((other.displayChoices||other.choices)[other.answer])}</strong><p>${h(other.solution)}</p></details>`:
      btn('variant','练一练 · '+h(other.title)+icon('ChevronRight',15),'link',other.id)}
  </div>`;
}
function lastMiss(q,history){
  const prev=data.log.findLast?data.log.findLast(e=>e[0]===q.id&&e[1]!==q.answer):data.log.slice().reverse().find(e=>e[0]===q.id&&e[1]!==q.answer);
  if(!prev)return '';
  const date=new Date(history.due);
  const next=history.due>Date.now()?`下一次复习在 ${dayKey(history.due).slice(5)} ${pad(date.getHours())}:${pad(date.getMinutes())}。`:'现在可以再做一次。';
  return `<div class="review-tip"><strong>错过 ${history.errors} 次 · ${history.active?'待掌握':'已掌握'}</strong>
    <p>最近一次错选了「${h((q.displayChoices||q.choices)[prev[1]])}」。${history.active?next+'到期后不看提示答对，复习进度才会前进。':''}</p></div>`;
}
function promptText(body){
  // Leave intentional line breaks alone. Separate the final request from a long setup.
  if(body.length<100||body.includes('\n'))return h(body);
  const end=body.indexOf('？');
  const split=body.lastIndexOf('。',end<0?body.length-2:end)+1;
  const ask=body.slice(split);
  if(split<45||ask.length<10||ask.length>75||(!ask.includes('？')&&!/^(?:求|证明|说明|已知|请|试)/.test(ask)))return h(body);
  return h(body.slice(0,split))+'<span class="ask">'+h(ask)+'</span>';
}
function question(q,r){
  const id=q.id, n=r.answers[id], selected=n!=null, secs=r.elapsed[id]||0, isExam=exam(), showAnswer=!isExam&&(selected||r.finished);
  const ok=n===q.answer, order=r.order[id], ansLetter=letters[order.indexOf(q.answer)];
  const note=data.notes[id], star=marked(id), last=r.idx===r.ids.length-1;
  const history=stats.byId.get(id);
  const previous=showAnswer&&explain&&history?.errors?lastMiss(q,history):'';
  const shown=q.displayChoices||q.choices;
  const isFractions=shown.every(x=>/^([−-]?\d{1,4})\/(\d{1,4}|e|π)$/.test(x));
  const controls=`<div class="qtools">${isExam?`<span class="timer exam">${icon('Timer',17)} <span id="time">--:--</span></span>`:btn('pause',icon('Clock3',16)+' <span id="time">'+clock(Math.floor(secs/1000))+'</span>','timer','',`title="${showAnswer?'本题用时':'暂停计时'}" ${showAnswer?'disabled':''}`)}
   <i></i>${!isExam?ib('note',note?'NotebookPen':'SquarePen',note?'编辑笔记 (N)':'写笔记 (N)','',note?'accent':''):''}
   ${ib('star','Bookmark',star?'取消收藏 (S)':'收藏本题 (S)',id,star?'saved':'',20,`aria-pressed="${star}"`)}</div>`;
  const options=order.map((orig,j)=>{
    const cls=showAnswer?(orig===q.answer?' good':orig===n?' bad':' quiet'):orig===n?' chosen':'';
    return `<button type="button" class="choice${cls}" ${action('choose',orig)} aria-pressed="${n===orig}" ${showAnswer?'disabled':''}>
      <span class="letter">${letters[j]}</span><span class="option-text">${isFractions?optionText(shown[orig]):h(shown[orig])}</span>
      ${showAnswer&&orig===q.answer?icon('Check',21):showAnswer&&orig===n?icon('X',21):isExam&&orig===n?icon('CircleCheck',20):''}
    </button>`;
  }).join('');
  const hintButton=btn('hint',icon('Lightbulb',18)+(hint?'收起提示':'提示')+key('H'),'link','',`aria-expanded="${hint}"`);
  const solutionButton=btn('explain',icon(explain?'EyeOff':'Eye',17)+(explain?'收起解析':'查看解析')+key('E'),'link reveal','',`aria-expanded="${explain}"`);
  const written=`<div class="written-controls"><div class="row">${hintButton}${solutionButton}</div>
    <span class="muted">${selected?'已读 · 不计正确率':r.finished?'回看解析不计分':'查看解析记为已读，不计正确率'}</span></div>`;
  const feedback=q.open?written:showAnswer?`<div class="feedback ${ok?'yes':selected?'no':'blank'}" role="status">
     <div>${icon(ok?'CircleCheck':selected?'CircleX':'Info',20)}
     ${ok?`<strong>回答正确</strong>`:selected?`<strong>正确答案 ${ansLetter}</strong><span>${stats.byId.get(id)?.active?'已加入错题本':'已标记为掌握'}</span>`:`<strong>未作答 · 正确答案 ${ansLetter}</strong>`}</div>
     ${solutionButton}
    </div>`:'';
  const solution=(q.open||showAnswer)&&explain?`<section id="solution" class="solution"><h3>${icon('BookOpenCheck',19)} 解题思路</h3>
    ${q.solution.split(/\n+/).map(s=>`<p>${h(s)}</p>`).join('')}
    ${commute.has(id)?`<aside class="insight"><strong>${icon('Lightbulb',17)} 举一反三</strong><p>${h(commute.get(id))}</p></aside>`:''}
    ${previous}
    ${sims.has(q.id)?`<div class="experiment" id="experiment">${labWidget(q.id)}</div>`:''}
    ${comparison(q)}
    ${decks.has(q.id)?`<div class="method"><span>${icon('Lightbulb',17)}${h(decks.get(q.id).name)}</span>${btn('deck','同类练习','link',decks.get(q.id).key)}</div>`:''}
    ${sourceCard(q)}${shareRow(q)}
    ${note?`<div class="mynote"><strong>我的笔记</strong><p>${h(note)}</p></div>`:''}
    </section>`:'';
  const next=pairBase?'返回原题':peek?'返回列表':last?(isExam?'检查交卷':r.finished?'查看小结':'完成练习'):'下一题';
  return `<article class="card question">
    <div class="qtop">
      <div class="labels">${pill(q.type,'purple')}<span class="topic">${h(topicsLong[topics.indexOf(q.topic)]||q.topic)}</span><i></i>
      <span class="difficulty lv${q.level}">${icon('ChartNoAxesColumn',16)}${levels[q.level]}</span></div>${controls}
    </div>
    <div class="qtitle"><h2>${h(q.title)}</h2></div>
    <div class="prompt">${promptText(q.body)}</div>
    ${q.open?'':covered()?`<div class="covered">${btn('reveal',icon('Eye',18)+'显示选项'+key('V'),'secondary')}</div>`:`<div class="options ${q.type==='判断题'?'binary':''}" role="group" aria-label="选择答案">${options}</div>`}
    ${hint&&(q.open||!showAnswer)&&!isExam?`<aside class="hint">${icon('Lightbulb',18)}<span>${h(q.hint)}</span></aside>`:''}
    ${feedback}${solution}
    <div class="qbottom">
      <div class="row">
       ${!q.open&&!showAnswer&&!isExam?hintButton:''}
       ${isExam?'<span class="muted">交卷前可改选</span>':btn('source',icon('Info',16)+'<span>'+h(q.src.firm)+'</span>','link cite-link',id,'title="查看题目来源"')}
      </div>
      <div class="row">
       ${!peek&&r.idx>0?btn('prev','上一题','secondary prev'):''}
       ${btn('next',next+key('↵'),'primary next')}
      </div>
    </div>
  </article>`;
}
function practice(){
  const r=view(), q=current(), think=r.config?.mode==='think';
  const shortcut=!isShort(r)?shortButton():q.open?'':btn('think',icon(think?'EyeOff':'Eye',16)+'先想后选','secondary commute-btn','',`aria-pressed="${think}" title="${think?'已开启，点按后每题直接显示选项':'开启后每题先只看题干'}"`);
  return `<div class="together page-head run-head">
    <div class="page-title"><h1>${h(r.name==='改编练习'?'专项练习':r.name)}</h1>${!peek?`<div class="position"><b>${pad(r.idx+1)}</b><span>/</span>${pad(r.ids.length)}</div>`:''}</div>
    <div class="row">${peek?btn('back',icon('Undo2',17)+(pairBase?'返回原题':'返回列表'),'secondary'):exam()?btn('end',icon('ClipboardCheck')+'交卷','secondary'):`${shortcut}${btn('again',icon('Shuffle',17)+'换一组','ghost')}${btn('custom',icon('SlidersHorizontal',17)+'练习设置','secondary')}`}</div>
  </div>
  <div class="desk">
    <div>${question(q,r)}${!exam()?shortcutPanel():''}</div>
    <aside class="side">${!exam()?todayCard():''}${peek?`<section class="card message"><h2>${pairBase?'变式对练':'单题练习'}</h2><p>${q.open?'查看解析会记为已读':'这次作答会记入学习记录'}，原题组进度不变。${pairBase?'查看解析后可对照两题的解法。':''}</p>${pairBase?btn('back','返回原题','wide secondary'):btn('resume','继续原题组','wide secondary')}</section>`:roundCard(r)}</aside>
  </div>`;
}


function matches(q,f,kind='bank'){
  if(f.mode==='exam'&&q.open)return false;
  const r=stats.byId.get(q.id);
  if(kind==='wrong'){
    if(!r?.errors)return false;
    if(f.collection==='due'&&(!r.active||r.due>Date.now()))return false;
    if(f.collection==='active'&&!r.active)return false;
    if(f.collection==='cleared'&&r.active)return false;
  }
  if(kind==='stars'&&!(f.collection==='notes'?!!data.notes[q.id]:marked(q.id)))return false;
  if(f.set && !(f.set==='featured'?commute.has(q.id):f.set==='book'?book.has(q.id):f.set==='lab'?sims.has(q.id):f.set==='pairs'?comparisons.has(q.id):f.set==='ideas'?q.id.startsWith('k'):decks.get(q.id)?.key===f.set))return false;
  if(f.query&&!isMatch(f.query,q.src.firm,q.text+' '+(data.notes[q.id]||'')+(book.has(q.id)?bookText:'')))return false;
  if(!firmMatches(q.src.firm,f.firm) || f.topic&&q.topic!==f.topic || f.level&&String(q.level)!==f.level || f.type&&q.type!==f.type || f.source&&q.sid!==f.source)return false;
  if(f.kind==='改编'||f.kind==='拓展'){
    if(q.relation!==f.kind)return false;
  }else if(f.kind&&(q.src.kind!==f.kind||q.relation!=='改编'))return false;
  if(f.status==='cleared'&&(!r?.errors||r.active)||f.status==='missed'&&!r?.errors||f.status==='notes'&&!data.notes[q.id])return false;
  if(f.status==='new'&&r||f.status==='done'&&!r||f.status==='error'&&!r?.active||f.status==='saved'&&!marked(q.id)||f.status==='due'&&(!r?.active||r.due>Date.now()))return false;
  return true;
}
function filtered(f,kind='bank'){
  let arr=ALL.filter(q=>matches(q,f,kind));
  if(f.set==='featured'||f.set==='book'){
    const order=f.set==='featured'?commute:book;
    const eligible=new Set(arr.map(q=>q.id));
    arr=[...order.keys()].filter(id=>eligible.has(id)).map(id=>items.get(id));
  }
  if(f.set==='pairs'){const order=[...comparisons.keys()];arr.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));}
  if(f.set?.startsWith('deck')){const order=QuantSets.find(d=>d.key===f.set)?.ids||[];arr.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));}
  if(kind==='wrong')arr.sort((a,b)=>stats.byId.get(b.id).lastError-stats.byId.get(a.id).lastError);
  if(kind==='stars'&&f.collection==='saved')arr.sort((a,b)=>data.marks.indexOf(b.id)-data.marks.indexOf(a.id));
  return arr;
}
const kindOpts=[['','全部来源'],['改编','有题目出处'],['面经','候选人面经'],['汇编','第三方汇编'],['官方','官方公开题'],['资料','其他公开资料'],['拓展','拓展练习']];
const topicOpts=[['','全部考点'],...topics.map((t,i)=>[t,topicsLong[i]])];
const levelOpts=[['','全部难度'],...levels.slice(1).map((t,i)=>[String(i+1),t])];
const typeOpts=[['','全部题型'],['单选题','单选题'],['判断题','判断题'],['解答题','解答题']];
const statusOpts=[['','全部状态'],['new','未练习'],['done','已练习'],['error','错题本'],['due','到期错题'],['cleared','已掌握错题'],['missed','全部错过'],['saved','已收藏'],['notes','有笔记']];
const firmOpts=[['','全部公司'],...[...groups.keys(),...firms].map(t=>[t,(groups.get(t)?.name||(t==='绿皮书'?'绿皮书主来源':t))+' ('+ALL.filter(q=>firmMatches(q.src.firm,t)).length+')'])];
const sizeOpts=[5,10,15,20,30,50,80,100].map(n=>[String(n),n+' 题']).concat([['all','全部匹配题']]);
function searchField(f,placeholder='搜索题号、题干、公司或笔记'){
  return `<label class="search-field">${icon('Search',17)}<input type="search" name="query" value="${h(f.query)}" placeholder="${placeholder}" aria-label="${placeholder}" maxlength="150" autocomplete="off"></label>`;
}
function emptyState(title,text,body='',symbol='BookOpen'){
  return `<div class="empty"><span>${icon(symbol,29)}</span><h2>${h(title)}</h2><p>${h(text)}</p>${body}</div>`;
}
// Keep both halves of an unfiltered practice pair on the same page.
const perPage=f=>f.set==='pairs'?16:15;
function pageControls(n,f){
  const pages=Math.ceil(n/perPage(f)), idx=f.p||1;
  if(pages<2)return '';
  return `<div class="pagination">${btn('listPage',icon('ChevronLeft',18),'secondary',idx-1,`aria-label="上一页" ${idx===1?'disabled':''}`)}
  ${select('p',Array.from({length:pages},(_,i)=>[i+1,`第 ${i+1} / ${pages} 页`]),idx)}
  ${btn('listPage',icon('ChevronRight',18),'secondary',idx+1,`aria-label="下一页" ${idx===pages?'disabled':''}`)}</div>`;
}
function listRows(){
  const f=pages[page],arr=filtered(f,page), n=arr.length;
  const total=page==='bank'?ALL.length:filtered({collection:f.collection},page).length;
  f.p=Math.min(f.p||1,Math.max(1,Math.ceil(n/perPage(f))));
  const deck=QuantSets.find(s=>s.key===f.set);
  const isWholeSet=f.set==='featured'&&commute.size===n;
  const lead=f.set==='featured'?`<div class="deck-tip commute-tip"><span>无需纸笔，先想关键一步。展开解析看「举一反三」。</span>${isWholeSet?shortButton():''}</div>`:
    f.set==='book'?`<div class="deck-tip">${icon('BookOpen',17)}<span>《A Practical Guide to Quantitative Finance Interviews》 · 按书中页码排列</span></div>`:'';
  const tools=`${lead}${deck?`<div class="deck-tip">${icon('Lightbulb',17)} ${h(deck.tip)}</div>`:''}<div class="list-head together"><span>匹配 <b>${n}</b> 题${f.source?' · '+h(sources.get(f.source)?.name):''}</span>
  <div class="row">${btn('clear','重置筛选','link')}
  ${btn('practiceList',icon('Play',15)+'练习所选题目','primary small-main','',n?'':'disabled')}</div></div>`;
  if(!n){
    const empty=total?emptyState('没有符合条件的题目','试试减少筛选条件或更换关键词。',btn('clear','清除筛选','secondary'),'Search'):page==='wrong'?emptyState(f.collection==='due'?'暂无到期错题':f.collection==='cleared'?'还没有已掌握的错题':'错题本暂时为空','答错的题会自动出现在这里。',btn('nav','继续练习','secondary','practice'),'CheckCheck'):emptyState(f.collection==='notes'?'没有写过笔记':'还没有收藏','练习时可以为每道题单独收藏或记下思路。',btn('nav','浏览题库','secondary','bank'),'Bookmark');
    return tools+empty;
  }
  const rows=arr.slice((f.p-1)*perPage(f),f.p*perPage(f)).map(q=>{
    const id=q.id,r=stats.byId.get(id),star=marked(id), active=r?.active;
    const recent=r?.last?dayKey(r.last).slice(5).replace('-','/'):'';
    const status=page==='wrong'?active?(r.due<=Date.now()?'待复习':'下次 '+dayKey(r.due).slice(5)):'已掌握':q.open?(r?'已读':'未读'):r?(r.ok?'答对':'答错'):'未答';
    return `<div class="catalog-row">
      <button type="button" class="row-title" ${action('open',id)}>
        <span class="topic-box">${icon(topicsIcons[topics.indexOf(q.topic)],21)}</span>
        <span class="info"><strong>${h(q.title)}${data.notes[id]?icon('NotebookPen',15):''}</strong>
        <span>${f.set==='book'?'第 '+h(book.get(id))+' 页':h(q.src.firm)} · ${h(q.topic)} · ${levels[q.level]} · ${q.type}</span>
        ${page==='stars'&&data.notes[id]?`<span class="note-teaser">${h(data.notes[id])}</span>`:''}</span>
        <span class="status ${active?'warn':r?'positive':''}">${status}<span>${page==='wrong'?'错 '+r.errors+' 次':recent}</span></span>
      </button>
      ${page==='wrong'?ib('master',active?'CheckCheck':'ArchiveRestore',active?'标记为已掌握':'恢复到错题本',id):''}
      ${ib('star','Bookmark',star?'取消收藏':'收藏本题',id,star?'saved':'',19,`aria-pressed="${star}"`)}</div>`;
  }).join('');
  return tools+rows+pageControls(n,f);
}
function bank(){
  const f=pages[page], title=tabs.find(([id])=>id===page)[2], count=page==='wrong'?stats.wrong.length:page==='bank'?ALL.length:data.marks.length;
  const desc=page==='bank'?`${firms.filter(isCompany).length} 家公司、绿皮书与经典题 · ${topics.length} 类考点`:page==='wrong'?'答错即收录。到期后不看提示答对一次，隔 24 小时再答对一次即移入已掌握。':'收藏题目和个人笔记均保存在当前浏览器。';
  const modes=page==='wrong'?[['active','待掌握'],['due','到期复习'],['cleared','已掌握'],['all','全部错过']]:page==='stars'?[['saved','我的收藏'],['notes','我的笔记']]:[];
  return `<div class="page-head together"><div><div class="page-title"><h1>${title}</h1>${pill(count+' 题','purple')}</div><p class="subtitle">${desc}</p></div>
    ${page==='bank'?btn('nav',icon('BookOpen',17)+'来源与覆盖','secondary','sources'):''}</div>
    <section class="card browser">
    ${modes.length?`<div class="switcher">${modes.map(([k,label])=>btn('collection',label+' '+filtered({collection:k},page).length,k===f.collection?'on':'',k)).join('')}</div>`:''}
    ${page==='bank'?`<div class="switcher sets">${btn('deck','全部题目',!f.set?'on':'','')+btn('deck',icon('Gem',16)+bankName,f.set==='featured'?'on':'','featured')+btn('deck',icon('BookOpen',16)+'绿皮书 '+book.size,f.set==='book'?'on':'','book')+btn('deck',icon('Dices',16)+'模拟验证 '+sims.size,f.set==='lab'?'on':'','lab')}
    ${btn('deck',icon('Lightbulb',16)+'新题 '+newCount,f.set==='ideas'?'on':'','ideas')}
    ${select('set',[['','专题与对练'],...setOpts.slice(5)],f.set,'','deck-select')}</div>`:''}
    <div class="filters" id="filters">
      ${searchField(f)}${select('firm',firmOpts,f.firm)}${select('topic',topicOpts,f.topic)}
      ${select('level',levelOpts,f.level)}${select('type',typeOpts,f.type)}${select('kind',kindOpts,f.kind)}
      ${page==='bank'?select('status',statusOpts,f.status):''}
    </div>
    <div id="rows">${listRows()}</div></section>`;
}
function sourceRows(){
  const f=pages.sources;
  const records=sourceList.filter(s=>isMatch(f.query,s.firm,[s.firm,s.name,s.desc].join(' '))&&firmMatches(s.firm,f.firm)&&(!f.kind||f.kind===s.kind));
  if(!records.length)return emptyState('没有匹配的来源','试试别的关键词。',btn('clear','清除筛选','secondary'),'Search');
  return firms.map(firm=>{
    const rows=records.filter(s=>s.firm===firm);
    if(!rows.length)return '';
    const qs=ALL.filter(q=>q.src.firm===firm), extra=qs.filter(q=>q.relation==='拓展').length;
    return `<div class="source-group"><div class="together"><div><h2>${h(firm)}</h2>${extra?`<small>${extra===qs.length?'仅拓展':'含 '+extra+' 道拓展'}</small>`:''}</div>${btn('byfirm','查看全部 '+qs.length+' 题','link',firm)}</div>
      ${rows.map(s=>{
        const count=qs.filter(q=>q.sid===s.id).length;
        return `<div class="source-row"><div class="source-info">
          ${pill(s.kind)} <a href="${h(s.url)}" target="_blank" rel="noopener noreferrer">${h(s.name)} ${icon('ExternalLink',15)}</a>
          <p>${h(s.desc)}</p></div>
          ${btn('bysource',count+' 题','secondary',s.id)}</div>`;
      }).join('')}</div>`;
  }).join('');
}
function sourceScreen(){
  const f=pages.sources,n=ALL.filter(q=>q.relation==='改编').length;
  const focus=ALL.filter(q=>firmMatches(q.src.firm,'focus'));
  const direct=focus.filter(q=>q.relation==='改编');
  const practiceOnly=QB.firms.filter(firm=>!direct.some(q=>q.src.firm===firm));
  return `<div class="page-head together"><div><h1>来源与覆盖</h1><p class="subtitle">${sources.size} 条来源 · ${n} 题有出处 · ${ALL.length-n} 道拓展</p></div>${btn('nav',icon('Undo2',17)+'返回题库','secondary','bank')}</div>
  <section class="card browser"><div class="source-text">
  <div class="source-focus"><div><strong>重点 ${QB.firms.length} 家 · ${focus.length} 题</strong><p>其中 ${direct.length} 题可查到对应的公开题目。${practiceOnly.length?h(practiceOnly.join('、'))+' 目前只收录拓展练习。':''}</p></div>
  ${btn('focus','查看这 '+direct.length+' 题'+icon('ChevronRight',16),'secondary')}</div>
  <p>面经与汇编未经公司确认，官方谜题也未必用于招聘。拓展题仅参考相关考点。部分原文需登录查看。</p></div>
  <div class="filters source-filter" id="filters">${searchField(f,'搜索公司或来源')+select('firm',firmOpts,f.firm)+select('kind',[['','全部来源'],...['面经','汇编','官方','资料'].map(x=>[x,x])],f.kind)}</div>
  <div id="rows">${sourceRows()}</div></section>`;
}
function progress(){
  const recent=Array.from({length:14},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-13); const k=dayKey(d);return [k,stats.days.get(k)?.count||0];});
  const max=Math.max(...recent.map(x=>x[1]),1);
  const cells=topics.map((name,i)=>{
    const qs=ALL.filter(q=>q.topic===name); if(!qs.length)return '';
    const rs=qs.map(q=>stats.byId.get(q.id)).filter(Boolean);
    const total=rs.length,correct=rs.filter(r=>r.first).length;
    return `<button type="button" class="weak-row" ${action('bytopic',name)}><span>${icon(topicsIcons[i],18)}${topicsLong[i]}</span>${progressLine(total,qs.length)}<span>${total} / ${qs.length}</span><b>${pct(correct,rs.filter(r=>!r.open).length)}</b></button>`;
  }).join('');
  const total=stats.byId.size;
  return `<div class="page-head together"><div><h1>学习记录</h1><p class="subtitle">已练题目按题号去重。解答题查看解析后记为已读，仅计入练习量和用时。</p></div>${btn('settings',icon('Download',17)+'备份记录','secondary')}</div>
  <section class="card metric-wrap">
    ${[['已练题目',total+' / '+ALL.length],['首答正确率',pct(stats.firstCorrect,stats.attempted)],['复练正确率',pct(stats.correct-stats.firstCorrect,stats.graded-stats.attempted)],['累计用时',labelTime(stats.seconds)]].map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}
  </section>
  <div class="progress-desk">
    <section class="card chart"><div class="together"><h2>近 14 天练习</h2><span class="muted">共 ${recent.reduce((a,x)=>a+x[1],0)} 次</span></div>
      <div class="chart-bars">${recent.map(([k,n],idx)=>`<div title="${k} 练习 ${n} 次"><b>${n||''}</b><i style="height:${3+Math.round(72*n/max)}%" class="${idx===13?'current':''}"></i><span>${+k.slice(-2)}</span></div>`).join('')}</div>
    </section>
    <section class="card message review"><h2>错题复习</h2><p>到期 <b>${stats.due.length}</b> 题 · 待掌握 <b>${stats.wrong.length}</b> 题</p>${btn('due','查看到期错题','secondary wide')}</section>
  </div>
  <section class="card chart breakdown"><div class="together"><h2>考点掌握情况</h2><span class="muted">点击考点查看题目</span></div><div class="weak-row tablehead"><span>考点</span><span>覆盖进度</span><span>已练 / 全部</span><span>首答正确率</span></div>${cells}</section>
  <section class="card chart history"><h2>最近练习</h2>
    ${data.log.slice(-12).reverse().map(([id,n,at,time,help,isExam])=>{
      const q=items.get(id),d=new Date(at),correct=n===q.answer;
      return btn('open',`${q.open?icon('BookOpen',18,'read-icon'):icon(correct?'CircleCheck':'CircleX',18,correct?'positive':'warn')}<span>${h(q.title)}${q.open?' · 已读':''}</span><span>${h(q.src.firm)}</span><span>${dayKey(at).slice(5)} ${pad(d.getHours())}:${pad(d.getMinutes())}</span>`,'history-row',id);
    }).join('')||'<p class="muted">完成第一道题后，这里会显示你的练习记录。</p>'}
  </section>`;
}
function resultScreen(){
  const r=view(), t=QB.tally(r), mins=Object.values(r.elapsed).reduce((a,b)=>a+b,0);
  return `<div class="page-head together"><h1>${r.deadline?'笔试成绩':'练习小结'}</h1><div class="row">${isShort(r)?'':shortButton()}${btn('custom',icon('SlidersHorizontal',17)+'新练习','secondary')}</div></div>
    <section class="card summary"><span class="medal">${icon('Award',31)}</span>
    <h2>${r.ids.some(id=>items.get(id).open)?`已完成 ${t.done} 题，共 ${t.total} 题`:t.done?`答对 ${t.good} 题，共 ${t.total} 题`:'本组没有提交答案'}</h2>
    <p>${r.deadline?'得分率 '+pct(t.good,t.total)+' · ':t.good+t.bad?'客观题正确率 '+pct(t.good,t.good+t.bad)+' · ':''}用时 ${labelTime(Math.round(mins/1000))}</p>
    ${legend(r,t)}
    ${answerGrid(r,false,true)}
    <p class="muted">点击题号回看答案与解析，未答题不计入错题本。</p>
    <div class="actions">${t.bad+t.blank?btn('redo','重练错题和未答题','secondary'):''}${btn('again',icon('Shuffle',17)+'再来一组','primary')}</div>${resumeButton()}
    </section>`;
}

function showModal(title,body,type=''){
  tickTime();
  modal.className=type;
  modal.innerHTML=`<div class="dialog-head together"><h2 id="dialog-title">${h(title)}</h2>${ib('close','X','关闭')}</div><div class="dialog-body">${body}</div>`;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  if(type==='note-dialog')el('noteText').focus();
  if(type==='configure')adjustCustom();
}
function closeModal(){
  paused=false;qStart=Date.now();
  if(modal.open)modal.close();
  modal.innerHTML='';
}
function ask(title,message,a,yes='确定',val='',style='primary'){
  showModal(title,`<p>${h(message)}</p><div class="actions">${btn('close','取消','secondary')+btn(a,yes,style,val)}</div>`);
}
function keyHelp(){
  const entries=[
    [['1','–','6'],'选择对应选项'],[['A','–','F'],'按字母选择'],[['Enter','空格'],'下一题或结束本组'],[['←','→'],'上一题或下一题'],
    [['V'],'精选10题中显示选项'],[['E'],'查看或收起解析'],[['H'],'查看或收起提示'],[['S'],'收藏或取消收藏'],[['N'],'记录解题笔记'],[['?'],'快捷键帮助'],[['Esc'],'关闭弹窗']
  ];
  showModal('键盘快捷键',entries.map(([keys,t])=>`<div class="shortcut-line"><span>${t}</span><div>${keys.map(x=>x==='–'?x:key(x)).join(' ')}</div></div>`).join('')+'<p class="muted">解答题按 H 看提示，按 E 看解析。客观题选中即判题，作答前按 E 会选择第 5 项（若有），判题后按 E 切换解析。模拟笔试可改选，交卷后才能查看答案和解析。</p>');
}
const goals=[5,10,15,20,30,40,50,80,100].map(n=>[n,n+' 题']);
function settings(goalOnly){
  showModal(goalOnly?'调整每日目标':'设置与备份',`<div class="together setting"><label>每日目标</label>${select('goal',goals,data.prefs.goal,'','goal-select')}</div><p class="muted">目标跨题组累计，不改变每组题量。提交答案或在本组首次查看解答题解析记一题，复练也计入。</p>
    ${goalOnly?btn('close','完成','wide primary'):`
    <label class="together setting"><span>新题组打乱选项顺序</span><input type="checkbox" name="shuffle" ${data.prefs.shuffle?'checked':''}></label>
    <label class="together setting"><span>深色模式</span><input type="checkbox" name="theme" ${data.prefs.theme==='dark'?'checked':''}></label>
    <div class="divider"></div>
    <h3>本机数据</h3><p class="muted">记录只存在当前浏览器。清除网站数据或更换网址、设备前，请导出 JSON 文件。备份含题组、错题、收藏、笔记和设置。</p>
    <div class="actions evenly">${btn('export',icon('Download',17)+'导出备份','secondary')+btn('import',icon('Upload',17)+'导入备份','secondary')}</div>
    ${locked&&rawBefore?btn('recover','导出原始记录','link'):''}
    <div class="divider"></div>
    <div class="together">${btn('keys',icon('Keyboard',17)+'快捷键','link')+btn('reset','清空所有记录','link danger')}</div>`}`);
}
function download(raw,part=''){
  const a=document.createElement('a'), blob=new Blob([raw],{type:'application/json'});
  const url=URL.createObjectURL(blob);a.href=url;
  a.download='QuantDeck-'+part+dayKey()+'.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function custom(f={}){
  const isExam=f.mode==='exam';
  if(f.scope==='wrong'||f.scope==='stars') {
    const carry={due:'due',active:'error',cleared:'cleared',all:'missed',saved:'saved',notes:'notes'};
    f={...f,status:carry[f.collection]||''};
  }
  showModal('练习设置',`<form id="custom" autocomplete="off">
    <div class="modes">
      <label><input type="radio" name="mode" value="study" ${!isExam?'checked':''}><span>${icon('BookOpen',19)}<strong>日常练习</strong><small>即时判题，按需看解析</small></span></label>
      <label><input type="radio" name="mode" value="exam" ${isExam?'checked':''}><span>${icon('Timer',19)}<strong>模拟笔试</strong><small>限时作答，交卷后判题</small></span></label>
    </div>
    <div class="config-grid">
      ${select('firm',firmOpts,f.firm,'公司')+select('topic',topicOpts,f.topic,'考点')}
      ${select('level',levelOpts,f.level,'难度')+select('type',typeOpts,f.type,'题型')}
      ${select('kind',kindOpts,f.kind,'来源')+select('status',statusOpts,f.status,'练习范围')}
      ${select('size',sizeOpts,f.size||'10','题量')+select('sort',[['new','未做优先'],['random','完全随机'],['ordered','题库顺序']],f.sort,'出题顺序','order-conf')}
      ${select('set',setOpts,f.set,'题组','sets-conf')}
      ${select('minutes',[5,10,15,20,30,45,60,90,120].map(x=>[String(x),x+' 分钟']),f.minutes||'30','笔试时长','duration')}
      ${sources.has(f.source)?select('source',[['','不指定材料'],[f.source,sources.get(f.source).name]],f.source,'指定材料','by-source'):''}
      ${f.query?searchField(f,'清空可取消关键词筛选'):''}
    </div>
    <p class="muted" id="matched"></p>
    <button class="btn primary wide" id="begin" type="submit">开始练习</button>
    </form>`,'configure');
}
function readConfig(){return Object.fromEntries(new FormData(el('custom')));}
function adjustCustom(){
  const f=readConfig();
  if(f.source&&!firmMatches(sources.get(f.source)?.firm,f.firm)){
    el('custom').elements.source.value=f.source='';
  }
  const type=el('custom').elements.type;
  const written=type.querySelector('[value="解答题"]');
  written.disabled=f.mode==='exam';
  if(written.disabled&&f.type==='解答题')type.value=f.type='';
  const n=filtered(f).length, size=f.size==='all'?n:Math.min(Number(f.size)||10,n), examMode=f.mode==='exam';
  modal.querySelector('.duration').hidden=!examMode;
  modal.querySelector('.sets-conf').style.gridColumn=examMode?'auto':'1 / -1';
  el('matched').textContent=`匹配 ${n} 题，本组将抽取 ${size} 题。`+(examMode?'笔试仅含单选和判断题，到时自动交卷。':'');
  el('begin').textContent=n?(examMode?'开始笔试':'开始练习'):'暂无匹配题目';
  el('begin').disabled=!n;
}
function pendingRun(ids,args){
  if(!ids.length){toast('暂无匹配的题目');return;}
  pending={ids,args};
  const t=QB.tally(data.run);
  if(!data.run.finished&&(t.done>0||t.done===0&&data.run.idx>0)&&t.blank>0){
    ask('切换练习？','本组还有 '+t.blank+' 题未答。切换后会替换本组答题卡，已提交的记录、错题与笔记都会保留。','start','开始新题组');
  }else startRun();
}
function startRun(){
  closeModal();
  data.run=QB.makeRun(pending.ids,{...pending.args,mix:data.prefs.shuffle});
  pairBase=null;peek=null;pending=null;page='practice';summary=false;resetPanels();update();render(true);
}
function newSet(f={},again=false){
  const pool=filtered(f,f.scope||'bank');
  if(!pool.length){closeModal();toast('没有更多符合条件的题目，请重新选择练习范围');custom({...f,status:''});return;}
  let ids=pool.map(q=>q.id);
  if(f.set==='featured'&&f.sort!=='random'){
    // Preserve the curated order. Rotate on skip even if the user did not answer.
    const prior=again?data.run.ids:[], offset=ids.indexOf(prior.at(-1))+1;
    if(offset)ids=ids.slice(offset).concat(ids.slice(0,offset));
    if(f.sort!=='ordered'){
      const recent=new Set(prior);
      ids.sort((a,b)=>Number(recent.has(a))-Number(recent.has(b))||
        (stats.byId.get(a)?.last||0)-(stats.byId.get(b)?.last||0));
    }
  }else if(f.sort!=='ordered'){
    ids=QB.shuffle(ids);
    if(f.sort!=='random')ids.sort((a,b)=>Number(stats.byId.has(a))-Number(stats.byId.has(b)));
  }
  ids=ids.slice(0,f.size==='all'?ids.length:Number(f.size)||10);
  const name=f.mode==='exam'?'模拟笔试':f.scope==='featured10'?featuredName:f.scope==='wrong'||['error','due','missed','cleared'].includes(f.status)?'错题复习':f.status==='notes'||f.scope==='stars'&&f.collection==='notes'?'笔记复习':f.scope==='stars'||f.status==='saved'?'收藏练习':f.set==='featured'?'精选练习':f.set?(setOpts.find(x=>x[0]===f.set)?.[1].split(' · ')[0]||'专题练习'):f.firm?(groups.get(f.firm)?.name||f.firm)+' 专项':f.topic?f.topic+' 专项':f.kind==='改编'?'专项练习':f.kind?f.kind+'练习':'综合练习';
  pendingRun(ids,{name,minutes:f.mode==='exam'?Number(f.minutes)||30:0,config:f});
}
function finishRun(){
  tickTime();QB.finish(data,data.run);closeModal();peek=null;summary=true;resetPanels();update();render(true);
}
function end(){
  if(data.run.finished){summary=true;render(true);return;}
  const t=QB.tally(data.run);
  if(t.blank||exam()){
    ask(exam()?'确认交卷？':'结束本组练习？',`已完成 ${t.done} 题，剩余 ${t.blank} 题。${exam()?'交卷后不能改选，未答题不计分。':'结束后可以查看小结，重新练习错题和未答题。'}`,'finish',exam()?'确认交卷':'结束练习');
  }else finishRun();
}
function jump(idx){
  const r=view();
  if(idx<0||idx>=r.ids.length)return;
  tickTime();r.idx=idx;summary=false;resetPanels();save();render(true);
}
function leavePeek(){
  if(!pairBase){nav(lastList);return;}
  tickTime();
  const prior=pairBase;
  peek=prior.peek;pairBase=null;summary=false;explain=true;hint=false;
  render();
  window.scrollTo({top:prior.scroll,behavior:'instant'});
}
function step(n){
  const r=view();
  if(peek){leavePeek();return;}
  if(r.idx+n>=r.ids.length){end();return;}
  jump(r.idx+n);
}
function toggleStar(id){
  if(!items.has(id))return;
  if(marked(id))data.marks=data.marks.filter(x=>x!==id);
  else data.marks.push(id);
  save();
  if(page==='practice') render();
  else if(el('rows'))refreshRows();
  toast(marked(id)?'已加入收藏夹':'已取消收藏');
}
function choose(n){
  tickTime();
  const q=current(),r=view();
  if(covered()){toast('请先显示选项');return;}
  if(exam()&&Date.now()>=r.deadline){finishRun();return;}
  if(!QB.choose(data,r,q.id,n))return;
  hint=false;explain=false;update();render();
  const feedback=main.querySelector('.feedback');
  if(feedback && feedback.getBoundingClientRect().bottom>window.innerHeight-64)feedback.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function refreshRows(){el('rows').innerHTML=page==='sources'?sourceRows():listRows();}
function act(a,v=''){
  const r=view(),q=current();
  switch(a){
    case 'nav':nav(v);break;
    case 'close':closeModal();break;
    case 'settings':settings(false);break;
    case 'goal':settings(true);break;
    case 'keys':keyHelp();break;
    case 'theme': data.prefs.theme=data.prefs.theme==='dark'?'light':'dark';save();setTheme();header();break;
    case 'star':toggleStar(v||q.id);break;
    case 'swap':
      if(!data.parked||exam()||peek)break;
      tickTime();
      [data.run,data.parked]=[data.parked,data.run.deadline?null:data.run];
      summary=!!data.run.finished;resetPanels();update();render(true);break;
    case 'resume':peek=null;summary=!!data.run.finished;nav('practice');break;
    case 'back':leavePeek();break;
    case 'variant':
      if(exam()||!explain||pairBase||comparisons.get(q.id)?.other!==v)break;
      tickTime();pairBase={peek,scroll:window.scrollY};
      peek=QB.makeRun([v],{name:'变式对练',mix:data.prefs.shuffle});
      summary=false;resetPanels();render(true);break;
    case 'pause':
      if(!exam()&&!r.finished&&r.answers[q.id]==null){tickTime();paused=true;showModal('计时已暂停','<p>休息一下。关闭这个窗口即可继续作答。</p>'+btn('close',icon('Play',16)+'继续练习','wide primary'),'paused');}
      break;
    case 'hint':
      if(exam()||(!q.open&&(r.finished||r.answers[q.id]!=null)))break;
      hint=!hint;if(hint&&!r.finished&&r.answers[q.id]==null&&!r.hints.includes(q.id))r.hints.push(q.id);save();render();
      main.querySelector('.hint')?.scrollIntoView({block:'nearest',behavior:'smooth'});break;
    case 'explain':
      if(exam()||(!q.open&&!r.finished&&r.answers[q.id]==null)){toast('请先作答');break;}
      if(q.open&&!explain){tickTime();if(QB.markRead(data,r,q.id))update();}
      explain=!explain;render();
      if(explain){
        const box=el('solution');
        if(box.getBoundingClientRect().bottom>window.innerHeight-16)main.querySelector('.feedback,.written-controls')?.scrollIntoView({block:'start',behavior:'smooth'});
      }else main.querySelector('.feedback,.written-controls')?.scrollIntoView({block:'nearest'});
      break;
    case 'note':
      if(exam())break;
      showModal('解题笔记',`<p class="muted">${h(q.title)}</p><textarea id="noteText" rows="7" maxlength="4000" placeholder="记下关键步骤、易错点，或再做一次的思路…">${h(data.notes[q.id]||'')}</textarea>
        <div class="actions">${btn('close','取消','secondary')+btn('saveNote','保存笔记','primary')}</div>`,'note-dialog');break;
    case 'saveNote':{
      const s=el('noteText').value.trim();if(s)data.notes[q.id]=s;else delete data.notes[q.id];
      save();closeModal();render();toast(s?'笔记已保存':'笔记已清空');break;
    }
    case 'source':if(!exam())showModal('题目来源',sourceCard(items.get(v))+shareRow(q));break;
    case 'share':if(!exam())copyQuestion(q);break;
    case 'choose':choose(Number(v));break;
    case 'jump':jump(Number(v));break;
    case 'prev':step(-1);break;
    case 'next':step(1);break;
    case 'end':end();break;
    case 'finish':finishRun();break;
    case 'start':startRun();break;
    case 'short':
      if(!exam())newSet(curriculum(),isShort(data.run));
      break;
    case 'think':
      if(!isShort(r))break;
      tickTime();r.config.mode=r.config.mode==='think'?'study':'think';
      revealed=false;save();render();break;
    case 'reveal':
      if(covered()){tickTime();revealed=true;render();}
      break;
    case 'again':newSet(runConfig(data.run),true);break;
    case 'custom':custom(runConfig(data.run));break;
    case 'redo':pendingRun(r.ids.filter(id=>r.answers[id]==null||!items.get(id).open&&r.answers[id]!==items.get(id).answer),{name:'本组重练',config:runConfig(r).set==='featured'?runConfig(r):null});break;
    case 'open':
      lastList=page;peek=QB.makeRun([v],{name:'单题练习',mix:data.prefs.shuffle});summary=false;nav('practice');break;
    case 'collection':pages[page]={...pages[page],collection:v,p:1};render();break;
    case 'master':
      if(stats.byId.get(v)?.active)data.retired[v]=Date.now();
      else {
        // Negative timestamp requests another review without inventing a wrong answer.
        data.retired[v]=-Date.now();
      }
      update();render();toast(stats.byId.get(v)?.active?'已放回错题本':'已标记为掌握');break;
    case 'clear':pages[page]={collection:pages[page].collection};render();break;
    case 'focus':pages.bank={firm:'focus',kind:'改编'};nav('bank');break;
    case 'byfirm':pages.bank={firm:v};nav('bank');break;
    case 'bysource':pages.bank={source:v,firm:sources.get(v).firm};nav('bank');break;
    case 'simulate':{
      if(exam()||!explain||!sims.has(q.id))break;
      el('experiment').innerHTML=labWidget(q.id,QuantLabDemo.run(q.id));break;
    }
    case 'deck':pages.bank=page==='bank'?{...pages.bank,p:1,set:v}:{set:v};nav('bank');break;
    case 'bytopic':pages.bank={topic:v};nav('bank');break;
    case 'due':pages.wrong={collection:'due'};nav('wrong');break;
    case 'listPage':pages[page].p=Number(v);render(true);break;
    case 'practiceList':{
      const config={...pages[page],scope:page,size:'all',sort:'ordered'};
      delete config.p;
      newSet(config);break;
    }
    case 'export':download(JSON.stringify(data,null,2));break;
    case 'recover':download(rawBefore,'raw-');break;
    case 'import':el('restore').click();break;
    case 'restoreYes':
      data=pendingData;pendingData=null;locked=false;storeWarning('');resetAfterRestore();toast('已恢复学习记录');break;
    case 'reset':ask('清空本机学习记录？','会清空本浏览器的题组、历史、笔记、错题与收藏。此操作无法撤销，请先导出备份。','resetYes','确认清空','','destructive');break;
    case 'resetYes':data=QB.empty();locked=false;storeWarning('');resetAfterRestore();toast('已清空本机学习记录');break;
  }
}
function resetAfterRestore(){
  prepareRun();
  pairBase=null;peek=null;summary=!!data.run.finished;page='practice';resetPanels();closeModal();update();render(true);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(b&&!b.disabled)act(b.dataset.act,b.dataset.val);
  else if(e.target===modal){
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
  }
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal();});
modal.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='custom')newSet(readConfig());});
document.addEventListener('input',e=>{
  const f=e.target;
  if(f.closest('#custom')&&f.name==='query')adjustCustom();
  if(f.closest('#filters')&&f.name==='query'){pages[page].query=f.value;pages[page].p=1;refreshRows();}
});
document.addEventListener('change',async e=>{
  const f=e.target;
  if(f.id==='restore'&&f.files[0]){
    const file=f.files[0]; f.value='';
    try{
      if(file.size>20*1024*1024)throw Error('文件过大');
      pendingData=QB.decode(JSON.parse(await file.text()));
      ask('恢复备份？',`备份中有 ${pendingData.log.length} 次练习、${pendingData.marks.length} 道收藏和 ${Object.keys(pendingData.notes).length} 条笔记。恢复将替换本机现有记录。`,'restoreYes','恢复备份');
    }catch(err){showModal('无法导入','<p>请选择本站导出的有效 JSON 备份，原有记录未改动。</p>'+btn('close','知道了','wide secondary'));}
  }else if(f.closest('#custom'))adjustCustom();
  else if(f.closest('#filters')&&f.tagName==='SELECT'){
    if(f.name==='firm')delete pages[page].source;
    pages[page][f.name]=f.value;pages[page].p=1;refreshRows();
  }else if(f.name==='set'&&f.closest('.sets')){act('deck',f.value);}else if(f.name==='p'){act('listPage',f.value);}
  else if(f.name==='goal'){data.prefs.goal=Number(f.value);save();render();}
  else if(f.name==='theme')act('theme');
  else if(f.name==='shuffle'){data.prefs.shuffle=f.checked;save();}
});
document.addEventListener('keydown',e=>{
  if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.repeat||modal.open||e.target.closest('input,textarea,select,[contenteditable]'))return;
  const k=e.key.toUpperCase();
  if(k==='?'){e.preventDefault();keyHelp();return;}
  if(page!=='practice'||summary)return;
  if(['ENTER',' '].includes(k)&&e.target.closest('a,button'))return;
  // E selects the fifth answer while a question is open, and toggles the reasoning after grading.
  if(k==='E'&&!exam()&&(view().finished||view().answers[current().id]!=null)){e.preventDefault();act('explain');return;}
  const idx=/^[1-6]$/.test(k)?Number(k)-1:letters.indexOf(k);
  const cmd={V:'reveal',ARROWLEFT:'prev',ARROWRIGHT:'next',ENTER:'next',' ':'next',H:'hint',N:'note',S:'star',E:'explain'}[k];
  if(idx>=0&&idx<current().choices.length){e.preventDefault();choose(view().order[current().id][idx]);}
  else if(cmd){e.preventDefault();act(cmd);}
});
document.addEventListener('visibilitychange',()=>{qStart=Date.now();if(document.hidden)save();else timer();});
window.addEventListener('pagehide',()=>{tickTime();save();});
window.addEventListener('storage',e=>{
  if(e.key!==KEY||!e.newValue||e.newValue===rawBefore)return;
  try{
    data=QB.decode(JSON.parse(e.newValue)); rawBefore=e.newValue; stats=QB.stats(data);
    prepareRun();
    if(exam()||pairBase){pairBase=null;peek=null;page='practice';}
    if(!peek)summary=!!data.run.finished;
    resetPanels();render();
  }catch(err){storeWarning('另一个窗口的记录无法读取，请先导出备份。');locked=true;}
});
function readQuestionLink(){
  const set=({'#commute':'featured','#featured':'featured','#book':'book','#written':'written','#new':'ideas'})[location.hash];
  if(set&&!exam()){
    closeModal();pages.bank=set==='written'?{type:'解答题'}:set==='ideas'?{set:'ideas'}:{set};nav('bank');
    try{history.replaceState(null,'',location.href.split('#')[0]);}catch(e){}
    return;
  }
  const found=/^#q=([a-z][a-z0-9-]*)$/i.exec(location.hash);
  if(!found)return;
  const id=found[1].toLowerCase();
  if(!items.has(id)){toast('未找到这个题号');return;}
  if(exam()){toast('笔试进行中，暂不打开单题');return;}
  pairBase=null;lastList='bank';pages.bank={query:id};
  closeModal();tickTime();
  peek=QB.makeRun([id],{name:'单题练习',mix:data.prefs.shuffle});
  page='practice';summary=false;resetPanels();
  // Consume the deep link once, so refreshing an unrelated session never restarts this question.
  try{history.replaceState(null,'',location.href.split('#')[0]);}catch(e){}
  render(true);
}
window.addEventListener('hashchange',readQuestionLink);
save();render();timer();readQuestionLink();setInterval(timer,500);
})();
