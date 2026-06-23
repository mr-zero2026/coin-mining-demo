/* ============================================================
   HASHGUARD DEMO — 목업 데이터 레이어
   실제 채굴 장비/지갑/원격제어 없이 현실적인 시뮬레이션 데이터를 생성합니다.
   ============================================================ */

const COINS = {
  XMR:  { name:'Monero',          algo:'RandomX',  unit:'kH/s', price:165,   icon:'🔒' },
  ETC:  { name:'Ethereum Classic',algo:'Etchash',  unit:'MH/s', price:28,    icon:'💠' },
  RVN:  { name:'Ravencoin',       algo:'KawPow',   unit:'MH/s', price:0.022, icon:'🐦' },
  KAS:  { name:'Kaspa',           algo:'kHeavyHash',unit:'GH/s',price:0.13,  icon:'⚡' },
  VRSC: { name:'Verus',           algo:'VerusHash',unit:'MH/s', price:0.35,  icon:'📱' },
  ERG:  { name:'Ergo',            algo:'Autolykos',unit:'MH/s', price:1.1,   icon:'🌿' },
};

// 지역별 전기요금(원/kWh) + 시간대별 누진/계시별 배율
const REGIONS = {
  '서울':       { base:120, type:'주택용(누진)' },
  '경기 안산':  { base:95,  type:'산업용(을)' },
  '강원 춘천':  { base:88,  type:'산업용(갑)' },
  '부산':       { base:110, type:'일반용' },
  '제주':       { base:78,  type:'심야전력' },
  '충북 청주':  { base:92,  type:'산업용(을)' },
};

// 계시별 요금 배율 (0~23시) — 경부하/중간/최대부하
const TOU = [0.6,0.6,0.6,0.6,0.6,0.6,0.6,0.9,1.0,1.3,1.5,1.5,1.3,1.4,1.5,1.5,1.4,1.2,1.0,1.0,0.9,0.8,0.7,0.6];

const TYPE_DEFAULTS = {
  CPU:    { coins:['XMR'],            power:0.16, hashBase:[8,18],   unit:'kH/s' },
  GPU:    { coins:['ETC','RVN','KAS','ERG'], power:0.65, hashBase:[55,240], unit:'MH/s' },
  Mobile: { coins:['VRSC'],           power:0.012,hashBase:[1.2,4.5], unit:'MH/s' },
};

const SPEC_POOL = {
  CPU: [
    { cpu:'AMD Ryzen 9 7950X (16c/32t)', gpu:'내장그래픽', ram:'64GB DDR5', os:'Win11 Pro' },
    { cpu:'Intel i9-13900K (24c)',       gpu:'-',          ram:'32GB DDR5', os:'Ubuntu 22.04' },
    { cpu:'AMD EPYC 7402 (24c/48t)',     gpu:'-',          ram:'128GB ECC', os:'HiveOS' },
    { cpu:'AMD Ryzen 7 5800X (8c)',      gpu:'-',          ram:'32GB DDR4', os:'Win10 Pro' },
  ],
  GPU: [
    { cpu:'i5-12400', gpu:'RTX 4090 ×2', ram:'32GB', os:'HiveOS' },
    { cpu:'i5-10400', gpu:'RTX 3080 ×6', ram:'16GB', os:'HiveOS' },
    { cpu:'Ryzen 5 5600', gpu:'RX 6800 ×4', ram:'16GB', os:'Win11 Pro' },
    { cpu:'i7-11700', gpu:'RTX 3070 ×8', ram:'32GB', os:'HiveOS' },
  ],
  Mobile: [
    { cpu:'Snapdragon 8 Gen 3', gpu:'Adreno 750', ram:'12GB', os:'Android 14' },
    { cpu:'Apple A17 Pro',      gpu:'6-core GPU',  ram:'8GB',  os:'iOS 18' },
    { cpu:'Dimensity 9300',     gpu:'Immortalis',  ram:'16GB', os:'Android 14' },
    { cpu:'Tensor G3',          gpu:'Mali-G715',   ram:'12GB', os:'Android 14' },
  ],
};

function rand(min,max){ return Math.random()*(max-min)+min; }
function ri(min,max){ return Math.floor(rand(min,max+1)); }
function pick(a){ return a[ri(0,a.length-1)]; }
function fmt(n,d=2){ return Number(n).toLocaleString('ko-KR',{maximumFractionDigits:d,minimumFractionDigits:d}); }
function fmtInt(n){ return Math.round(n).toLocaleString('ko-KR'); }

let PC_SEQ = 0;
function makePC(type, ownerId){
  const t = TYPE_DEFAULTS[type];
  const coin = pick(t.coins);
  const hash = rand(t.hashBase[0], t.hashBase[1]);
  const region = pick(Object.keys(REGIONS));
  const status = Math.random() < 0.82 ? 'mining' : (Math.random()<0.5?'idle':'offline');
  PC_SEQ++;
  const dailyCoin = hash * rand(0.0006, 0.0014) * (type==='Mobile'?0.4:1);
  return {
    id:'PC-'+String(PC_SEQ).padStart(3,'0'),
    name:`${type}-RIG ${String(PC_SEQ).padStart(2,'0')}`,
    type, owner: ownerId || null,
    specs: pick(SPEC_POOL[type]),
    coin, algo: COINS[coin].algo, unit: COINS[coin].unit,
    hashrate: hash,
    status,
    cpuUsage: status==='mining'? rand(55,96): rand(2,15),
    temp: status==='mining'? rand(58,82): rand(30,42),
    netUp: rand(0.5,8), netDown: rand(1,12), ping: ri(8,60),
    powerKW: t.power * rand(0.9,1.15),
    region, elecType: REGIONS[region].type,
    earnDaily: dailyCoin,
    earnWeek: dailyCoin*7*rand(0.92,1.04),
    earnMonth: dailyCoin*30*rand(0.9,1.05),
    balance: dailyCoin*rand(8,40), // 미출금 잔액
    wallet: type==='CPU'?'4xj9...K2mQ':'0x7a3...9eF1',
    history: Array.from({length:24},()=>rand(0.6,1).toFixed(2)),
  };
}

// 유저 정의
const USERS = [
  { id:'user1', pw:'demo', name:'김민수', phone:'010-1234-5678', email:'minsu@mail.com',
    wallet:'0x7a3f...9eF1', verified:true, joinedDays:128,
    feePerMonth: 180000, pendingChange:null },
  { id:'user2', pw:'demo', name:'이서연', phone:'010-9876-5432', email:'seoyeon@mail.com',
    wallet:'4xj9aK...K2mQ', verified:true, joinedDays:54,
    feePerMonth: 95000, pendingChange:{ field:'지갑주소', value:'0xNEW...8821', at:'2026-06-21' } },
];

// 전역 상태
const DB = {
  admin:{ id:'admin', pw:'demo', name:'시스템 관리자' },
  users: USERS,
  pcs: [],
  payoutWallet: '0xMASTER...VAULT01',  // 관리자 지정 마스터 지갑
  signupRequests: [],
  loggedAdmin:false, // 동시접속 1명 제한 플래그
};

// PC 풀 생성: 50대 (CPU 16 / GPU 22 / Mobile 12), 일부 user1·user2 할당, 나머지 미할당
function seedPCs(){
  DB.pcs = [];
  PC_SEQ = 0;
  const plan = [
    ...Array(16).fill('CPU'),
    ...Array(22).fill('GPU'),
    ...Array(12).fill('Mobile'),
  ];
  // 유형 셔플(시각적 다양성)
  for(let i=plan.length-1;i>0;i--){ const j=ri(0,i); [plan[i],plan[j]]=[plan[j],plan[i]]; }
  plan.forEach((type)=>{
    const r=Math.random();
    const owner = r<0.35 ? 'user1' : (r<0.62 ? 'user2' : null);
    DB.pcs.push(makePC(type, owner));
  });
}
seedPCs();

// 지역+시간대별 전기세 계산
function elecCost(pc, hour){
  const base = REGIONS[pc.region].base;
  const mult = TOU[hour];
  const kwh = pc.powerKW; // 시간당 kWh
  return kwh * base * mult; // 원/시간
}
function elecDaily(pc){
  let sum=0; for(let h=0;h<24;h++) sum += elecCost(pc,h);
  return sum;
}
function coinRevenueDaily(pc){
  return pc.earnDaily * COINS[pc.coin].price * 1380; // USD→KRW 가정 1380
}

// 실시간 틱: 채굴/온도/점유율/네트워크 흔들기
function tickPC(pc){
  if(pc.status!=='mining'){
    pc.cpuUsage = Math.max(1, pc.cpuUsage + rand(-2,2));
    pc.temp = Math.max(28, pc.temp + rand(-1,1));
    return;
  }
  pc.hashrate = Math.max(0.1, pc.hashrate + rand(-pc.hashrate*0.02, pc.hashrate*0.02));
  pc.cpuUsage = Math.min(99, Math.max(40, pc.cpuUsage + rand(-4,4)));
  pc.temp = Math.min(89, Math.max(50, pc.temp + rand(-1.5,1.5)));
  pc.netUp = Math.max(0.1, pc.netUp + rand(-0.6,0.6));
  pc.netDown = Math.max(0.2, pc.netDown + rand(-0.8,0.8));
  pc.ping = Math.max(5, pc.ping + ri(-4,4));
  pc.earnDaily += pc.earnDaily/86400 * 2; // 누적
  pc.balance += pc.earnDaily/86400 * 2;
  pc.history.push((rand(0.6,1)).toFixed(2));
  if(pc.history.length>24) pc.history.shift();
}

/* ============================================================
   코인 채산성 분석 엔진 — AI 어시스턴트가 사용
   장비별로 채굴 가능한 코인들의 예상수익/전기료/순수익을 산출·랭킹
   ============================================================ */
// kW당 일 매출(원) 기준값
const REV_PER_KW = { XMR:11000, ETC:2600, RVN:3100, KAS:3650, ERG:2350, VRSC:95 };

// 장비-코인 조합별 안정적(결정적) 편차 0.85~1.15
function stableVar(seed, coin){
  let h = seed*131 + coin.charCodeAt(0)*17 + (coin.charCodeAt(1)||0)*7;
  const r = (Math.sin(h) * 10000) % 1;
  return 0.85 + Math.abs(r) * 0.3;
}
function pcSeed(pc){ return parseInt(pc.id.replace('PC-',''),10) || 1; }

// 해당 유형에서 채굴 가능한 후보 코인
function candidateCoins(type){
  if(type==='GPU')    return ['KAS','RVN','ETC','ERG'];
  if(type==='CPU')    return ['XMR'];
  return ['VRSC']; // Mobile
}

// 장비 1대의 코인별 채산성 분석 (순수익 내림차순)
function analyzeCoins(pc){
  const elec = elecDaily(pc);
  const seed = pcSeed(pc);
  const list = candidateCoins(pc.type).map(c=>{
    const rev = pc.powerKW * REV_PER_KW[c] * stableVar(seed, c);
    return { coin:c, name:COINS[c].name, algo:COINS[c].algo, icon:COINS[c].icon,
             rev, elec, profit: rev - elec, current: c===pc.coin };
  });
  list.sort((a,b)=> b.profit - a.profit);
  return list;
}

/* 코인별 최근 30일 가격 시계열 (마지막 값 = 현재가). 보고서 가격변동 차트용 */
const PRICE_HISTORY = {};
Object.keys(COINS).forEach(c=>{
  const cur = COINS[c].price;
  let v = cur * rand(0.72, 1.12);
  const arr = [];
  for(let i=0;i<30;i++){ v = v * (1 + rand(-0.06, 0.06)); arr.push(v); }
  const adj = cur / arr[arr.length-1];          // 마지막을 현재가에 정렬
  PRICE_HISTORY[c] = arr.map(x=> x*adj);
});
function priceChangePct(coin){
  const h = PRICE_HISTORY[coin]; return (h[h.length-1]-h[0])/h[0]*100;
}

// 코인 적용(변경) — 모달/어시스턴트 공통. earn 수치도 새 코인 기준으로 재계산
function applyCoinTo(pc, nc){
  const seed = pcSeed(pc);
  const estRevKRW = pc.powerKW * REV_PER_KW[nc] * stableVar(seed, nc);
  pc.coin = nc; pc.algo = COINS[nc].algo; pc.unit = COINS[nc].unit;
  pc.earnDaily = estRevKRW / (COINS[nc].price * 1380);
  pc.earnWeek  = pc.earnDaily * 7 * 0.98;
  pc.earnMonth = pc.earnDaily * 30 * 0.97;
}
