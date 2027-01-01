'use strict';
// The data files register ordinary arrays synchronously, so file:// works without fetch or modules.
globalThis.QB = (() => {
  const sources = new Map(), items = new Map();
  const firms = '幻方 九坤 衍复 佳期 宽德 邦戴数科 世纪前沿 顽岩 通登 微观博易 思勰 明汯 灵均 平方和 天演 乾象 因诺 鸣石 蒙玺 量派 黑翼 聚宽 正定 半鞅 安贤'.split(' ').concat(['Jane Street','Tower','Optiver']);
  const topics = ['概率','期望','统计','线代','微积分','逻辑','算法','编程','金融','博弈','机器学习','数感'];
  const topicsLong = ['概率与组合','期望与随机过程','统计与回归','线性代数','微积分','逻辑推理','算法与数据结构','编程与系统','金融与交易','博弈与决策','机器学习','数感与估算'];
  const topicsIcons = ['Dices','GitBranch','ChartSpline','Boxes','Sigma','Puzzle','Binary','SquareCode','TrendingUp','Brain','Bot','Calculator'];
  const levels = ['全部难度','基础','进阶','挑战'];
  const DAY = 86400000, stages = [0,1,3,7,15,30];
  function add(data) {
    for (const [id, firm, name, url, kind, desc] of data.sources) {
      if (sources.has(id)) throw Error('Duplicate source '+id);
      sources.set(id, {id,firm,name,url,kind,desc});
    }
    for (const row of data.questions) {
      const [id, sid, level, topic, title, body, choices, answer, solution, hint, relation] = row;
      const src = sources.get(sid);
      if (!src || items.has(id)) throw Error('Source missing or duplicate '+id);
      // A yes/no question may use its own affirmative and negative wording. Never remap a saved choice.
      const displayChoices = data.choiceLabels?.[id] || choices;
      const open = choices.length===0;
      const type = open ? '解答题' : choices.length === 2 ? '判断题' : '单选题';
      const label = relation === '拓展' ? '拓展' : src.kind;
      const text = [id,src.firm,topic,topicsLong[topics.indexOf(topic)],title,body,src.name,levels[level],type,label,relation].join(' ').toLowerCase();
      items.set(id, {id,sid,src,level,topic,title,body,choices,displayChoices,answer,solution,hint,relation,type,open,label,text});
    }
  }
  function dayKey(ms=Date.now()) {
    const d = new Date(ms);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  const validId = id => typeof id==='string' && items.has(id);
  const validChoice = (id,n) => Number.isInteger(n) && n>=0 && n<items.get(id).choices.length;
  function empty() {
    return {version:1, log:[], marks:[], notes:{}, retired:{}, prefs:{theme:'light', goal:10, shuffle:true}, run:null, parked:null};
  }
  // Log format [stable question id, original choice index (-1 for a written solution read), timestamp, active seconds, hint used, exam].
  function stats(data, now=Date.now()) {
    const byId = new Map(), days = new Map();
    let correct=0, firstCorrect=0, seconds=0, graded=0, attempted=0;
    for (const [id,choice,at,time,help,exam] of data.log) {
      const {open,answer}=items.get(id), ok = open?null:answer===choice, key=dayKey(at);
      let r=byId.get(id);
      if (!r) {
        r={id,open,count:0,first:ok,errors:0,correct:0,streak:0,stage:0,active:false};
        byId.set(id,r);
        if(ok) firstCorrect++;
        if(!open) attempted++;
      }
      const d=days.get(key)||{count:0,correct:0,seconds:0,ids:new Set()};
      d.ids.add(id); d.count++; d.correct+=Number(ok); d.seconds+=time; days.set(key,d);
      const reopened=-data.retired[id];
      if(reopened>0 && r.errors && r.last<=reopened && at>reopened){
        r.active=true;r.stage=0;r.streak=0;r.due=reopened;
      }
      r.count++; r.correct+=Number(ok); r.last=at; r.choice=choice; r.ok=ok;
      seconds+=time;
      if(open) continue;
      graded++;
      if(ok) {
        correct++;
        if(r.errors>0) {
          r.streak++;
          if(!help && at>=(r.due||0)) {
            r.stage=Math.min(stages.length-1,r.stage+1);
            r.due=at+stages[r.stage]*DAY;
          }
          if(r.stage>=2) r.active=false;
        }
      } else {
        r.errors++; r.active=true; r.streak=0; r.stage=0; r.due=at; r.lastError=at;
      }
    }
    for(const [id,at] of Object.entries(data.retired)) {
      const r=byId.get(id);
      if(r && r.lastError<=at) r.active=false;
      if(r?.errors && at<0 && r.last<=-at){r.active=true;r.stage=0;r.due=-at;r.streak=0;}
    }
    const wrong=[...byId.values()].filter(x=>x.active).sort((a,b)=>b.lastError-a.lastError);
    const due=wrong.filter(x=>x.due<=now);
    return {byId,days,wrong,due,correct,firstCorrect,seconds,graded,attempted,count:data.log.length,today:days.get(dayKey(now))||{count:0,correct:0,seconds:0,ids:new Set()}};
  }
  function shuffle(values,random=Math.random) {
    const a=values.slice();
    for(let i=a.length-1;i>0;i--){ const j=Math.floor(random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }
  function makeRun(ids,{name='综合练习', minutes=0, mix=true, now=Date.now(), config=null}={}) {
    ids=[...new Set(ids.filter(id=>validId(id)&&(!minutes||!items.get(id).open)))];
    if (!ids.length) throw Error('Empty round');
    const order={};
    for (const id of ids) {
      const q=items.get(id), seq=q.choices.map((_,i)=>i);
      order[id]=mix && seq.length>2 ? shuffle(seq) : seq;
    }
    return {ids, name, order, idx:0, answers:{}, elapsed:{}, hints:[], started:now, deadline:minutes?now+minutes*60000:0, finished:0,config};
  }
  function record(data,run,id,n,now) {
    data.log.push([id,n,now,Math.max(0, Math.round((run.elapsed[id]||0)/1000)),Number(run.hints.includes(id)),Number(!!run.deadline)]);
  }
  function choose(data,run,id,n,now=Date.now()) {
    if (run.finished || !run.ids.includes(id) || !validChoice(id,n) || (run.deadline && now>=run.deadline)) return false;
    if(!run.deadline && run.answers[id]!=null) return false;
    run.answers[id]=n;
    if(!run.deadline) record(data,run,id,n,now);
    return true;
  }
  function markRead(data,run,id,now=Date.now()) {
    if(run.finished || run.deadline || !run.ids.includes(id) || !items.get(id)?.open || run.answers[id]!=null)return false;
    run.answers[id]=-1;
    record(data,run,id,-1,now);
    return true;
  }
  function finish(data,run,now=Date.now()) {
    if(run.finished) return false;
    if(run.deadline) for (const id of run.ids) {
      const n = run.answers[id];
      if(n!=null) record(data,run,id,n,Math.min(now,run.deadline));
    }
    run.finished=run.deadline?Math.min(now,run.deadline):now;
    return true;
  }
  function tally(run) {
    let good=0,bad=0,blank=0,read=0;
    for(const id of run.ids){
      const n=run.answers[id];
      if(n==null) blank++; else if(items.get(id).open) read++; else if(items.get(id).answer===n) good++; else bad++;
    }
    return {good,bad,blank,read,done:good+bad+read,total:run.ids.length};
  }
  // Read only whitelisted fields. Never import markup, source URLs or question text.
  function decode(raw) {
    function check(x){if(!x) throw Error('备份损坏或题库版本不匹配');}
    function number(x,max=9e12){return Number.isSafeInteger(x)&&x>=0&&x<=max;}
    function object(x){return x && typeof x==='object' && !Array.isArray(x);}
    function ids(arr){return Array.isArray(arr)&&arr.every(validId)&&new Set(arr).size===arr.length;}
    const validEntry=(id,n,exam)=>items.get(id).open?!exam&&n===-1:validChoice(id,n);
    const d=empty();
    check(raw && raw.version===1 && Array.isArray(raw.log) && ids(raw.marks) && object(raw.prefs) && object(raw.notes) && object(raw.retired));
    d.log=raw.log.map(e=>{
      check(Array.isArray(e)&&e.length===6&&validId(e[0])&&validEntry(e[0],e[1],e[5])&&number(e[2])&&number(e[3],31536000)&&number(e[4],1)&&number(e[5],1));
      return e.slice();
    });
    d.marks=raw.marks.slice();
    for(const [id,s] of Object.entries(raw.notes)){check(validId(id)&&typeof s==='string'&&s.length<=4000);d.notes[id]=s;}
    for(const [id,t] of Object.entries(raw.retired)){check(validId(id)&&typeof t==='number'&&number(Math.abs(t)));d.retired[id]=t;}
    const p=raw.prefs;
    check(['dark','light'].includes(p.theme)&&[5,10,15,20,30,40,50,80,100].includes(p.goal)&&typeof p.shuffle==='boolean');
    d.prefs={theme:p.theme,goal:p.goal,shuffle:p.shuffle};
    function readRun(r){
      check(ids(r.ids)&&r.ids.length>0&&number(r.idx,r.ids.length-1)&&number(r.started)&&number(r.deadline)&&number(r.finished)&&ids(r.hints)&&r.hints.every(id=>r.ids.includes(id))&&typeof r.name==='string'&&r.name.length<=100&&object(r.elapsed)&&object(r.order)&&object(r.answers));
      check(!r.deadline||r.ids.every(id=>!items.get(id).open));
      const run=makeRun(r.ids,{mix:false,name:r.name,now:r.started});
      run.idx=r.idx;run.hints=r.hints.slice(); run.deadline=r.deadline; run.finished=r.finished;
      if(object(r.config)) {
        run.config={};
        for(const k of ['firm','topic','level','kind','type','scope','query','size','minutes','mode','sort','source','collection','status','set'])
          if(typeof r.config[k]==='string'&&r.config[k].length<151) run.config[k]=r.config[k];
      }
      for(const id of r.ids) {
        const order=r.order[id];
        check(Array.isArray(order)&&order.length===items.get(id).choices.length&&order.every(n=>validChoice(id,n))&&new Set(order).size===order.length);
        run.order[id]=order.slice();
        if(r.answers[id]!=null){check(validEntry(id,r.answers[id],r.deadline));run.answers[id]=r.answers[id];}
        if(r.elapsed[id]!=null){check(number(r.elapsed[id],31536000000));run.elapsed[id]=r.elapsed[id];}
      }
      return run;
    }
    if(raw.run)d.run=readRun(raw.run);
    if(raw.parked){
      d.parked=readRun(raw.parked);
      check(!d.parked.deadline);
    }
    return d;
  }
  return {add,items,sources,firms,topics,topicsLong,topicsIcons,levels,dayKey,empty,stats,shuffle,makeRun,choose,markRead,finish,tally,decode,DAY};
})();
