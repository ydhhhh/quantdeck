'use strict';
// Small experiments use independent draws from the model in the stem. They never affect the answer log.
globalThis.QuantLabDemo=(()=>{
  const labs=new Map();
  function add(ids,goal,method,draw){
    const keys=ids.split(' ');
    keys.forEach((id,i)=>labs.set(id,{id,goal:Array.isArray(goal)?goal[i]:goal,method,draw:r=>draw(r,i)}));
  }
  const integer=(r,n)=>Math.floor(r()*n);
  const die=(r,n=6)=>1+integer(r,n);
  function perm(r,n,k=n){
    const xs=Array.from({length:n},(_,i)=>i);
    for(let i=0;i<k;i++){
      const j=i+integer(r,n-i);
      [xs[i],xs[j]]=[xs[j],xs[i]];
    }
    return xs;
  }
  function walk(r,end,start,p){
    while(start>0&&start<end)start+=r()<p?1:-1;
    return start;
  }
  function norm(r){return Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());}
  function geometric(r,p){let n=1;while(r()>=p)n++;return n;}
  function heads(r,n){let h=0;for(let i=0;i<n;i++)h+=integer(r,2);return h;}
  function pattern(r,targets,start=''){
    let s=start,n=0;
    while(!targets.includes(s)){s=(s+(r()<.5?'H':'T')).slice(-targets[0].length);n++;}
    return [s,n];
  }
  add('p001 p002',[1/2,1/3],'每次重排 100 个空座，用一个位置表追踪空座。轮到每位乘客时按题意入座，记录末位或末两位是否全都坐对。',(r,pair)=>{
    // A swap-delete list keeps uniform random seat selection O(1).
    const empty=Array.from({length:100},(_,i)=>i), at=empty.slice();
    for(let who=0;who<100;who++){
      const j=who===0||at[who]===-1?integer(r,100-who):at[who];
      const chosen=empty[j],last=empty.pop();
      if(chosen!==who && who>=99-pair)return 0;
      if(j<empty.length){empty[j]=last;at[last]=j;}
      at[chosen]=-1;
    }
    return 1;
  });
  add('p003',5.5,'从顶点 0 出发，每步在另外三个顶点里随机选一个，统计首次走遍四点的步数。',r=>{
    let p=0,seen=1,n=0;
    while(seen!==15){p=(p+die(r,3))%4;seen|=1<<p;n++;}return n;
  });
  add('p005',353/40,'独立生成两种面数的点数，按赢家点数收付。同点计入乙方。',r=>{
    const x=die(r,60),y=die(r,50);return x>y?x:-y;
  });
  add('p008',413/17,'随机选出四张不同的牌，从前三张中减去最小的那一张，再加入第四张。',r=>{
    const [a,b,c,d]=perm(r,52,4).slice(0,4).map(n=>n%13+1);return a+b+c+d-Math.min(a,b,c);
  });
  add('p009',1.91,'按最优策略先放走最轻的一条，再生成一次均匀鱼重并计入总重。',r=>.62+.79+r());
  add('p010',11/36,'把首次掷到的物理面记作 0，该面标签已知为 1。其余五面独立标号，再掷一次。',r=>{
    const face=[1,die(r),die(r),die(r),die(r),die(r)];return +(face[integer(r,6)]===1);
  });
  add('p016',5,'为三条弦各取两个均匀圆周坐标。逐对检查端点是否交错，每个交点使分区数增加一。',r=>{
    const v=Array.from({length:3},()=>[r(),r()].sort((a,b)=>a-b));let regions=4;
    for(let i=0;i<3;i++)for(let j=0;j<i;j++) {
      const [x,y]=v[i],inside=z=>x<z&&z<y;
      if(inside(v[j][0])!==inside(v[j][1]))regions++;
    }
    return regions;
  });
  add('p017',.25,'在边长为 2 的正方形里均匀取点，落在单位圆盘外则重抽。由中点坐标求弦长。',r=>{
    let d;do{d=(2*r()-1)**2+(2*r()-1)**2;}while(d>1);return +(2*Math.sqrt(1-d)<1);
  });
  add('p018',3,'模拟到第一次掷出 5 或 6，丢弃以 5 结尾的试验，只统计以 6 结尾的轮数。',r=>{
    for(;;){let d,n=0;do{d=die(r);n++;}while(d<5);if(d===6)return n;}
  });
  add('p022',(1-184756/2**20)/2,'一直抛到第十个正面。逐次记录反面是否出现了至少十一次。',r=>{
    let h=0,t=0;while(h<10)r()<.5?h++:t++;return +(t>=11);
  });
  add('p023',8,'将十五人洗牌后围成一圈，逐边计数，最后一人和第一人也相邻。',r=>{
    const xs=perm(r,15);return xs.reduce((s,x,i)=>s+Number((x<8)!==(xs[(i+1)%15]<8)),0);
  });
  add('p024',42/5,'每次只新增一个点数，保留上一次点数，首次和为六时记录总掷骰次数。',r=>{
    let a=die(r),b=die(r),n=2;while(a+b!==6){a=b;b=die(r);n++;}return n;
  });
  add('p025',3-Math.E,'逐个生成均匀随机数，到序列不再下降为止，记录下这一轮的最小值。',r=>{
    let x=r(),y=r();while(y<x){x=y;y=r();}return x;
  });
  add('p026',5/14,'从九个顶点随机抽三个。选出的三个圆周间隔必须都小于半圈，才会得到锐角三角形。',r=>{
    const [a,b,c]=perm(r,9,3).slice(0,3).sort((a,b)=>a-b);return +(Math.max(b-a,c-b,9+a-c)<4.5);
  });
  add('p027',3/16,'取六个均匀方向，排序后检查是否存在至少半圈长的空隙，别忘记跨越起点的间隙。',r=>{
    const a=Array.from({length:6},r).sort((x,y)=>x-y);
    return +a.some((x,i)=>((a[i+1]??(a[0]+1))-x)>=.5);
  });
  add('p034',1/7,'先从均匀先验抽一个正面率。仅当前五掷都是反面时才保留第六掷。',r=>{
    for(;;){const p=r();let i=0;while(i<5&&r()>p)i++;if(i===5)return +(r()<p);}
  });
  add('p035',5,'每轮随机决定赌注和硬币结果。净收益的均值为零，所以用其平方的平均值估计方差。',r=>{
    let y=0;for(;;){const a=die(r,2);if(r()>.5)return (y-a)**2;y+=a;}
  });
  add('p037',1500,'用逆分布函数法生成两只独立灯泡的寿命，保留每组中较大的寿命。',r=>-1000*Math.log(1-Math.max(r(),r())));
  add('p047',47,'在单位正方形里取点，超出对角线就翻折，按两直角边缩放。将该点到三条边的距离相加。',r=>{
    let x=r(),y=r();if(x+y>1){x=1-x;y=1-y;}return 45*x+60*y+36*(1-x-y);
  });
  add('p049',Math.E,'直接生成均匀序列，第一次小于前数时记下包含该次在内的样本数。',r=>{
    let x=r(),y=r(),n=2;while(y>=x){x=y;y=r();n++;}return n;
  });
  add('p058',72/35,'两个点数合并成 36 种编号，出现最大编号就重试。每次按两次掷骰计数。',r=>{
    let n=0;do{n+=2;}while((die(r)-1)*6+die(r)-1===35);return n;
  });
  add('p059',55/36,'按已见同面类型与分数执行解析中的停止规则，记录实际领取的分数。',r=>{
    let seen=0,w=0;
    for(;;){
      const a=die(r,2),b=die(r,2);
      if(a!==b)w++;else if(seen&&seen!==a)return 0;else seen=a;
      if(seen&&w>=2)return w;
    }
  });
  add('p062',2/5,'分别生成速率 2 与 3 的指数随机数，统计前者较小的比例。',r=>+(-Math.log(1-r())/2 < -Math.log(1-r())/3));
  add('p073',7/12,'按红、蓝、绿的剩余数量逐颗抽取。红糖取尽时检查另两种颜色是否都还有剩余。',r=>{
    let a=10,b=20,c=30;while(a>0){const x=integer(r,a+b+c);if(x<a)a--;else if(x<a+b)b--;else c--;}
    return +(b>0&&c>0);
  });
  add('p076',9/20,'甲乙交替投掷，出现正面紧接反面序列就记下胜方。',r=>{
    let prev=false;for(let n=1;;n++){const x=r()<2/3;if(prev&&!x)return n%2;prev=x;}
  });
  add('p077',1,'每轮随机打乱所有礼物，逐一检查是否回到原来的位置。',r=>perm(r,100).reduce((a,x,i)=>a+(x===i),0));
  add('p078',1/Math.sqrt(2*Math.PI),'首个正态样本非负就保留，否则放弃它并强制领取第二个样本。',r=>{const x=norm(r);return x>=0?x:norm(r);});
  add('p085',Math.E,'反复生成均匀数并累加，第一次超过 1 时记录抽取总次数。',r=>{let x=0,n=0;while(x<=1){x+=r();n++;}return n;});
  const jump=[[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];
  const moves=Array.from({length:16},(_,i)=>jump.map(([x,y])=>[i%4+x,Math.floor(i/4)+y]).filter(([x,y])=>Math.min(x,y)>=0&&Math.max(x,y)<4).map(([x,y])=>y*4+x));
  add('a004',24,'为 4×4 格逐个生成合法马步。从左上角行走到首次回到起点，累计步数。',r=>{
    let p=0,n=0;do{p=moves[p][integer(r,moves[p].length)];n++;}while(p!==0);return n;
  });
  add('a006',16/31,'从余额 1 开始，按给定概率加减 1，记录是否在破产前达到 5。',r=>+(walk(r,5,1,2/3)===5));
  add('a013',1/3,'模拟两个孩子的性别，拒绝没有女孩的家庭，再判断两个是否都是女孩。',r=>{let x;do{x=heads(r,2);}while(!x);return +(x===2);});
  add('a019 a020',[.5,1-Math.PI/4],'抽取三段随机长度并排序。按题目分别检验三角不等式或最长边的平方关系。',(r,acute)=>{
    const [a,b,c]=[r(),r(),r()].sort((x,y)=>x-y);return +(acute?a*a+b*b>c*c:a+b>c);
  });
  add('a054',21/4,'前 17 个编号记为白球，逐次无放回地抽取，直到见到红球。',r=>perm(r,20).findIndex(x=>x>=17)+1);
  add('a062 a107 g119',[10,14,8],'逐枚抛掷公平硬币，只跟踪最近三枚。若题目给定初始正面，就从那个状态出发。',(r,i)=>pattern(r,[i===0?'HTH':'HHH'],i===2?'HH':'')[1]);
  add('a066',2/27,'把三个到达时刻缩放到 [0,1]。最早与最晚到达相差不到 1/6 时存在共同时间。',r=>{
    const a=r(),b=r(),c=r();return +(Math.max(a,b,c)-Math.min(a,b,c)<1/6);
  });
  add('a084',2/7,'将八颗球随机抽出三颗，检查编号属于蓝色的球是否至少两颗。',r=>+(perm(r,8,3).slice(0,3).filter(x=>x<3).length>=2));
  add('a113',1.019,'三轮抽样时一直保留所有红球，仅在抽中黄球时减少黄球数。',r=>{let y=2;for(let i=0;i<3;i++)if(integer(r,3+y)<y)y--;return 2-y;});
  add('a114',1/16,'从角上出发随机取两个马步，任一步越出 3×3 棋盘都算失败。',r=>{
    let x=0,y=0;for(let i=0;i<2;i++){const [dx,dy]=jump[integer(r,8)];x+=dx;y+=dy;if(Math.min(x,y)<0||Math.max(x,y)>2)return 0;}return 1;
  });
  add('a119',5000,'固定最初所选为第一只红包，随机放置大奖，比较始终换和始终不换两种收益。',r=>integer(r,3)===0?-15000:15000);
  add('a124',2/5,'无放回抽红绿两色的豆子，每次减少对应颜色的存量，直到一种颜色耗尽。',r=>{let x=3,y=2;while(x&&y)integer(r,x+y)<x?x--:y--;return +(x===0);});
  add('a132',1/8,'从空串开始投掷，跟踪最末三位，直到 HHH 与 THH 中的一个先出现。',r=>+(pattern(r,['HHH','THH'])[0]==='HHH'));
  add('b033',343/375,'每组三个独立均匀数，直接检验其和是否低于 2.2。',r=>+(r()+r()+r()<2.2));
  add('b047',8/27,'将三个到达时刻按先后排序，检查相邻时间差是否都大于一个小时。',r=>{
    const [x,y,z]=[r()*6,r()*6,r()*6].sort((a,b)=>a-b);return +(y-x>1&&z-y>1);
  });
  add('b052',.5+Math.asin(1/3)/Math.PI,'用独立标准正态样本构造相关系数为 1/3 的二元正态。令 Y 为负半正态，再生成 X 并检查符号。',r=>+(-Math.abs(norm(r))/3+Math.sqrt(8)/3*norm(r)<0));
  add('b065',5/9,'每次模拟第一次成功的轮号，奇数轮作废，再统计偶数轮样本中第 2 轮的比例。',r=>{let n;do{n=geometric(r,1/3);}while(n%2);return +(n===2);});
  add('b067 b069',[3.597739657143682,.5],'对 20 人随机生成抽签排列，沿指向逐圈遍历，统计环数或前两人同环的频率。',(r,pair)=>{
    const v=perm(r,20),seen=new Array(20);let n=0;
    for(let i=0;i<20;i++)if(!seen[i]){n++;for(let j=i;!seen[j];j=v[j])seen[j]=n;}
    return pair?+(seen[0]===seen[1]):n;
  });
  add('b130',5,'不断掷骰累加，每次检查总和，达到正的 5 的倍数时停止。',r=>{let s=0,n=0;do{s+=die(r);n++;}while(s%5);return n;});
  add('b135',.5,'以 n=10 为例，独立模拟两组硬币，统计第一组正面严格更多的比例。',r=>+(heads(r,11)>heads(r,10)));
  add('b151',-Math.sqrt((1-1/Math.sqrt(3))/Math.PI),'把独立正态数线性组合成给定相关系数的两个正态数，再取较小者。',r=>{
    const x=norm(r),y=x/Math.sqrt(3)+Math.sqrt(2/3)*norm(r);return Math.min(x,y);
  });
  add('g001',1/14,'打乱九个数字，检查所有三行与三列是否都具有奇数和。',r=>{
    const a=perm(r,9);for(let i=0;i<3;i++)if((a[i]+a[i+3]+a[i+6])%2||(a[3*i]+a[3*i+1]+a[3*i+2])%2)return 0;return 1;
  });
  add('g002',2.5,'从落后一枚开始，以给定概率增加正面或反面个数，直至两者追平。',r=>{let d=-1,n=0;while(d){d+=r()<.7?1:-1;n++;}return n;});
  add('g004',13/20,'两颗骰子分别独立取点，统计较大面数的骰子是否严格胜出。',r=>+(die(r,30)>die(r,20)));
  add('g005',5+10*(1+.5+1/3+.25+.2),'把已经收集的五种券固定为前五种，每次等概率抽取任一种券，计入先前五次。',r=>{
    let seen=31,n=5;while(seen<1023){seen|=1<<integer(r,10);n++;}return n;
  });
  add('g035',48/51*44/50/3,'不放回抽三张，取各自点数，检查第三张是否严格在另外两张之间。',r=>{
    const [a,b,c]=perm(r,52,3).slice(0,3).map(x=>x%13);return +((a-c)*(b-c)<0);
  });
  add('g039',6,'模拟投骰直到第一次出现 6，包含成功那次在内。',r=>{let n=1;while(die(r)!==6)n++;return n;});
  add('g049',2*90*(900-54.5)/810000,'每次独立取两个三位整数，检查它们相差是否落在 10 至 99。',r=>{const d=Math.abs(integer(r,900)-integer(r,900));return +(d>=10&&d<=99);});
  add('g052',47/64,'每组完整生成八次投掷序列，检查是否含 HHH 或 TTT。',r=>{
    const s=Array.from({length:8},()=>r()<.5?'H':'T').join('');return +(/HHH|TTT/.test(s));
  });
  add('g056',7/432,'生成四枚骰子，扣去最大值后检查和是否为 3。',r=>{
    const a=[die(r),die(r),die(r),die(r)];return +(a.reduce((s,n)=>s+n,0)-Math.max(...a)===3);
  });
  add('g058',6,'从顶点 0 沿六边形随机游走，至少走一步，回到 0 才结束。',r=>{
    let x=0,n=0;do{x=(x+(r()<.5?1:5))%6;n++;}while(x);return n;
  });
  add('g060',11/32,'统计六枚硬币正面至少四枚的样本占比。',r=>+(heads(r,6)>3));
  add('g064',310/77,'三色各十球，按剩余数量随机抽取直到首个颜色耗尽，记录剩余球数。',r=>{
    const c=[10,10,10];let n=30;while(c[0]*c[1]*c[2]){const x=integer(r,n--);c[x<c[0]?0:x<c[0]+c[1]?1:2]--;}return n;
  });
  add('g093 g094',[8/63,8/693],'根据十个均匀数构建五个区间，用最右的左端点与最左的右端点求出交集。',(r,len)=>{
    let a=0,b=1;for(let i=0;i<5;i++){const x=r(),y=r();a=Math.max(a,Math.min(x,y));b=Math.min(b,Math.max(x,y));}
    return len?Math.max(0,b-a):+(b>=a);
  });
  add('g107',5/16,'先打六场。双方各赢三场时，才会用到第七场。',r=>+(heads(r,6)===3));
  add('g115',3/7,'模拟三枚硬币，全正面则作废。对其他情况统计正面恰好两枚的比例。',r=>{let n;do{n=heads(r,3);}while(n===3);return +(n===2);});
  add('g134',1-Math.PI/6,'由两个随机端点构造圆心和半径，再比较半径与圆心到四条边的最短距离。',r=>{
    const x=r(),y=r(),a=r(),b=r(),u=(a+x)/2,v=(b+y)/2;return +(Math.hypot(a-x,b-y)/2>Math.min(u,1-u,v,1-v));
  });
  add('p089',37/6,'从三个颜色各零枚开始。每次抽后只在仍能拼出 3+1 时收下，记录达到目标的抽取次数。',r=>{
    const piles=[0,0,0];let n=0,kept=0;
    while(kept<4){
      const i=integer(r,3);n++;piles[i]++;
      const full=piles.filter(x=>x>1).length>1||piles.every(Boolean)||piles[i]>3;
      if(full)piles[i]--;else kept++;
    }return n;
  });
  add('p094',2/5,'每轮重掷两颗骰子，首次出现目标和时记录是不是 5。',r=>{let x;do{x=die(r)+die(r);}while(x!==5&&x!==7);return +(x===5);});
  add('p099',(1+6**-9)/7,'十颗骰子求和再取余。此样本量只用来核对数量级，无法辨别与 1/7 的微小偏差。',r=>{
    let s=0;for(let i=0;i<10;i++)s+=die(r);return +(s%7===0);
  });
  add('p101',1/5,'从零分差开始，每分独立，弱方以 1/3 的概率加一分，直到分差绝对值达到 2。',r=>+(walk(r,4,2,1/3)===4));
  add('p113',1/8,'投三枚公平骰子，统计和恰为 10 的比例。和为 11 有相同的理论概率。',r=>+(die(r)+die(r)+die(r)===10));
  add('p119',21,'逐趟计时，模拟两个员工各自决定是否上车。两人共乘时在一楼只停一次。',r=>{
    let t=0,up=true;
    while(true){const a=up&&r()<.5,b=r()<.5; t+=4+3*(+a + +b + +(a||b));if(b)return t;t+=4;if(a)up=false;}
  });
  add('p127 p145 p174',[2/3,2/5,2/3],'连续抛硬币，只保留最近三次。统计题目所问模式抢先出现的比例。',(r,i)=>{
    const pair=[['HHT','HTH'],['HHH','HTH'],['HHT','HTT']][i];
    return +(pattern(r,pair)[0]===pair[0]);
  });
  add('p138',.75,'随机分配帽色，看到同色就猜反色，否则弃权。统计有人猜对且无人猜错的场次比例。',r=>{
    const hats=[integer(r,2),integer(r,2),integer(r,2)];let won=0;
    for(let i=0;i<3;i++)if(hats[(i+1)%3]===hats[(i+2)%3]){
      if(hats[i]===hats[(i+1)%3])return 0;won=1;
    }return won;
  });
  add('p144',4,'逐枚抛掷，累计两个正面时才停止。',r=>geometric(r,.5)+geometric(r,.5));
  add('p146',.18410080866334813,'每组抛 100 枚公平硬币，判断正面是否比反面至少多 10 枚。',r=>+(heads(r,100)>=55));
  add('p148',1/3,'两个支点固定在 0° 与 120°，随机生成第三个支点，检查三个相邻圆弧的最大角度。',r=>{
    const [a,b]=[120,360*r()].sort((x,y)=>x-y);return +(Math.max(a,b-a,360-b)<180);
  });
  add('p149',36/7,'随机洗牌，只保留前三张最小值为 4 的牌局，记录第四张点数。',r=>{
    let a;do{a=perm(r,10,4);}while(Math.min(a[0],a[1],a[2])!==3);return a[3]+1;
  });
  add('p151',1/5,'从两红三绿开始，红牌加一、绿牌减一。只剩绿牌或仅余一红且至少两绿时停下，记录额外得分。',r=>{
    let a=2,b=3,s=0;while(a>0&&!(a===1&&b>=2)){if(integer(r,a+b)<a){a--;s++;}else{b--;s--;}}return s;
  });
  add('p152',5/54,'按掷出的先后顺序直接比较三颗骰子，不对结果排序。',r=>{const a=die(r),b=die(r),c=die(r);return +(a<b&&b<c);});
  add('p154',5578/6075,'独立生成三个均匀的两位数，检查它们的和是否至少为 100。',r=>+(30+integer(r,90)+integer(r,90)+integer(r,90)>=100));
  add('p157',7111/972,'掷八颗骰子，点数全部出现时移去一套，否则原样保留。',r=>{
    let mask=0;for(let i=0;i<8;i++)mask|=1<<integer(r,6);return mask===63?2:8;
  });
  add('p158',1/60,'固定最年轻者，随机打乱另外五人，检查顺时针与逆时针两种递增可能。',r=>{
    const a=perm(r,5);return +(a.every((v,i)=>v===i)||a.every((v,i)=>v===4-i));
  });
  add('p160',25/51,'用最优策略等到只剩两张。均匀抽取末两张，检查它们是否同色。',r=>{const [a,b]=perm(r,52,2);return +((a<26)===(b<26));});
  add('p161',1/221,'把前四个编号视为 Q，均匀无放回抽两张，检查是否都是 Q。',r=>{const [a,b]=perm(r,52,2);return +(a<4&&b<4);});
  add('p162',19/8,'第一轮抛四枚硬币，低于两个正面就整组重抛，否则直接保留。',r=>{const n=heads(r,4);return n<2?heads(r,4):n;});
  add('p163',4829/630,'每组按四种花色的剩余张数抽牌，抽到四色集齐为止，记录所需张数。',r=>{
    const c=[13,13,13,13];let n=0,flags=0;
    while(flags!==15){let x=integer(r,52-n),i=0;while(x>=c[i]){x-=c[i];i++;}flags|=1<<i;c[i]--;n++;}return n;
  });
  add('p165',1223/14,'按 87 分门槛重掷，统计最终点数扣除所有费用后的均值。它检验该策略的价值，不能单独证明最优。',r=>{
    let fee=0,x=die(r,100);while(x<87){fee++;x=die(r,100);}return x-fee;
  });
  add('p167',137/60,'记录每次见到的最小点数，等到首次掷出 5 后结束。',r=>{let m=6,x;do{x=die(r);m=Math.min(x,m);}while(x!==5);return m;});
  add('p168',7/2,'每组三个点数排序，记录排在中间的点数。',r=>[die(r),die(r),die(r)].sort((a,b)=>a-b)[1]);
  add('p169',73/18,'首掷不超过 2 时再掷一次，超过 6 就清零，记录最终得分。',r=>{let x=die(r);if(x<=2)x+=die(r);return x>6?0:x;});
  add('p175',13/2,'不放回抽取蓝、红、黄球，先见黄即清零，累积 13 红时停止。',r=>{
    let blue=75,red=25;while(red>12){const x=integer(r,1+blue+red);if(!x)return 0;if(x<=blue)blue--;else red--;}return 13;
  });
  add('p178',2/27,'三个坐标独立抽取 0、1、2，计算处在边界的坐标个数，再随机选择底面。',r=>{
    const colored=+(integer(r,3)!==1)+ +(integer(r,3)!==1)+ +(integer(r,3)!==1);
    return +(colored===0||(colored===1&&integer(r,6)===0));
  });
  add('p189',3/8,'打乱五人对应的座位编号，检查是否恰有一个编号与原来相同。',r=>+(perm(r,5).filter((v,i)=>i===v).length===1));
  add('r014',45,'从 0 出发在十个点间左右行走，直到十个位置都已标记为访问过。',r=>{
    let flags=1,x=0,n=0;while(flags!==1023){x=(x+(r()<.5?1:9))%10;flags|=1<<x;n++;}return n;
  });
  add('t003',2-Math.sqrt(3),'同时检查两侧的镜像位置。一空一有就失败，都为空则这一对通过，若都有节点就再加入两对子位置。',r=>{
    let waiting=1;
    while(waiting){
      const a=r()<.5,b=r()<.5;
      if(a!==b)return 0;
      waiting+=a?1:-1;
    }
    return 1;
  });
  add('t006',1/4,'在完整棒上独立取两个断点。将三段长度中的最大值与半根棒比较。',r=>{
    const a=r(),b=r();
    return +(Math.max(Math.min(a,b),Math.abs(a-b),1-Math.max(a,b))<.5);
  });
  add('t007',2*Math.log(2)-1,'先均匀折一次，再在较长段内重新取均匀断点。检查最长一段是否短于半根棒。',r=>{
    const a=r(),length=Math.max(a,1-a),b=length*r();
    return +(Math.max(1-length,b,length-b)<.5);
  });
  add('r009',13/40,'先抽甲、乙、丙的到达时间，保留三人确有重叠的样本。再独立加入丁，检查四人的到达时间跨度。',r=>{
    let a,b,c;
    do{a=r();b=r();c=r();}while(Math.max(a,b,c)-Math.min(a,b,c)>.25);
    const d=r();
    return +(Math.max(a,b,c,d)-Math.min(a,b,c,d)<.25);
  });
  add('t010',1,'首抽蓝后再抽一次。若又是蓝就停，否则在一红一蓝中再抽一颗，蓝则停、红则把最后一颗取完。',r=>r()<1/3?2:+(r()<.5));
  add('t013',32/11,'每轮各投五枚两种颜色的硬币。只保留合计 11 元的结果，记录其中金色正面的枚数。',r=>{
    let g;do{g=heads(r,5);}while(3*g+heads(r,5)!==11);return g;
  });
  add('t015',21/32,'熊每次随机捕捉，吃饱就停。记录第五条鱼是否逃过捕捉，包括没有被尝试的情形。',r=>{
    let caught=0;
    for(let k=1;k<=5;k++){
      if(caught>=3)return 1;
      if(r()<.5){if(k===5)return 0;caught++;}
    }
    return 1;
  });
  add('t018',13/27,'每个孩子随机编码成 0 至 13，0 到 6 为男孩，0 表示周二出生的男孩。保留任一编码为 0 的家庭。',r=>{
    let a,b;do{a=integer(r,14);b=integer(r,14);}while(a&&b);
    return +(a<7&&b<7);
  });
  add('t019',.15865525393145707,'指数收益固定为 2%。每轮用标准正态样本构造特质收益，再计算以 80 为昨收的价格是否达到 84。',r=>+(80*(1+1.5*.02+.02*norm(r))>=84));
  add('t021',11/18,'在单位线段上独立抽两个切点，从三段中找出最长一段，累计其长度。',r=>{
    const a=r(),b=r();return Math.max(Math.min(a,b),Math.abs(a-b),1-Math.max(a,b));
  });
  add('t032',36/47,'抽取真实类别，按类别独立生成两个检查结果。只在两次报警时记录是否真的异常，直至保留足够多的订单。',r=>{
    for(;;){
      const bad=r()<.01,p=bad ? .9 : .05;
      if(r()<p&&r()<p)return +bad;
    }
  });
  add('t037',1/10,'从三枚硬币里随机取一枚。前三次全为正面才保留，然后再投同一枚，记录是否为反面。',r=>{
    for(;;){
      if(integer(r,3)===0)return 0;
      if(heads(r,3)===3)return +(r()<.5);
    }
  });
  add('t038',60/7,'两个独立到达流分别产生指数间隔，并按给定概率向主管转交。记录两路中首次转交较早的时间，单位为分钟。',r=>{
    function wait(rate,p){
      let t=0;do{t-=60*Math.log(1-r())/rate;}while(r()>=p);
      return t;
    }
    return Math.min(wait(12,.25),wait(20,.2));
  });
  add('t042',3/5,'先投公平硬币，再从全部六枚中等概率揭开一枚。仅保留揭开为正的轮次，检查公平硬币是否朝上。',r=>{
    for(;;){
      const fair=integer(r,2),shown=integer(r,6);
      if(shown===0?fair:shown<=2)return fair;
    }
  });
  add('t044',5/7,'连续抛公平硬币，始终保留最近四次，直到出现 HTHT 或 HHTH，记录后一模式是否先到。',r=>+(pattern(r,['HTHT','HHTH'])[0]==='HHTH'));
  add('t048',2/5,'第一袋抽出一球。在后面各袋中，等概率挑选原有五球或传来的那一球。记录最后传出的颜色。',r=>{
    let white=integer(r,5)<2;
    for(let n=2;n<=100;n++){const x=integer(r,6);white=x===5?white:x<2;}
    return +white;
  });
  add('t049',1/5,'每轮从五个均匀样本取极小与极大值。分别减去理论均值 1/6、5/6，将乘积除以共同方差 5/252 后取平均。',r=>{
    const xs=[r(),r(),r(),r(),r()];
    return (Math.min(...xs)-1/6)*(Math.max(...xs)-5/6)*252/5;
  });
  add('t050',.7-.2*Math.log(4.5),'从整根上随机切下第一段，在余下长度里再均匀切一刀。统计三段中最短的是否长于 1 米。',r=>{
    const a=r()*10,b=(10-a)*r();
    return +(Math.min(a,b,10-a-b)>1);
  });
  function run(id,r=Math.random,n=20000){
    const experiment=labs.get(id), trace=[];
    let avg=0,sq=0;
    for(let k=1;k<=n;k++){
      const x=experiment.draw(r), d=x-avg; avg+=d/k;sq+=d*(x-avg);
      if(k%Math.max(1,Math.floor(n/40))===0)trace.push(avg);
    }
    return {avg,n,se:Math.sqrt(sq/(n-1)/n),trace,goal:experiment.goal};
  }
  return {labs,run};
})();
