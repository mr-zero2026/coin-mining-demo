/* ============================================================
   HASHGUARD DEMO — 앱 로직 (라우팅 / 렌더링 / 실시간 / 액션)
   ============================================================ */
const $ = (s,el=document)=>el.querySelector(s);
const $$ = (s,el=document)=>[...el.querySelectorAll(s)];
let SESSION = null;        // { role:'admin'|'user', id, name }
let CURRENT_VIEW = 'dashboard';
let selectedRole = 'admin';
let liveTimer = null;

/* ---------- 로그인 화면 ---------- */
$$('.role-tab').forEach(t=>t.onclick=()=>{
  $$('.role-tab').forEach(x=>x.classList.remove('active'));
  t.classList.add('active');
  selectedRole = t.dataset.role;
  $('#login-id').value = selectedRole==='admin'?'admin':'user1';
});

$('#login-form').onsubmit = (e)=>{
  e.preventDefault();
  const id = $('#login-id').value.trim();
  const pw = $('#login-pw').value.trim() || 'demo';
  if(selectedRole==='admin'){
    if(id!==DB.admin.id || pw!==DB.admin.pw) return toast('관리자 계정이 올바르지 않습니다. (admin / demo)','bad');
    if(DB.loggedAdmin) return toast('이미 관리자가 접속 중입니다. 관리자는 동시 1명만 가능합니다.','bad');
    DB.loggedAdmin = true;
    SESSION = { role:'admin', id:'admin', name:DB.admin.name };
  } else {
    const u = DB.users.find(u=>u.id===id);
    if(!u || pw!==u.pw) return toast('유저 계정이 올바르지 않습니다. (user1 / demo)','bad');
    SESSION = { role:'user', id:u.id, name:u.name };
  }
  enterApp();
};

$('#goto-signup').onclick = ()=>{ $('#login-screen').classList.add('hidden'); $('#signup-screen').classList.remove('hidden'); };
$('#back-login').onclick = ()=>{ $('#signup-screen').classList.add('hidden'); $('#login-screen').classList.remove('hidden'); };
$('#su-verify').onclick = ()=>{ $('#su-verify-status').textContent='✅ 본인인증 완료(데모)'; $('#su-verify-status').style.color='var(--green)'; };
$('#signup-form').onsubmit=(e)=>{
  e.preventDefault();
  const name=$('#su-name').value.trim();
  if(!name) return toast('이름을 입력하세요','bad');
  DB.signupRequests.push({ name, phone:$('#su-phone').value, email:$('#su-email').value, wallet:$('#su-wallet').value, at:'2026-06-23' });
  toast('가입 신청이 접수되었습니다. 관리자 승인 후 이용 가능합니다.','ok');
  $('#back-login').click();
  $('#signup-form').reset();
  $('#su-verify-status').textContent='미인증'; $('#su-verify-status').style.color='';
};

$('#logout').onclick = ()=>{
  if(SESSION?.role==='admin') DB.loggedAdmin=false;
  SESSION=null; clearInterval(liveTimer);
  $('#app').classList.add('hidden');
  $('#login-screen').classList.remove('hidden');
};

/* ---------- 앱 진입 ---------- */
function enterApp(){
  $('#login-screen').classList.add('hidden');
  $('#signup-screen').classList.add('hidden');
  $('#app').classList.remove('hidden');
  buildNav();
  $('#side-user').innerHTML = `<b>${SESSION.name}</b><br><span class="muted">${SESSION.role==='admin'?'🛡️ 관리자':'👤 유저 · '+SESSION.id}</span>`;
  CURRENT_VIEW = 'dashboard';
  go('dashboard');
  startLive();
  startClock();
}

const NAV = {
  admin:[
    ['dashboard','📊','대시보드'],
    ['rigs','🖥️','채굴기 관리'],
    ['assistant','🤖','AI 채굴 어시스턴트'],
    ['electricity','⚡','전기요금 분석'],
    ['reports','📑','리포트 / PDF'],
    ['wallet','💰','지갑 / 이체'],
    ['users','👥','유저 / 승인'],
  ],
  user:[
    ['dashboard','📊','내 대시보드'],
    ['myrigs','🖥️','내 채굴기'],
    ['report','📑','채굴 리포트'],
    ['billing','🧾','관리비 / 출금'],
    ['account','⚙️','내 정보'],
  ],
};
function buildNav(){
  const nav=$('#nav'); nav.innerHTML='';
  NAV[SESSION.role].forEach(([k,ico,label])=>{
    const d=document.createElement('div');
    d.className='nav-item'+(k===CURRENT_VIEW?' active':'');
    d.innerHTML=`<span class="ico">${ico}</span>${label}`;
    d.onclick=()=>go(k);
    nav.appendChild(d);
  });
}
function go(view){
  CURRENT_VIEW=view;
  $$('.nav-item').forEach((n,i)=>n.classList.toggle('active', NAV[SESSION.role][i][0]===view));
  render();
}

/* ---------- 실시간 / 시계 ---------- */
function startLive(){
  clearInterval(liveTimer);
  liveTimer=setInterval(()=>{
    DB.pcs.forEach(tickPC);
    const pill=$('#net-pill');
    const online=DB.pcs.filter(p=>p.status!=='offline').length;
    pill.textContent=`● 온라인 ${online}/${DB.pcs.length}`;
    if(['dashboard','rigs','myrigs','electricity'].includes(CURRENT_VIEW)) softRefresh();
  },2000);
}
function startClock(){
  const upd=()=>{ const d=new Date(); $('#clock').textContent=d.toLocaleString('ko-KR',{hour12:false}); };
  upd(); setInterval(upd,1000);
}

/* ---------- 라우터 ---------- */
function render(){
  const titles={
    dashboard:['대시보드','전체 채굴 현황 실시간 모니터링'],
    rigs:['채굴기 관리','원격제어 · 코인변경 · 셧다운/재시작'],
    assistant:['AI 채굴 어시스턴트','자연어로 채굴 상황 설명 → 코인 분석·추천·자동변경'],
    reports:['리포트 / PDF','전체 종합 보고서 · PC별 개별 보고서 PDF 출력'],
    electricity:['전기요금 분석','지역·시간대별 채산성 분석'],
    wallet:['지갑 / 이체','채굴 코인 마스터 지갑 이체'],
    users:['유저 / 승인','유저 정보 · 지갑변경 승인'],
    myrigs:['내 채굴기','관리자가 할당한 채굴기'],
    report:['채굴 리포트','일간 · 주간 · 월간 채굴 리포트'],
    billing:['관리비 / 출금','관리비 코인 차감 · 외부지갑 출금'],
    account:['내 정보','개인정보 · 지갑 (변경 시 승인필요)'],
    myrigs:['내 채굴기','관리자 할당 채굴기 현황'],
  };
  const t=titles[CURRENT_VIEW]||['',''];
  $('#page-title').textContent=t[0]; $('#page-sub').textContent=t[1];
  const v=$('#view');
  const fn={dashboard:viewDashboard,rigs:viewRigs,assistant:viewAssistant,electricity:viewElectricity,reports:viewReports,wallet:viewWallet,users:viewUsers,
            myrigs:viewMyRigs,report:viewReport,billing:viewBilling,account:viewAccount}[CURRENT_VIEW];
  v.innerHTML = fn? fn() : '<div class="card">준비중</div>';
  bindViewEvents();
}
function softRefresh(){
  // 무거운 재렌더 대신 숫자만 갱신
  DB.pcs.forEach(pc=>{
    const el=$(`#hr-${pc.id}`); if(el) el.textContent=fmt(pc.hashrate,1)+' '+pc.unit;
    const cu=$(`#cpu-${pc.id}`); if(cu){ cu.textContent=Math.round(pc.cpuUsage)+'%'; const b=$(`#cpubar-${pc.id}`); if(b){b.style.width=pc.cpuUsage+'%'; b.style.background=pc.cpuUsage>85?'var(--red)':pc.cpuUsage>65?'var(--amber)':'var(--green)';} }
    const tp=$(`#temp-${pc.id}`); if(tp){ tp.textContent=Math.round(pc.temp)+'°C'; tp.style.color=pc.temp>80?'var(--red)':pc.temp>70?'var(--amber)':''; }
    const bal=$(`#bal-${pc.id}`); if(bal) bal.textContent=fmt(pc.balance,4);
  });
  const tot=$('#tot-hash'); if(tot) updateDashTotals();
}

/* ================= 관리자 뷰 ================= */
function pcsFor(){ return SESSION.role==='admin'? DB.pcs : DB.pcs.filter(p=>p.owner===SESSION.id); }

function viewDashboard(){
  const pcs=pcsFor();
  const online=pcs.filter(p=>p.status==='mining').length;
  const totalDailyKRW = pcs.reduce((s,p)=>s+coinRevenueDaily(p),0);
  const totalElec = pcs.reduce((s,p)=>s+elecDaily(p),0);
  const profit = totalDailyKRW-totalElec;
  const byType = t=>pcs.filter(p=>p.type===t);
  const sumHash = pcs.reduce((s,p)=>s+p.hashrate*(p.coin==='KAS'?1000:p.coin==='XMR'?0.001:1),0);

  return `
  <div class="grid cols-4">
    ${statCard('🖥️ 가동 채굴기',`${online}/${pcs.length}`,'mining 상태','up')}
    ${statCard('💵 일일 예상수익',fmtInt(totalDailyKRW)+'원','코인시세 기준','up')}
    ${statCard('⚡ 일일 전기요금',fmtInt(totalElec)+'원','계시별 적용','down')}
    ${statCard('📈 일일 순수익',fmtInt(profit)+'원', profit>0?'흑자':'적자', profit>0?'up':'down')}
  </div>

  <div class="grid cols-3" style="margin-top:16px">
    ${cardTypeBox('CPU',byType('CPU'))}
    ${cardTypeBox('GPU',byType('GPU'))}
    ${cardTypeBox('Mobile',byType('Mobile'))}
  </div>

  <div class="section-title">📡 실시간 장비 상태</div>
  <div class="card" style="padding:0;overflow:auto;max-height:420px">
    <table>
      <thead><tr>
        <th>장비</th><th>유형</th><th>상태</th><th>코인</th><th>해시레이트</th>
        <th>CPU/GPU</th><th>온도</th><th>네트워크</th><th>지역</th>${SESSION.role==='admin'?'<th>소유</th>':''}
      </tr></thead>
      <tbody>
        ${pcs.map(p=>`<tr>
          <td><b>${p.name}</b><br><span class="muted mono" style="font-size:11px">${p.id}</span></td>
          <td><span class="type-badge type-${p.type}">${p.type}</span></td>
          <td><span class="dot s-${p.status}"></span> ${statusKo(p.status)}</td>
          <td><span class="coin-chip">${COINS[p.coin].icon} ${p.coin}</span></td>
          <td class="mono"><span id="hr-${p.id}">${fmt(p.hashrate,1)} ${p.unit}</span></td>
          <td class="mono"><span id="cpu-${p.id}">${Math.round(p.cpuUsage)}%</span></td>
          <td class="mono"><span id="temp-${p.id}">${Math.round(p.temp)}°C</span></td>
          <td class="mono" style="font-size:11px">↑${fmt(p.netUp,1)} ↓${fmt(p.netDown,1)} MB/s<br>${p.ping}ms</td>
          <td>${p.region}</td>
          ${SESSION.role==='admin'?`<td>${p.owner? '<span class="tag ok">'+ (DB.users.find(u=>u.id===p.owner)?.name||p.owner) +'</span>':'<span class="muted">미할당</span>'}</td>`:''}
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}
function updateDashTotals(){ /* placeholder, totals are recomputed on full render */ }

function cardTypeBox(type,list){
  const mining=list.filter(p=>p.status==='mining').length;
  const dailyKRW=list.reduce((s,p)=>s+coinRevenueDaily(p),0);
  const ico={CPU:'🧮',GPU:'🎮',Mobile:'📱'}[type];
  return `<div class="card">
    <h3>${ico} ${type} 채굴 <span class="type-badge type-${type}">${list.length}대</span></h3>
    <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span class="muted">가동</span><b>${mining}/${list.length}대</b></div>
    <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span class="muted">일 예상수익</span><b class="up mono">${fmtInt(dailyKRW)}원</b></div>
    <div class="spark">${(list[0]?.history||Array(24).fill('0.5')).map(h=>`<i style="height:${h*100}%"></i>`).join('')}</div>
  </div>`;
}

function viewRigs(){
  const pcs=pcsFor();
  const filters=`<div style="margin-bottom:16px">
    <select class="inline" id="filter-type"><option value="">전체 유형</option><option>CPU</option><option>GPU</option><option>Mobile</option></select>
    <select class="inline" id="filter-status"><option value="">전체 상태</option><option value="mining">가동중</option><option value="idle">대기</option><option value="offline">오프라인</option></select>
  </div>`;
  return filters + `<div class="pc-grid" id="rig-grid">${pcs.map(pcCard).join('')}</div>`;
}

function pcCard(p){
  const isAdmin=SESSION.role==='admin';
  const cpuLabel=p.type==='GPU'?'GPU 점유율':'CPU 점유율';
  return `<div class="pc-card ${p.status==='offline'?'offline':''}" data-type="${p.type}" data-status="${p.status}">
    <div class="pc-head">
      <div class="pc-name"><span class="dot s-${p.status}"></span>${p.name}</div>
      <span class="type-badge type-${p.type}">${p.type}</span>
    </div>
    <div class="pc-specs">CPU: ${p.specs.cpu}<br>GPU: ${p.specs.gpu} · RAM ${p.specs.ram}<br>OS: ${p.specs.os} · ${p.id}</div>
    <div class="coin-row">
      <span class="coin-chip">${COINS[p.coin].icon} ${p.coin} <span class="muted">(${p.algo})</span></span>
      <span class="muted">${statusKo(p.status)}</span>
    </div>
    <div class="pc-metrics">
      <div class="metric"><div class="m-label">해시레이트</div><div class="m-val mono"><span id="hr-${p.id}">${fmt(p.hashrate,1)} ${p.unit}</span></div></div>
      <div class="metric"><div class="m-label">${cpuLabel}</div><div class="m-val mono"><span id="cpu-${p.id}">${Math.round(p.cpuUsage)}</span>%</div>
        <div class="bar"><i id="cpubar-${p.id}" style="width:${p.cpuUsage}%;background:${p.cpuUsage>85?'var(--red)':p.cpuUsage>65?'var(--amber)':'var(--green)'}"></i></div></div>
      <div class="metric"><div class="m-label">온도</div><div class="m-val mono"><span id="temp-${p.id}">${Math.round(p.temp)}</span>°C</div></div>
      <div class="metric"><div class="m-label">네트워크</div><div class="m-val mono" style="font-size:12px">↑${fmt(p.netUp,1)}/↓${fmt(p.netDown,1)}<br>${p.ping}ms</div></div>
    </div>
    <div class="earn-row">
      <div class="e">일간<b>${fmt(p.earnDaily,3)}</b></div>
      <div class="e">주간<b>${fmt(p.earnWeek,2)}</b></div>
      <div class="e">월간<b>${fmt(p.earnMonth,2)}</b></div>
    </div>
    <div class="coin-row"><span class="muted">미출금 잔액</span><b class="mono up"><span id="bal-${p.id}">${fmt(p.balance,4)}</span> ${p.coin}</b></div>
    ${isAdmin?`<div class="pc-actions">
      <button class="act rdp" data-act="rdp" data-id="${p.id}">🖥️ RDP</button>
      <button class="act" data-act="coin" data-id="${p.id}">🔄 코인변경</button>
      <button class="act" data-act="restart" data-id="${p.id}">↻ 재시작</button>
      <button class="act danger" data-act="stop" data-id="${p.id}">⏏ 채굴중단</button>
      <button class="act danger" data-act="shutdown" data-id="${p.id}">⏻ 셧다운</button>
    </div>`:`<div class="pc-actions"><button class="act" data-act="report1" data-id="${p.id}">📑 이 장비 리포트</button></div>`}
  </div>`;
}

function viewElectricity(){
  const pcs=pcsFor();
  const regionRows=Object.entries(REGIONS).map(([r,info])=>{
    const cnt=pcs.filter(p=>p.region===r).length;
    return `<tr><td><b>${r}</b></td><td>${info.type}</td><td class="mono">${info.base}원/kWh</td><td>${cnt}대</td></tr>`;
  }).join('');

  // 장비별 채산성 + 최적 시간대
  const profitRows=pcs.map(p=>{
    const rev=coinRevenueDaily(p), elec=elecDaily(p), profit=rev-elec;
    return `<tr>
      <td><b>${p.name}</b> <span class="type-badge type-${p.type}">${p.type}</span></td>
      <td>${p.region}</td><td class="mono">${fmt(p.powerKW,2)}kW</td>
      <td class="mono">${fmtInt(elec)}원</td><td class="mono up">${fmtInt(rev)}원</td>
      <td class="mono ${profit>0?'up':'down'}"><b>${fmtInt(profit)}원</b></td>
      <td>${bestHourBadge(p)}</td>
    </tr>`;
  }).join('');

  // 요일×시간 히트맵 (대표 장비 1대 기준)
  const sample=pcs[0];
  const days=['월','화','수','목','금','토','일'];
  const heat=days.map((d,di)=>{
    const cells=[0,6,12,18].map(h=>{
      // 주말 가중치 약간 다르게
      const weekendAdj = di>=5?0.92:1;
      const cost=elecCost(sample,h)*weekendAdj;
      const cls= cost< sample.powerKW*REGIONS[sample.region].base*0.8?'h-good': cost< sample.powerKW*REGIONS[sample.region].base*1.2?'h-mid':'h-bad';
      return `<div class="hour-cell ${cls}">${String(h).padStart(2,'0')}시<br>${fmtInt(cost)}원</div>`;
    }).join('');
    return `<div class="day-col"><div class="d-name">${d}</div>${cells}</div>`;
  }).join('');

  return `
  <div class="notice">⚡ 계시별 요금제(TOU) 기준: 경부하(심야) 시간대가 가장 유리합니다. 아래 히트맵에서 <span class="up">녹색</span>=저렴, <span style="color:var(--red)">빨강</span>=피크요금.</div>
  <div class="grid cols-2">
    <div class="card"><h3>🗺️ 지역별 전기 단가</h3>
      <table><thead><tr><th>지역</th><th>요금제</th><th>기본단가</th><th>배치</th></tr></thead><tbody>${regionRows}</tbody></table>
      <p class="muted" style="margin-top:10px">지역과 전기형태(요금제)에 따라 단가가 결정되며, 계시별 배율을 곱해 실시간 전기세를 산출합니다.</p>
    </div>
    <div class="card"><h3>📅 요일×시간대 채산성 히트맵 <span class="muted">(${sample?.name})</span></h3>
      <div class="elec-best">${heat}</div>
      <p class="muted" style="margin-top:12px">요일별 최적 채굴 시간대를 한눈에 — 심야 경부하(00~06시)가 전기세 최저입니다.</p>
    </div>
  </div>
  <div class="section-title">💡 장비별 채산성 (일 기준)</div>
  <div class="card" style="padding:0;overflow:auto">
    <table><thead><tr><th>장비</th><th>지역</th><th>소비전력</th><th>전기요금/일</th><th>예상수익/일</th><th>순수익/일</th><th>최적 시간대</th></tr></thead>
    <tbody>${profitRows}</tbody></table>
  </div>`;
}
function bestHourBadge(pc){
  // TOU 최저 3시간대
  const idx=TOU.map((v,h)=>[h,v]).sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>x[0]).sort((a,b)=>a-b);
  return `<span class="tag ok">${idx.map(h=>String(h).padStart(2,'0')).join(', ')}시</span>`;
}

/* ---------- 관리자 리포트 ---------- */
function viewReports(){
  const pcRows=DB.pcs.map(p=>{
    const owner=p.owner?(DB.users.find(u=>u.id===p.owner)?.name||p.owner):'미할당';
    return `<tr>
      <td><b>${p.name}</b> <span class="muted mono" style="font-size:11px">${p.id}</span></td>
      <td><span class="type-badge type-${p.type}">${p.type}</span></td>
      <td><span class="coin-chip">${COINS[p.coin].icon} ${p.coin}</span></td>
      <td class="mono">${fmt(p.earnMonth,2)}</td>
      <td>${owner}</td>
      <td><button class="act" data-act="dl-pc" data-id="${p.id}" style="max-width:130px">📄 PC 보고서 PDF</button></td>
    </tr>`;
  }).join('');
  const userBtns=DB.users.map(u=>`<button class="btn-ghost" data-act="dl-user" data-id="${u.id}">📄 ${u.name}님 보고서</button>`).join(' ');
  return `
  <div class="notice">📑 보고서는 일·주·월 채굴량 + 코인량 + 코인 가격변동 차트까지 정리되어 <b>PDF로 다운로드</b>됩니다. (브라우저에서 PDF 저장)</div>
  <div class="grid cols-2">
    <div class="card"><h3>📊 전체 종합 보고서</h3>
      <p class="muted" style="margin-bottom:14px">전체 ${DB.pcs.length}대 장비의 코인별 채굴량·평가액·가격변동·장비별 상세를 한 문서로 정리합니다.</p>
      <button class="btn-primary btn-block" data-act="dl-all" style="margin-top:0">📥 전체 보고서 PDF 다운로드</button>
    </div>
    <div class="card"><h3>👤 유저별 보고서</h3>
      <p class="muted" style="margin-bottom:14px">특정 유저에게 할당된 장비만 묶어 보고서를 생성합니다.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${userBtns}</div>
    </div>
  </div>
  <div class="card" style="margin-top:16px;padding:0;overflow:auto;max-height:520px"><table>
    <thead><tr><th>장비</th><th>유형</th><th>코인</th><th>월간 채굴량</th><th>소유</th><th>개별 보고서</th></tr></thead>
    <tbody>${pcRows}</tbody></table>
  </div>`;
}

function viewWallet(){
  const total=DB.pcs.reduce((s,p)=>s+p.balance,0);
  const byCoin={};
  DB.pcs.forEach(p=>{ byCoin[p.coin]=(byCoin[p.coin]||0)+p.balance; });
  const coinRows=Object.entries(byCoin).map(([c,amt])=>`
    <tr><td><span class="coin-chip">${COINS[c].icon} ${c}</span> <span class="muted">${COINS[c].name}</span></td>
    <td class="mono">${fmt(amt,4)}</td><td class="mono">${fmtInt(amt*COINS[c].price*1380)}원</td>
    <td><button class="act" data-act="payout" data-coin="${c}" style="max-width:120px">→ 마스터 지갑 이체</button></td></tr>`).join('');
  return `
  <div class="grid cols-3">
    ${statCard('💰 총 미출금 잔액',fmt(total,3),'전 장비 합산','up')}
    ${statCard('🏦 마스터 지갑',DB.payoutWallet,'관리자 지정','')}
    ${statCard('🔁 누적 이체(데모)','12.84 코인','이번 달','up')}
  </div>
  <div class="card" style="margin-top:16px"><h3>코인별 잔액 / 이체</h3>
    <table><thead><tr><th>코인</th><th>수량</th><th>원화환산</th><th>이체</th></tr></thead><tbody>${coinRows}</tbody></table>
  </div>
  <div class="card" style="margin-top:16px"><h3>⚙️ 마스터 지갑 설정</h3>
    <label>이체 대상(마스터) 지갑 주소</label>
    <div style="display:flex;gap:10px"><input id="master-wallet" value="${DB.payoutWallet}" style="flex:1"><button class="btn-ghost" id="save-wallet">저장</button></div>
  </div>`;
}

function viewUsers(){
  const rows=DB.users.map(u=>{
    const pcs=DB.pcs.filter(p=>p.owner===u.id);
    return `<tr>
      <td><b>${u.name}</b><br><span class="muted">${u.id}</span></td>
      <td>${u.phone}<br><span class="muted">${u.email}</span></td>
      <td class="mono" style="font-size:12px">${u.wallet}</td>
      <td>${u.verified?'<span class="tag ok">인증완료</span>':'<span class="tag warn">미인증</span>'}</td>
      <td>${pcs.length}대<br><span class="muted">${pcs.map(p=>p.id).join(', ')}</span></td>
      <td>${u.pendingChange? `<span class="tag warn">${u.pendingChange.field} 변경요청</span><br><span class="muted mono" style="font-size:11px">${u.pendingChange.value}</span>`:'<span class="muted">없음</span>'}</td>
      <td>${u.pendingChange?`<button class="act" data-act="approve" data-id="${u.id}">✅승인</button> <button class="act danger" data-act="reject" data-id="${u.id}">거절</button>`:'-'}</td>
    </tr>`;
  }).join('');
  const signups=DB.signupRequests.length? DB.signupRequests.map(s=>`<tr><td>${s.name}</td><td>${s.phone}</td><td>${s.email}</td><td class="mono">${s.wallet}</td><td>${s.at}</td><td><button class="act" data-act="approve-signup" data-name="${s.name}">✅ 가입승인</button></td></tr>`).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:20px">대기중인 가입 신청 없음</td></tr>';
  return `
  <div class="card"><h3>👥 유저 목록 / 지갑·정보 변경 승인</h3>
    <table><thead><tr><th>유저</th><th>연락처</th><th>지갑</th><th>인증</th><th>할당 장비</th><th>변경 요청</th><th>승인</th></tr></thead><tbody>${rows}</tbody></table>
  </div>
  <div class="card" style="margin-top:16px"><h3>🆕 신규 가입 신청</h3>
    <table><thead><tr><th>이름</th><th>휴대폰</th><th>이메일</th><th>지갑</th><th>신청일</th><th>처리</th></tr></thead><tbody>${signups}</tbody></table>
  </div>`;
}

/* ================= 유저 뷰 ================= */
function viewMyRigs(){
  const pcs=pcsFor();
  if(!pcs.length) return '<div class="card">할당된 채굴기가 없습니다. 관리자에게 문의하세요.</div>';
  return `<div class="notice">👤 관리자가 회원님께 할당한 채굴기만 표시됩니다. 지갑/코인 변경은 권한이 없으며, 변경 요청은 [내 정보]에서 가능합니다.</div>
    <div class="pc-grid">${pcs.map(pcCard).join('')}</div>`;
}

function viewReport(){
  const pcs=pcsFor();
  const tot=k=>pcs.reduce((s,p)=>s+p[k],0);
  const totKRW=pcs.reduce((s,p)=>s+coinRevenueDaily(p),0);
  return `
  <div class="grid cols-3">
    ${statCard('📅 일간 채굴량',fmt(tot('earnDaily'),3),'코인 합산','up')}
    ${statCard('🗓️ 주간 채굴량',fmt(tot('earnWeek'),2),'7일 누적','up')}
    ${statCard('📆 월간 채굴량(30일)',fmt(tot('earnMonth'),2),'30일 누적','up')}
  </div>
  <div class="card" style="margin-top:16px"><h3>📑 장비별 채굴 리포트</h3>
    <table><thead><tr><th>장비</th><th>코인</th><th>해시레이트</th><th>일간</th><th>주간</th><th>월간</th><th>일 예상수익</th></tr></thead>
    <tbody>${pcs.map(p=>`<tr>
      <td><b>${p.name}</b> <span class="type-badge type-${p.type}">${p.type}</span></td>
      <td><span class="coin-chip">${COINS[p.coin].icon} ${p.coin}</span></td>
      <td class="mono">${fmt(p.hashrate,1)} ${p.unit}</td>
      <td class="mono">${fmt(p.earnDaily,4)}</td><td class="mono">${fmt(p.earnWeek,3)}</td><td class="mono">${fmt(p.earnMonth,2)}</td>
      <td class="mono up">${fmtInt(coinRevenueDaily(p))}원</td>
    </tr>`).join('')}</tbody></table>
    <div style="margin-top:14px;display:flex;gap:10px"><button class="btn-primary" data-act="dl-report" style="margin:0">📥 내 채굴 보고서 PDF 다운로드 (일·주·월 + 코인 가격변동)</button></div>
  </div>`;
}

function viewBilling(){
  const u=DB.users.find(x=>x.id===SESSION.id);
  const pcs=pcsFor();
  const balance=pcs.reduce((s,p)=>s+p.balance,0);
  const balKRW=pcs.reduce((s,p)=>s+p.balance*COINS[p.coin].price*1380,0);
  const fee=u.feePerMonth;
  const feeCoin=fee/(balKRW/balance||1);
  const remain=balance-feeCoin;
  return `
  <div class="notice">🧾 매달 마지막 날 관리비를 코인으로 지급할 수 있습니다. 코인에서 먼저 차감 후, 남은 코인은 외부 지갑으로 출금할 수 있습니다.</div>
  <div class="grid cols-3">
    ${statCard('💰 출금가능 잔액',fmt(balance,3),fmtInt(balKRW)+'원','up')}
    ${statCard('🧾 이번달 관리비',fmtInt(fee)+'원',`≈ ${fmt(feeCoin,4)} 코인`,'down')}
    ${statCard('🏦 내 출금지갑',u.wallet,'변경 시 관리자 승인','')}
  </div>
  <div class="card" style="margin-top:16px"><h3>관리비 정산 / 출금</h3>
    <div style="display:flex;flex-direction:column;gap:12px;max-width:480px">
      <div style="display:flex;justify-content:space-between;padding:12px;background:#0b0f17;border-radius:10px;border:1px solid var(--line)">
        <span>채굴 잔액</span><b class="mono up">${fmt(balance,4)} 코인</b></div>
      <div style="display:flex;justify-content:space-between;padding:12px;background:#0b0f17;border-radius:10px;border:1px solid var(--line)">
        <span>관리비 차감(코인)</span><b class="mono down">- ${fmt(feeCoin,4)} 코인</b></div>
      <div style="display:flex;justify-content:space-between;padding:12px;background:rgba(33,208,122,.08);border-radius:10px;border:1px solid rgba(33,208,122,.3)">
        <span>차감 후 잔액</span><b class="mono up">${fmt(remain,4)} 코인</b></div>
      <button class="btn-primary" data-act="pay-fee">💳 관리비 코인으로 지급하기</button>
      <button class="btn-ghost" data-act="withdraw" id="withdraw-btn" disabled>🏦 남은 코인 외부지갑 출금하기 (관리비 지급 후 활성화)</button>
    </div>
  </div>`;
}

function viewAccount(){
  const u=DB.users.find(x=>x.id===SESSION.id);
  return `
  <div class="card" style="max-width:560px"><h3>⚙️ 내 정보</h3>
    <p class="muted" style="margin-bottom:16px">개인정보·지갑 변경은 관리자 승인 후 적용됩니다.${u.pendingChange?' <span class="tag warn">승인 대기중</span>':''}</p>
    <label>이름</label><input value="${u.name}" disabled>
    <label>휴대폰</label><input value="${u.phone}" disabled>
    <label>이메일</label><input id="acc-email" value="${u.email}">
    <label>출금 지갑 주소</label><input id="acc-wallet" value="${u.wallet}">
    <button class="btn-primary btn-block" data-act="req-change">변경 요청 (관리자 승인 필요)</button>
  </div>`;
}

/* ================= AI 채굴 어시스턴트 ================= */
let ASSISTANT_LOG=[];   // {role:'user'|'bot', html, typing?}
const ASSIST_GREETING=`안녕하세요, <b>AI 채굴 어시스턴트</b>입니다. 🤖<br>
코인 변경뿐 아니라 <b>현황·수익·전기요금·시간대·장비 상태·원격 제어</b>까지 자연어로 도와드립니다.<br>
<span class="muted">예) "GPU 전체 제일 좋은 코인으로" · "전기세 싼 지역" · "과열된 장비 있어?" · "GPU-RIG 03 재시작" · "오늘 수익 얼마"</span><br>
무엇이든 물어보세요. (전체 기능은 <b>"도움말"</b> 입력)`;

function viewAssistant(){
  if(!ASSISTANT_LOG.length) ASSISTANT_LOG.push({role:'bot',html:ASSIST_GREETING});
  const suggestions=[
    '전체 현황 알려줘',
    'GPU 전체 제일 좋은 코인으로 바꿔줘',
    '전기세 제일 싼 지역은?',
    '과열된 장비 있어?',
    '오늘 수익 얼마야?',
    '최적 채굴 시간대 알려줘',
    '도움말',
  ];
  return `
  <div class="notice">🤖 데모 내장 분석엔진으로 동작합니다. 실제 운영 환경에서는 동일 인터페이스에 <b>Claude API</b>를 연결해 더 정교한 자연어 이해·분석이 가능합니다.</div>
  <div class="card chat-card">
    <div id="chat-log" class="chat-log">${ASSISTANT_LOG.map(renderMsg).join('')}</div>
    <div class="chat-suggest">${suggestions.map(s=>`<span class="chip" data-suggest="${s}">${s}</span>`).join('')}</div>
    <div class="chat-input">
      <input id="chat-text" placeholder="예: GPU-RIG 03에서 지금 ETC 캐는데 더 좋은 코인으로 바꿔줘" autocomplete="off">
      <button class="btn-primary" id="chat-send">전송</button>
    </div>
  </div>`;
}
function renderMsg(m){
  return `<div class="chat-msg ${m.role}"><div class="chat-ava ${m.role}">${m.role==='bot'?'🤖':'🧑‍💼'}</div><div class="bubble">${m.html}</div></div>`;
}
function paintChat(){ if(CURRENT_VIEW==='assistant'){ $('#chat-log').innerHTML=ASSISTANT_LOG.map(renderMsg).join(''); bindChatActions(); const l=$('#chat-log'); if(l) l.scrollTop=l.scrollHeight; } }
function pushBot(html){ ASSISTANT_LOG.push({role:'bot',html}); paintChat(); }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function assistantSend(text){
  text=(text||'').trim(); if(!text) return;
  ASSISTANT_LOG.push({role:'user',html:escapeHtml(text)});
  ASSISTANT_LOG.push({role:'bot',html:'<span class="typing"><i></i><i></i><i></i></span>',typing:true});
  paintChat();
  setTimeout(()=>{
    ASSISTANT_LOG=ASSISTANT_LOG.filter(m=>!m.typing);
    ASSISTANT_LOG.push({role:'bot',html:assistantThink(text)});
    paintChat();
  },900);
}

function findPC(t){ return DB.pcs.find(p=> t.includes(p.id) || t.replace(/\s/g,'').includes(p.name.toUpperCase().replace(/\s/g,'')) ); }
function controlAction(text){
  if(/(재시작|리부팅|재부팅|restart|다시 켜|다시 시작|재가동)/.test(text)) return 'restart';
  if(/(셧다운|꺼줘|꺼버려|전원.*꺼|종료해|종료시|shutdown)/.test(text)) return 'shutdown';
  if(/(채굴.*중단|마이닝.*중단|채굴.*멈|중단해|멈춰|일시정지|stop)/.test(text)) return 'stop';
  if(/(켜줘|가동.*시작|다시 가동|온라인|start)/.test(text)) return 'start';
  return null;
}

function assistantThink(text){
  const t=text.toUpperCase();
  const coinsMentioned=Object.keys(COINS).filter(c=>t.includes(c));
  const typeMention= /GPU/.test(t)?'GPU': /CPU/.test(t)?'CPU': /(MOBILE|모바일|폰|핸드폰|모바)/.test(t)?'Mobile':null;
  const pc=findPC(t);
  const change=/(바꿔|바꾸|변경|교체|갈아|switch|더\s*좋은|더좋은|제일\s*좋|가장\s*좋|좋은\s*코인|코인.*으로|최적.*코인|코인.*추천|추천.*코인|수익.*코인|효율.*코인)/.test(text);
  const worstKw=/(안\s*좋|낮은|최악|적자|손해|나쁘|비효율|개선|아까운)/.test(text);

  // 1) 인사
  if(/^(안녕|하이|hi|hello|헬로|반가|ㅎㅇ|좋은\s*아침)/i.test(text.trim())) return intentGreeting();
  // 2) 도움말
  if(/(뭐.*할\s*수|뭐.*되|뭐.*가능|도움말|기능.*뭐|help|사용법|어떻게\s*써|뭘\s*물어|메뉴얼|매뉴얼)/i.test(text)) return intentHelp();

  // 3) 원격 제어
  const ctrl=controlAction(text);
  if(ctrl){
    if(pc) return intentControl(pc, ctrl);
    if(typeMention) return intentControlType(typeMention, ctrl);
    return `어느 장비를 ${({restart:'재시작',shutdown:'셧다운',stop:'중단',start:'가동'})[ctrl]}할까요? 장비명(예: GPU-RIG 03)이나 유형(GPU/CPU/Mobile)을 함께 말씀해 주세요.`;
  }

  // 4) 정보성 질의 (변경 의도 없을 때 우선)
  if(/(온도|과열|뜨거|발열|열\s*받|쿨링|temp)/.test(text)) return intentTemp();
  if(/(오프라인|꺼진|죽은|멈춘|중단된|문제\s*있|이상\s*있|작동\s*안|안\s*돌|비가동)/.test(text)) return intentOffline();
  if(/(전기|전력|kwh|전기세|전기요금|전기비|전기료)/.test(text)) return intentElectricity();
  if(/(언제|몇\s*시|시간대|타이밍|새벽|밤에|낮에|유리한\s*시간|싼\s*시간)/.test(text)) return intentBestTime();
  if(/(시세|가격|price|코인.*얼마|얼마.*코인|비싼\s*코인|싼\s*코인)/.test(text) && !change) return intentPrice();
  if(/(수익|매출|벌었|벌어|벌고|순이익|이익|얼마.*벌|돈.*벌|얼마야|얼마예|얼마나\s*벌)/.test(text) && !pc && !change) return intentProfit();
  if(/(현황|상태|상황|전체|몇\s*대|돌아가|가동.*몇|요약|대시보드|개요)/.test(text) && !pc && !change && !typeMention) return intentStatus();
  if(pc && /(상태|어때|어떄|온도|해시|돌아가|잘\s*되|괜찮)/.test(text) && !change) return intentPcStatus(pc);

  // 5) 코인 최적화/변경
  if(worstKw && !pc) return worstPcReport();
  if(pc) return singlePcReport(pc);
  if(typeMention && !coinsMentioned.length) return typeReport(typeMention);
  if(coinsMentioned.length){
    const from=coinsMentioned[0];
    let targets=DB.pcs.filter(p=>p.coin===from && p.status!=='offline');
    if(typeMention) targets=targets.filter(p=>p.type===typeMention);
    if(!targets.length) return `현재 <b>${from}</b>(을)를 채굴 중인 장비를 찾지 못했습니다. 장비명(예: GPU-RIG 03)이나 유형(GPU/CPU/Mobile)으로 다시 말씀해 주세요.`;
    return coinSetReport(from, targets);
  }
  if(change) return worstPcReport(true);

  // 6) 폴백
  return intentFallback();
}

/* ----- 인텐트 핸들러들 ----- */
function intentGreeting(){
  return `안녕하세요! 무엇을 도와드릴까요? 😊<br>채굴 코인 변경·수익/전기요금 분석·장비 상태·원격제어까지 자연어로 말씀해 주세요.<br>
  <span class="muted">예) "GPU 전체 제일 좋은 코인으로" · "전기세 싼 지역" · "과열된 장비 있어?" · "GPU-RIG 03 재시작"</span>`;
}
function intentHelp(){
  return `<h4>🤖 제가 할 수 있는 것</h4>
  <b>① 코인 최적화</b> — "GPU-RIG 03 더 좋은 코인으로" · "ETC 캐는거 다 교체" · "수익 안 좋은 장비 바꿔줘"<br>
  <b>② 현황·수익</b> — "전체 현황" · "오늘 수익 얼마" · "이번달 얼마 벌었어"<br>
  <b>③ 전기·시간</b> — "전기세 제일 싼 지역" · "최적 채굴 시간대" · "지금 전기료"<br>
  <b>④ 장비 상태</b> — "GPU-RIG 03 상태" · "과열된 장비" · "오프라인 장비 있어?"<br>
  <b>⑤ 원격 제어</b> — "GPU-RIG 03 재시작" · "PC-012 셧다운" · "채굴 중단"<br>
  <b>⑥ 시세</b> — "코인 시세" · "제일 비싼 코인"`;
}
function intentStatus(){
  const total=DB.pcs.length;
  const by=s=>DB.pcs.filter(p=>p.status===s).length;
  const rev=DB.pcs.reduce((s,p)=>s+coinRevenueDaily(p),0);
  const elec=DB.pcs.reduce((s,p)=>s+elecDaily(p),0);
  const cnt=t=>DB.pcs.filter(p=>p.type===t).length;
  return `<h4>📊 전체 채굴 현황</h4>
  총 <b>${total}대</b> · 가동 <b class="up">${by('mining')}</b> / 대기 ${by('idle')} / 오프라인 <span class="down">${by('offline')}</span><br>
  유형별: CPU ${cnt('CPU')}대 · GPU ${cnt('GPU')}대 · Mobile ${cnt('Mobile')}대<br>
  일 예상수익 <b class="up">${fmtInt(rev)}원</b> · 전기료 ${fmtInt(elec)}원 · <b>순수익 ${fmtInt(rev-elec)}원</b>`;
}
function intentProfit(){
  const rev=DB.pcs.reduce((s,p)=>s+coinRevenueDaily(p),0);
  const elec=DB.pcs.reduce((s,p)=>s+elecDaily(p),0);
  const net=rev-elec;
  return `<h4>💰 수익 요약 (코인시세 기준 예상)</h4>
  일일 매출 <b class="up">${fmtInt(rev)}원</b> · 주간 약 ${fmtInt(rev*7)}원 · 월간(30일) 약 <b>${fmtInt(rev*30)}원</b><br>
  일 전기료 ${fmtInt(elec)}원 차감 시 <b class="up">순수익 일 ${fmtInt(net)}원</b> (월 약 ${fmtInt(net*30)}원)`;
}
function intentElectricity(){
  const cheap=Object.entries(REGIONS).sort((a,b)=>a[1].base-b[1].base)[0];
  const exp=Object.entries(REGIONS).sort((a,b)=>b[1].base-a[1].base)[0];
  const hour=new Date().getHours();
  const now=DB.pcs.reduce((s,p)=>s+elecCost(p,hour),0);
  const day=DB.pcs.reduce((s,p)=>s+elecDaily(p),0);
  return `<h4>⚡ 전기요금 분석</h4>
  가장 저렴한 지역: <b class="up">${cheap[0]}</b> (${cheap[1].base}원/kWh · ${cheap[1].type})<br>
  가장 비싼 지역: <span class="down">${exp[0]}</span> (${exp[1].base}원/kWh)<br>
  현재 ${hour}시 기준 시간당 전기료 약 <b>${fmtInt(now)}원</b> · 일 전체 약 ${fmtInt(day)}원<br>
  💡 심야 경부하(00~06시)가 가장 저렴합니다.`;
}
function intentBestTime(){
  const idx=TOU.map((v,h)=>[h,v]).sort((a,b)=>a[1]-b[1]);
  const best=idx.slice(0,4).map(x=>x[0]).sort((a,b)=>a-b);
  const worst=idx.slice(-3).map(x=>x[0]).sort((a,b)=>a-b);
  return `<h4>🕐 최적 채굴 시간대</h4>
  💚 가장 저렴(경부하): <b class="up">${best.map(h=>String(h).padStart(2,'0')+'시').join(', ')}</b><br>
  🔴 피크(가장 비쌈): <span class="down">${worst.map(h=>String(h).padStart(2,'0')+'시').join(', ')}</span> — 가능하면 가동을 줄이세요<br>
  24시간 가동 장비는 심야 집중 가동이 채산성에 유리합니다.`;
}
function intentTemp(){
  const hot=DB.pcs.filter(p=>p.status==='mining' && p.temp>=76).sort((a,b)=>b.temp-a.temp);
  if(!hot.length) return '✅ 현재 76°C 이상 과열 장비는 없습니다. 모든 장비 온도가 안정적입니다.';
  const hottest=hot[0];
  return `<h4>🌡️ 과열 주의 장비 (${hot.length}대)</h4>
  ${hot.slice(0,6).map(p=>`• <b>${p.name}</b> (${p.type}) — <b class="down">${Math.round(p.temp)}°C</b>`).join('<br>')}
  <br>76°C 이상 지속 시 쿨링 점검 또는 일시 중단을 권장합니다.
  <div class="chat-act">
    <button class="apply" data-chat-act="ctrl" data-id="${hottest.id}" data-ctrl="stop">⏏ 최고온도 ${hottest.name} 중단</button>
    <button class="ghost" data-chat-act="cancel">그대로 두기</button>
  </div>`;
}
function intentOffline(){
  const off=DB.pcs.filter(p=>p.status==='offline');
  const idle=DB.pcs.filter(p=>p.status==='idle');
  if(!off.length && !idle.length) return '✅ 모든 장비가 정상 가동 중입니다. 오프라인/대기 장비가 없습니다.';
  let html=`<h4>⚠️ 비가동 장비</h4>오프라인 <b class="down">${off.length}대</b>${off.length?': '+off.slice(0,10).map(p=>p.name).join(', '):''}<br>대기(idle) ${idle.length}대`;
  if(off.length) html+=`<div class="chat-act"><button class="apply" data-chat-act="wake-all">✅ 오프라인 ${off.length}대 모두 재가동</button><button class="ghost" data-chat-act="cancel">유지</button></div>`;
  return html;
}
function intentPrice(){
  const ranked=Object.entries(COINS).sort((a,b)=>b[1].price-a[1].price);
  const rows=ranked.map(([c,m])=>{
    const cnt=DB.pcs.filter(p=>p.coin===c).length;
    return `<tr><td>${m.icon} ${c} <span class="muted">${m.name}</span></td><td class="mono">$${m.price}</td><td>${cnt?cnt+'대 채굴중':'<span class="muted">-</span>'}</td></tr>`;
  }).join('');
  return `<h4>💱 코인 시세 (USD)</h4><table><thead><tr><th>코인</th><th>현재가</th><th>채굴 현황</th></tr></thead><tbody>${rows}</tbody></table>`;
}
function intentPcStatus(pc){
  return `<h4>🖥️ ${pc.name} 상태</h4>
  유형 ${pc.type} · 지역 ${pc.region} · 상태 <b>${statusKo(pc.status)}</b><br>
  코인 ${COINS[pc.coin].icon} ${pc.coin} (${pc.algo}) · 해시레이트 <b>${fmt(pc.hashrate,1)} ${pc.unit}</b><br>
  ${pc.type==='GPU'?'GPU':'CPU'} 점유율 ${Math.round(pc.cpuUsage)}% · 온도 <b>${Math.round(pc.temp)}°C</b> · 핑 ${pc.ping}ms<br>
  채굴량 일 ${fmt(pc.earnDaily,3)} / 주 ${fmt(pc.earnWeek,2)} / 월 ${fmt(pc.earnMonth,2)} ${pc.coin}
  <div class="chat-act">
    <button class="apply" data-chat-act="analyze" data-id="${pc.id}">🔬 더 좋은 코인 분석</button>
    <button class="ghost" data-chat-act="ctrl" data-id="${pc.id}" data-ctrl="restart">↻ 재시작</button>
  </div>`;
}
function intentControl(pc, action){
  const L={restart:'재시작',shutdown:'셧다운',stop:'채굴 중단',start:'가동 시작'};
  return `<b>${pc.name}</b> (${pc.type} · 현재 ${statusKo(pc.status)})를 <b>${L[action]}</b>할까요?
  <div class="chat-act">
    <button class="apply" data-chat-act="ctrl" data-id="${pc.id}" data-ctrl="${action}">✅ ${L[action]} 실행</button>
    <button class="ghost" data-chat-act="cancel">취소</button>
  </div>`;
}
function intentControlType(type, action){
  const L={restart:'재시작',shutdown:'셧다운',stop:'채굴 중단',start:'가동 시작'};
  const pcs=DB.pcs.filter(p=>p.type===type);
  return `<b>${type} ${pcs.length}대 전체</b>를 <b>${L[action]}</b>할까요?
  <div class="chat-act">
    <button class="apply" data-chat-act="ctrl-type" data-type="${type}" data-ctrl="${action}">✅ ${type} 전체 ${L[action]}</button>
    <button class="ghost" data-chat-act="cancel">취소</button>
  </div>`;
}
function intentFallback(){
  return `말씀을 정확히 이해하지 못했어요. 🤔 이렇게 물어봐 주세요:<br>
  <span class="muted">"GPU 전체 제일 좋은 코인으로" · "전기세 싼 지역" · "과열된 장비" · "GPU-RIG 03 재시작" · "오늘 수익 얼마"</span><br>
  또는 <b>"도움말"</b>이라고 입력하시면 전체 기능을 안내해 드립니다.`;
}
function applyCtrl(pc, c){
  if(c==='restart'){ pc.status='idle'; setTimeout(()=>{ pc.status='mining'; if(['rigs','dashboard'].includes(CURRENT_VIEW)) render(); },2000); return `🔄 <b>${pc.name}</b> 재시작 명령 전송 — 약 30초 후 채굴 재개`; }
  if(c==='shutdown'){ pc.status='offline'; return `⏻ <b>${pc.name}</b> 원격 셧다운 완료`; }
  if(c==='stop'){ pc.status='idle'; return `⏏ <b>${pc.name}</b> 채굴 중단됨`; }
  if(c==='start'){ pc.status='mining'; return `▶ <b>${pc.name}</b> 채굴 시작됨`; }
}

function analysisTable(rows){
  return `<table><thead><tr><th>코인</th><th>예상수익</th><th>전기료</th><th>순수익</th></tr></thead><tbody>
  ${rows.map((r,i)=>`<tr class="${i===0?'best':''}"><td>${r.icon} ${r.coin}${r.current?' <span class="tag warn">현재</span>':''}${i===0&&!r.current?' <span class="tag ok">추천</span>':''}${i===0&&r.current?' <span class="tag ok">최적</span>':''}</td>
  <td class="mono">${fmtInt(r.rev)}원</td><td class="mono">${fmtInt(r.elec)}원</td>
  <td class="mono ${r.profit>0?'up':'down'}"><b>${fmtInt(r.profit)}원</b></td></tr>`).join('')}</tbody></table>`;
}

function singlePcReport(pc){
  const rows=analyzeCoins(pc);
  const best=rows[0];
  const cur=rows.find(r=>r.current)||rows[0];
  let rec;
  if(best.current){
    rec=`✅ 현재 <b>${pc.coin}</b>이(가) 이미 이 장비에서 <b>최적</b>입니다. 변경이 필요 없습니다.`;
  } else {
    const delta=best.profit-cur.profit;
    const pct=cur.profit>0? Math.round(delta/cur.profit*100):null;
    rec=`💡 <b>추천:</b> ${cur.coin} → <b>${best.coin}(${best.name})</b> 전환 시 일 순수익 <b class="up">+${fmtInt(delta)}원</b>${pct!==null?` (약 ${pct}%↑)`:''} 개선됩니다.
      <div class="chat-act">
        <button class="apply" data-chat-act="change" data-id="${pc.id}" data-coin="${best.coin}">✅ ${best.coin}(으)로 자동 변경</button>
        <button class="ghost" data-chat-act="cancel">아니요, 유지</button>
      </div>`;
  }
  return `<h4>📋 현재 상황 정리</h4><b>${pc.name}</b> (${pc.type} · ${pc.region}) — 현재 <b>${pc.coin}</b> (${pc.algo}) 채굴 중, 해시레이트 ${fmt(pc.hashrate,1)} ${pc.unit}.
    <h4>🔬 후보 코인 채산성 분석 (일 기준)</h4>${analysisTable(rows)}${rec}`;
}

function typeReport(type){
  const pcs=DB.pcs.filter(p=>p.type===type && p.status!=='offline');
  if(!pcs.length) return `${type} 유형의 가동 장비가 없습니다.`;
  const cands=candidateCoins(type);
  const agg=cands.map(c=>{
    let rev=0,elec=0; pcs.forEach(p=>{ rev+=p.powerKW*REV_PER_KW[c]*stableVar(pcSeed(p),c); elec+=elecDaily(p); });
    return {coin:c,name:COINS[c].name,icon:COINS[c].icon,rev,elec,profit:rev-elec,current:false};
  }).sort((a,b)=>b.profit-a.profit);
  const best=agg[0];
  const curProfit=pcs.reduce((s,p)=>s+coinRevenueDaily(p)-elecDaily(p),0);
  let rec;
  if(cands.length===1){
    rec=`ℹ️ ${type} 유형은 현재 <b>${best.coin}</b> 단일 알고리즘이 최적이라 전환 대안이 없습니다.`;
  } else {
    const gain=best.profit-curProfit;
    rec=`💡 <b>${type} ${pcs.length}대 전체</b>를 <b>${best.coin}</b>(으)로 통일하면 현재 대비 일 순수익 <b class="up">${gain>=0?'+':''}${fmtInt(gain)}원</b> 수준입니다.
      <div class="chat-act">
        <button class="apply" data-chat-act="change-type" data-type="${type}" data-coin="${best.coin}">✅ ${type} 전체 ${best.coin}(으)로 변경</button>
        <button class="ghost" data-chat-act="cancel">유지</button>
      </div>`;
  }
  return `<h4>📋 현재 상황 정리</h4><b>${type}</b> 가동 장비 <b>${pcs.length}대</b>의 채산성을 코인별로 분석했습니다.
    <h4>🔬 후보 코인 채산성 분석 (${pcs.length}대 합산, 일 기준)</h4>${analysisTable(agg)}${rec}`;
}

function worstPcReport(){
  const mining=DB.pcs.filter(p=>p.status==='mining');
  let opp=null;
  mining.forEach(p=>{
    const rows=analyzeCoins(p), best=rows[0], cur=rows.find(r=>r.current)||rows[0];
    const gain=best.profit-cur.profit;
    if(!best.current && (!opp || gain>opp.gain)) opp={pc:p,best,cur,gain,rows};
  });
  if(!opp) return '현재 모든 가동 장비가 이미 최적 코인으로 채굴 중입니다. 추가 개선 여지가 없습니다. ✅';
  const p=opp.pc;
  return `🔎 전체 <b>${mining.length}대</b>를 스캔했습니다. 개선 효과가 가장 큰 장비는 <b>${p.name}</b> (${p.type})입니다.<br>
    현재 <b>${opp.cur.coin}</b> → <b>${opp.best.coin}</b> 전환 시 일 순수익 <b class="up">+${fmtInt(opp.gain)}원</b> 개선이 예상됩니다.
    <h4>🔬 ${p.name} 채산성 분석</h4>${analysisTable(opp.rows)}
    <div class="chat-act">
      <button class="apply" data-chat-act="change" data-id="${p.id}" data-coin="${opp.best.coin}">✅ ${opp.best.coin}(으)로 자동 변경</button>
      <button class="ghost" data-chat-act="cancel">유지</button>
    </div>`;
}

function coinSetReport(from, targets){
  const plan=targets.map(p=>({p,best:analyzeCoins(p)[0]})).filter(x=>!x.best.current);
  if(!plan.length) return `<b>${from}</b> 채굴 장비 ${targets.length}대는 이미 최적 상태입니다. ✅`;
  let totalGain=0;
  plan.forEach(x=>{ const cur=analyzeCoins(x.p).find(r=>r.current); totalGain += x.best.profit-(cur?cur.profit:0); });
  const counts={}; plan.forEach(x=>counts[x.best.coin]=(counts[x.best.coin]||0)+1);
  const dist=Object.entries(counts).map(([c,n])=>`${COINS[c].icon} ${c} ${n}대`).join(', ');
  const ids=plan.map(x=>x.p.id+':'+x.best.coin).join(',');
  return `<h4>📋 현재 상황 정리</h4><b>${from}</b> 채굴 장비 <b>${targets.length}대</b> 중 <b>${plan.length}대</b>에 개선 여지가 있습니다.<br>
    장비별 최적 코인으로 전환 시 합산 일 순수익 <b class="up">+${fmtInt(totalGain)}원</b> 개선이 예상됩니다.<br>
    <b>추천 전환:</b> ${dist}
    <div class="chat-act">
      <button class="apply" data-chat-act="change-batch" data-plan="${ids}">✅ ${plan.length}대 일괄 자동 변경</button>
      <button class="ghost" data-chat-act="cancel">유지</button>
    </div>`;
}

function bindChatActions(){
  $$('[data-chat-act]').forEach(b=>b.onclick=()=>{
    const act=b.dataset.chatAct;
    b.closest('.chat-act')?.querySelectorAll('button').forEach(x=>{x.disabled=true;x.style.opacity=.5;});
    if(act==='cancel'){ pushBot('알겠습니다. 변경하지 않고 현재 설정을 유지합니다. 👍'); return; }
    if(act==='change'){
      const pc=DB.pcs.find(p=>p.id===b.dataset.id); switchCoin(pc,b.dataset.coin,true);
      pushBot(`✅ <b>${pc.name}</b>의 채굴 코인을 <b>${b.dataset.coin}</b>(으)로 변경했습니다. 마이너 재시작 후 약 30초 내 채굴이 재개됩니다.`);
      toast(`${pc.name} → ${b.dataset.coin} 자동 변경 완료`,'ok');
    }
    if(act==='change-type'){
      const type=b.dataset.type, coin=b.dataset.coin;
      const pcs=DB.pcs.filter(p=>p.type===type && p.status!=='offline');
      pcs.forEach(p=>switchCoin(p,coin,true));
      pushBot(`✅ <b>${type} ${pcs.length}대</b>를 모두 <b>${coin}</b>(으)로 변경했습니다.`);
      toast(`${type} ${pcs.length}대 → ${coin} 일괄 변경`,'ok');
    }
    if(act==='change-batch'){
      const plan=b.dataset.plan.split(',').map(s=>s.split(':'));
      plan.forEach(([id,coin])=>{ const p=DB.pcs.find(x=>x.id===id); if(p) switchCoin(p,coin,true); });
      pushBot(`✅ <b>${plan.length}대</b>를 각 장비별 최적 코인으로 일괄 변경했습니다.`);
      toast(`${plan.length}대 일괄 자동 변경 완료`,'ok');
    }
    if(act==='ctrl'){
      const pc=DB.pcs.find(p=>p.id===b.dataset.id);
      pushBot(applyCtrl(pc, b.dataset.ctrl));
      toast(`${pc.name} ${({restart:'재시작',shutdown:'셧다운',stop:'채굴중단',start:'가동'})[b.dataset.ctrl]}`, b.dataset.ctrl==='shutdown'?'bad':'warn');
    }
    if(act==='ctrl-type'){
      const type=b.dataset.type, c=b.dataset.ctrl;
      const pcs=DB.pcs.filter(p=>p.type===type);
      pcs.forEach(p=>applyCtrl(p,c));
      pushBot(`✅ <b>${type} ${pcs.length}대</b>를 모두 ${({restart:'재시작',shutdown:'셧다운',stop:'채굴 중단',start:'가동 시작'})[c]}했습니다.`);
      toast(`${type} ${pcs.length}대 일괄 제어`,'warn');
    }
    if(act==='analyze'){ const pc=DB.pcs.find(p=>p.id===b.dataset.id); pushBot(singlePcReport(pc)); }
    if(act==='wake-all'){
      const off=DB.pcs.filter(p=>p.status==='offline'); off.forEach(p=>p.status='mining');
      pushBot(`✅ 오프라인 장비 <b>${off.length}대</b>를 모두 재가동했습니다.`);
      toast(`${off.length}대 재가동`,'ok');
    }
  });
}

/* ---------- 공용 컴포넌트 ---------- */
function statCard(label,value,sub,cls){
  return `<div class="card stat-card"><div class="label">${label}</div><div class="value">${value}</div><div class="sub ${cls||''}">${sub}</div></div>`;
}
function statusKo(s){ return {mining:'가동중',idle:'대기',offline:'오프라인'}[s]; }

/* ---------- 이벤트 바인딩 ---------- */
function bindViewEvents(){
  // 필터
  const ft=$('#filter-type'), fs=$('#filter-status');
  const applyFilter=()=>{ $$('#rig-grid .pc-card').forEach(c=>{
    const okT=!ft.value||c.dataset.type===ft.value;
    const okS=!fs.value||c.dataset.status===fs.value;
    c.style.display=(okT&&okS)?'':'none';
  });};
  if(ft) ft.onchange=applyFilter; if(fs) fs.onchange=applyFilter;

  // AI 어시스턴트 채팅
  const cs=$('#chat-send'), ct=$('#chat-text');
  if(cs) cs.onclick=()=>{ assistantSend(ct.value); ct.value=''; ct.focus(); };
  if(ct) ct.onkeydown=e=>{ if(e.key==='Enter'){ assistantSend(ct.value); ct.value=''; } };
  $$('[data-suggest]').forEach(c=>c.onclick=()=>assistantSend(c.dataset.suggest));
  bindChatActions();

  $$('[data-act]').forEach(b=>b.onclick=()=>handleAction(b));
}

function handleAction(b){
  const act=b.dataset.act, id=b.dataset.id;
  const pc=DB.pcs.find(p=>p.id===id);
  switch(act){
    case 'rdp': return openRDP(pc);
    case 'coin': return openCoinChange(pc);
    case 'restart':
      pc.status='idle'; toast(`${pc.name} 재시작 명령 전송됨...`,'warn'); render();
      setTimeout(()=>{ pc.status='mining'; toast(`${pc.name} 재시작 완료, 채굴 재개`,'ok'); if(['rigs','dashboard'].includes(CURRENT_VIEW)) render(); },2500); break;
    case 'stop':
      pc.status= pc.status==='mining'?'idle':'mining';
      toast(`${pc.name} ${pc.status==='idle'?'채굴 중단됨':'채굴 재개됨'}`, pc.status==='idle'?'warn':'ok'); render(); break;
    case 'shutdown':
      pc.status='offline'; toast(`${pc.name} 원격 셧다운 완료`,'bad'); render(); break;
    case 'payout': return doPayout(b.dataset.coin);
    case 'save-wallet': break;
    case 'approve': return approveChange(id,true);
    case 'reject': return approveChange(id,false);
    case 'approve-signup':
      DB.signupRequests=DB.signupRequests.filter(s=>s.name!==b.dataset.name);
      toast(`${b.dataset.name}님 가입 승인 완료`,'ok'); render(); break;
    case 'pay-fee': return payFee(b);
    case 'withdraw': return doWithdraw();
    case 'req-change': return reqChange();
    case 'dl-report': return downloadReport({type:'user', id:SESSION.id}, toast);
    case 'dl-all': return downloadReport({type:'all'}, toast);
    case 'dl-pc': return downloadReport({type:'pc', id}, toast);
    case 'dl-user': return downloadReport({type:'user', id}, toast);
    case 'report1': return downloadReport({type:'pc', id}, toast);
  }
  // wallet 저장 버튼 (id 기반 아님)
  if(b.id==='save-wallet'){ DB.payoutWallet=$('#master-wallet').value; toast('마스터 지갑 주소 저장됨','ok'); }
}

// save-wallet은 id로 잡음
document.addEventListener('click',e=>{ if(e.target.id==='save-wallet'){ DB.payoutWallet=$('#master-wallet').value; toast('마스터 지갑 주소 저장됨','ok'); }});

function openRDP(pc){
  modal(`🖥️ 원격 데스크톱 — ${pc.name}`, `
    <div class="rdp-screen" id="rdp-screen">
> RDP 연결 시도: ${pc.id} (${pc.region})...
> 인증 중... <span class="up">성공</span>
> 원격 세션 수립됨 (데모 시뮬레이션)
    </div>
    <p class="muted" style="margin-top:10px">실제 환경에서는 mstsc/RDP 게이트웨이로 해당 PC 화면이 표시됩니다. 데모에서는 시뮬레이션 콘솔만 출력됩니다.</p>`,
    [['세션 종료','btn-ghost',closeModal],['채굴 로그 보기','btn-primary',()=>{
      const s=$('#rdp-screen'); let n=0;
      const lines=['[miner] accepted share 0xA3..','[miner] hashrate '+fmt(pc.hashrate,1)+' '+pc.unit,'[gpu] temp '+Math.round(pc.temp)+'C','[pool] new job received','[miner] accepted share 0x9F..'];
      const t=setInterval(()=>{ s.innerHTML+='\n> '+lines[n%lines.length]; n++; if(n>6){clearInterval(t);} },400);
    }]]);
}

function openCoinChange(pc){
  const opts=Object.keys(COINS).filter(c=> TYPE_DEFAULTS[pc.type].coins.includes(c) || pc.type==='GPU').map(c=>`<option value="${c}" ${c===pc.coin?'selected':''}>${COINS[c].icon} ${c} — ${COINS[c].name} (${COINS[c].algo})</option>`).join('');
  modal(`🔄 채굴 코인 변경 — ${pc.name}`,`
    <p class="muted" style="margin-bottom:12px">현재: <b>${pc.coin}</b> (${pc.algo}). ${pc.type} 장비에서 채굴 가능한 코인으로 전환합니다.</p>
    <label>채굴 코인 선택</label><select id="coin-select">${opts}</select>
    <div class="notice" style="margin-top:14px">⚠️ 코인 변경 시 마이너 재시작이 필요하며 약 30초간 채굴이 중단됩니다.</div>`,
    [['취소','btn-ghost',closeModal],['변경 적용','btn-primary',()=>{
      const nc=$('#coin-select').value; closeModal(); switchCoin(pc,nc);
    }]]);
}

// 코인 전환 공통 처리 (마이너 재시작 시뮬 포함)
function switchCoin(pc, nc, silent){
  applyCoinTo(pc, nc);
  pc.status='idle';
  if(!silent) toast(`${pc.name} 코인 ${nc}(으)로 변경 — 마이너 재시작중...`,'warn');
  setTimeout(()=>{ pc.status='mining'; if(!silent) toast(`${pc.name} ${nc} 채굴 시작됨`,'ok');
    if(['rigs','dashboard','assistant'].includes(CURRENT_VIEW)) render(); }, 1800);
  if(['rigs','dashboard'].includes(CURRENT_VIEW)) render();
}

function doPayout(coin){
  const amt=DB.pcs.filter(p=>p.coin===coin).reduce((s,p)=>s+p.balance,0);
  modal(`💸 마스터 지갑 이체 — ${coin}`,`
    <p>이체 수량: <b class="mono up">${fmt(amt,4)} ${coin}</b></p>
    <p class="muted" style="margin-top:8px">대상: <span class="mono">${DB.payoutWallet}</span></p>
    <div class="notice" style="margin-top:12px">네트워크 수수료(데모): 0.0002 ${coin}</div>`,
    [['취소','btn-ghost',closeModal],['이체 실행','btn-primary',()=>{
      DB.pcs.filter(p=>p.coin===coin).forEach(p=>p.balance=0);
      closeModal(); toast(`${fmt(amt,4)} ${coin} 마스터 지갑 이체 완료 (TxHash: 0x${Math.random().toString(16).slice(2,10)}...)`,'ok'); render();
    }]]);
}

function approveChange(uid,ok){
  const u=DB.users.find(x=>x.id===uid);
  if(ok && u.pendingChange){ if(u.pendingChange.field==='지갑주소') u.wallet=u.pendingChange.value; toast(`${u.name}님 ${u.pendingChange.field} 변경 승인됨`,'ok'); }
  else toast(`${u.name}님 변경 요청 거절됨`,'warn');
  u.pendingChange=null; render();
}

let feePaid=false;
function payFee(b){
  feePaid=true;
  toast('관리비가 코인에서 차감 후 지급되었습니다. 남은 코인 출금이 활성화됩니다.','ok');
  const wb=$('#withdraw-btn'); if(wb){ wb.disabled=false; }
}
function doWithdraw(){
  if(!feePaid) return toast('관리비 지급 후 출금이 가능합니다.','warn');
  const u=DB.users.find(x=>x.id===SESSION.id);
  toast(`남은 코인을 외부 지갑(${u.wallet})으로 출금 완료 (데모)`,'ok');
}
function reqChange(){
  const u=DB.users.find(x=>x.id===SESSION.id);
  const nw=$('#acc-wallet').value, ne=$('#acc-email').value;
  if(nw!==u.wallet){ u.pendingChange={ field:'지갑주소', value:nw, at:'2026-06-23' }; toast('지갑주소 변경 요청이 관리자에게 전달되었습니다. 승인 후 적용됩니다.','warn'); }
  else if(ne!==u.email){ u.pendingChange={ field:'이메일', value:ne, at:'2026-06-23' }; toast('이메일 변경 요청 전달됨, 관리자 승인 대기','warn'); }
  else toast('변경된 내용이 없습니다.','warn');
  render();
}

/* ---------- 모달 / 토스트 ---------- */
function modal(title,body,actions){
  const root=$('#modal-root');
  root.innerHTML=`<div class="overlay"><div class="modal"><h3>${title}</h3><div>${body}</div>
    <div class="modal-actions">${actions.map((a,i)=>`<button class="${a[1]}" data-mi="${i}">${a[0]}</button>`).join('')}</div></div></div>`;
  actions.forEach((a,i)=>$(`[data-mi="${i}"]`,root).onclick=a[2]);
  $('.overlay',root).onclick=e=>{ if(e.target.classList.contains('overlay')) closeModal(); };
}
function closeModal(){ $('#modal-root').innerHTML=''; }

let toastWrap;
function toast(msg,type='ok'){
  if(!toastWrap){ toastWrap=document.createElement('div'); toastWrap.className='toast-wrap'; document.body.appendChild(toastWrap); }
  const t=document.createElement('div'); t.className='toast '+(type==='ok'?'':type); t.textContent=msg;
  toastWrap.appendChild(t);
  setTimeout(()=>{ t.style.opacity='0'; t.style.transition='.3s'; setTimeout(()=>t.remove(),300); },3400);
}

// 초기 포커스
$('#login-id').value='admin';
