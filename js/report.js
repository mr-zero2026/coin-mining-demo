/* ============================================================
   HASHGUARD DEMO — PDF 보고서 생성기
   관리자: 전체 보고서 / PC별 보고서 · 유저: 본인 보고서
   일·주·월 채굴량 + 코인량 + 코인 가격변동 차트를 깔끔한 PDF로 출력
   ============================================================ */

// 30일 일별 채굴(원화환산) 추이 시계열 — 마지막 값 = 현재 일수익
function genDailySeries(end){
  let v = end * rand(0.78, 1.05); const arr=[];
  for(let i=0;i<30;i++){ v = v * (1 + rand(-0.08, 0.08)); arr.push(Math.max(0,v)); }
  const adj = end / (arr[arr.length-1] || 1);
  return arr.map(x=> Math.round(x*adj));
}

// scope: {type:'all'} | {type:'pc', id} | {type:'user', id}
function genReportData(scope){
  let pcs, title, scopeLabel;
  if(scope.type==='pc'){
    pcs = DB.pcs.filter(p=>p.id===scope.id);
    title = `${pcs[0].name} 채굴 보고서`;
    scopeLabel = `장비 ${pcs[0].id} · ${pcs[0].type} · ${pcs[0].region}`;
  } else if(scope.type==='user'){
    pcs = DB.pcs.filter(p=>p.owner===scope.id);
    const u = DB.users.find(x=>x.id===scope.id);
    title = `${u.name}님 채굴 보고서`;
    scopeLabel = `유저 ${u.id} · 할당 장비 ${pcs.length}대`;
  } else {
    pcs = DB.pcs.slice();
    title = '전체 채굴 종합 보고서';
    scopeLabel = `관리자 · 전체 ${pcs.length}대 (CPU/GPU/Mobile)`;
  }

  // 코인별 집계
  const cm = {};
  pcs.forEach(p=>{
    if(!cm[p.coin]) cm[p.coin]={coin:p.coin, daily:0, week:0, month:0, count:0};
    cm[p.coin].daily+=p.earnDaily; cm[p.coin].week+=p.earnWeek; cm[p.coin].month+=p.earnMonth; cm[p.coin].count++;
  });
  const coins = Object.values(cm).map(x=>{
    const meta=COINS[x.coin];
    return { ...x, icon:meta.icon, name:meta.name, algo:meta.algo, price:meta.price,
      hist:PRICE_HISTORY[x.coin], changePct:priceChangePct(x.coin),
      krwDaily:x.daily*meta.price*1380, krwWeek:x.week*meta.price*1380, krwMonth:x.month*meta.price*1380 };
  }).sort((a,b)=>b.krwMonth-a.krwMonth);

  const totalKrwDaily=coins.reduce((s,c)=>s+c.krwDaily,0);
  const totalKrwWeek =coins.reduce((s,c)=>s+c.krwWeek,0);
  const totalKrwMonth=coins.reduce((s,c)=>s+c.krwMonth,0);
  const daily30 = genDailySeries(totalKrwDaily);
  return { title, scopeLabel, pcs, coins, totalKrwDaily, totalKrwWeek, totalKrwMonth, daily30 };
}

/* ---- SVG 차트 ---- */
function lineChart(series, color){
  const w=720,h=130, pad=6;
  const min=Math.min(...series), max=Math.max(...series), range=(max-min)||1;
  const X=i=> (i/(series.length-1))*w;
  const Y=v=> h-pad-((v-min)/range)*(h-pad*2-8);
  const pts=series.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const area=`0,${h} ${pts} ${w},${h}`;
  const id='g'+color.replace(/[^a-z0-9]/gi,'');
  return `<svg width="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color}" stop-opacity="0.28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <polygon points="${area}" fill="url(#${id})"/>
    <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${X(series.length-1)}" cy="${Y(series[series.length-1])}" r="4" fill="${color}"/>
  </svg>`;
}
function barChart(series, color){
  const w=720,h=130, n=series.length, gap=3, bw=(w-gap*(n-1))/n;
  const max=Math.max(...series)||1;
  const bars=series.map((v,i)=>{
    const bh=(v/max)*(h-12); const x=i*(bw+gap); const y=h-bh;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${color}" opacity="${0.55+0.45*(v/max)}"/>`;
  }).join('');
  return `<svg width="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block">${bars}</svg>`;
}

function won(n){ return Math.round(n).toLocaleString('ko-KR')+'원'; }
function coinAmt(n){ return Number(n).toLocaleString('ko-KR',{maximumFractionDigits:4,minimumFractionDigits:2}); }

/* ---- 보고서 HTML (라이트 테마, PDF 친화) ---- */
function buildReportHTML(scope){
  const d=genReportData(scope);
  const now=new Date();
  const dateStr=now.toLocaleString('ko-KR',{hour12:false});
  const palette=['#16a34a','#2563eb','#9333ea','#ea580c','#0891b2','#db2777'];

  const coinRows=d.coins.map(c=>{
    const up=c.changePct>=0;
    return `<tr>
      <td style="font-weight:700">${c.icon} ${c.coin} <span style="color:#64748b;font-weight:400">${c.name}</span></td>
      <td style="text-align:right;font-family:monospace">${coinAmt(c.daily)}</td>
      <td style="text-align:right;font-family:monospace">${coinAmt(c.week)}</td>
      <td style="text-align:right;font-family:monospace">${coinAmt(c.month)}</td>
      <td style="text-align:right;font-family:monospace">$${c.price}</td>
      <td style="text-align:right;font-weight:700;color:${up?'#16a34a':'#dc2626'}">${up?'▲':'▼'} ${Math.abs(c.changePct).toFixed(1)}%</td>
      <td style="text-align:right;font-family:monospace;font-weight:700">${won(c.krwMonth)}</td>
    </tr>`;
  }).join('');

  // 코인 가격변동 차트(채굴 중인 코인별)
  const priceCharts=d.coins.map((c,i)=>{
    const col=palette[i%palette.length]; const up=c.changePct>=0;
    return `<div style="margin-bottom:14px;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <b style="font-size:13px">${c.icon} ${c.coin} · ${c.name} 30일 가격변동</b>
        <span style="font-size:12px;color:${up?'#16a34a':'#dc2626'};font-weight:700">
          $${c.hist[0].toPrecision(4)} → $${c.price} (${up?'+':''}${c.changePct.toFixed(1)}%)</span>
      </div>${lineChart(c.hist, col)}</div>`;
  }).join('');

  // PC별 표
  const pcRows=d.pcs.map(p=>`<tr>
    <td style="font-weight:700">${p.name} <span style="color:#94a3b8;font-weight:400">${p.id}</span></td>
    <td>${p.type}</td>
    <td>${COINS[p.coin].icon} ${p.coin}</td>
    <td style="text-align:right;font-family:monospace">${fmt(p.hashrate,1)} ${p.unit}</td>
    <td style="text-align:right;font-family:monospace">${coinAmt(p.earnDaily)}</td>
    <td style="text-align:right;font-family:monospace">${coinAmt(p.earnWeek)}</td>
    <td style="text-align:right;font-family:monospace">${coinAmt(p.earnMonth)}</td>
    <td>${p.region}</td>
  </tr>`).join('');

  const th='style="text-align:left;padding:8px 10px;background:#0f172a;color:#fff;font-size:11px;font-weight:600"';
  const thR='style="text-align:right;padding:8px 10px;background:#0f172a;color:#fff;font-size:11px;font-weight:600"';

  return `<div id="report-doc" style="width:794px;background:#fff;color:#0f172a;font-family:'Noto Sans KR',sans-serif;padding:34px 38px;box-sizing:border-box">
    <!-- 헤더 -->
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #16a34a;padding-bottom:16px;margin-bottom:20px">
      <div>
        <div style="font-size:13px;color:#16a34a;font-weight:900;letter-spacing:1px">⛏️ HASHGUARD <span style="background:#16a34a;color:#fff;padding:1px 6px;border-radius:4px;font-size:10px">DEMO</span></div>
        <h1 style="font-size:24px;margin:8px 0 4px">${d.title}</h1>
        <div style="font-size:12px;color:#64748b">${d.scopeLabel}</div>
      </div>
      <div style="text-align:right;font-size:11px;color:#64748b">
        <div>발행일시</div><div style="font-weight:700;color:#0f172a;font-family:monospace">${dateStr}</div>
        <div style="margin-top:6px">보고서 ID</div><div style="font-family:monospace">RPT-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${scope.type.toUpperCase()}</div>
      </div>
    </div>

    <!-- 요약 카드 -->
    <div style="display:flex;gap:12px;margin-bottom:22px">
      ${[['일간 채굴 수익',won(d.totalKrwDaily),'#16a34a'],['주간 채굴 수익',won(d.totalKrwWeek),'#2563eb'],['월간 채굴 수익(30일)',won(d.totalKrwMonth),'#9333ea']]
        .map(([l,v,c])=>`<div style="flex:1;border:1px solid #e2e8f0;border-top:3px solid ${c};border-radius:10px;padding:14px 16px">
          <div style="font-size:11px;color:#64748b">${l}</div><div style="font-size:21px;font-weight:900;font-family:monospace;margin-top:4px">${v}</div></div>`).join('')}
    </div>

    <!-- 코인별 채굴량 표 -->
    <h2 style="font-size:15px;margin:0 0 10px;border-left:4px solid #16a34a;padding-left:9px">📊 코인별 채굴량 · 코인량 · 가격</h2>
    <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:24px">
      <thead><tr><th ${th}>코인</th><th ${thR}>일간 코인량</th><th ${thR}>주간 코인량</th><th ${thR}>월간 코인량</th><th ${thR}>현재가</th><th ${thR}>30일 변동</th><th ${thR}>월 평가액</th></tr></thead>
      <tbody>${coinRows}</tbody>
    </table>

    <!-- 일별 채굴 추이 -->
    <h2 style="font-size:15px;margin:0 0 10px;border-left:4px solid #2563eb;padding-left:9px">📈 최근 30일 일별 채굴 수익 추이 (원화환산)</h2>
    <div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:24px">
      ${barChart(d.daily30,'#2563eb')}
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#94a3b8;margin-top:6px"><span>30일 전</span><span>오늘 · ${won(d.totalKrwDaily)}</span></div>
    </div>

    <!-- 코인 가격변동 -->
    <h2 style="font-size:15px;margin:0 0 10px;border-left:4px solid #9333ea;padding-left:9px">💹 채굴 코인 가격변동 (최근 30일)</h2>
    ${priceCharts}

    <!-- PC별 상세 -->
    <h2 style="font-size:15px;margin:18px 0 10px;border-left:4px solid #ea580c;padding-left:9px">🖥️ 장비별 채굴 상세 (${d.pcs.length}대)</h2>
    <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:20px">
      <thead><tr><th ${th}>장비</th><th ${th}>유형</th><th ${th}>코인</th><th ${thR}>해시레이트</th><th ${thR}>일간</th><th ${thR}>주간</th><th ${thR}>월간</th><th ${th}>지역</th></tr></thead>
      <tbody>${pcRows}</tbody>
    </table>

    <!-- 푸터 -->
    <div style="border-top:1px solid #e2e8f0;padding-top:12px;font-size:10px;color:#94a3b8;text-align:center">
      ⚠️ 본 보고서는 <b>HASHGUARD DEMO</b>의 시뮬레이션 데이터로 생성되었습니다. 실제 채굴/시세/수익과 무관합니다. · 환율 1 USD = 1,380원 가정 · © HASHGUARD DEMO
    </div>
  </div>`;
}

/* ---- PDF 다운로드 (html2pdf 우선, 미로드 시 인쇄창 폴백) ---- */
function downloadReport(scope, toastFn){
  const d=genReportData(scope);
  const fileBase = scope.type==='pc' ? d.pcs[0].id
    : scope.type==='user' ? 'user-'+scope.id : 'all';
  const filename = `HASHGUARD_채굴보고서_${fileBase}.pdf`;
  const html = buildReportHTML(scope);

  const holder=document.createElement('div');
  holder.style.cssText='position:fixed;left:-9999px;top:0;z-index:-1';
  holder.innerHTML=html;
  document.body.appendChild(holder);
  const el=holder.firstElementChild;

  if(typeof html2pdf!=='undefined'){
    toastFn && toastFn('PDF 생성 중...', 'warn');
    html2pdf().set({
      margin:[6,6,6,6], filename,
      image:{type:'jpeg',quality:0.96},
      html2canvas:{scale:2, useCORS:true, backgroundColor:'#ffffff', windowWidth:900},
      jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},
      pagebreak:{mode:['avoid-all','css','legacy']}
    }).from(el).save().then(()=>{
      holder.remove(); toastFn && toastFn('PDF 다운로드 완료: '+filename,'ok');
    }).catch(e=>{ holder.remove(); printFallback(html); });
  } else {
    printFallback(html); holder.remove();
  }
}
function printFallback(html){
  const w=window.open('','_blank','width=900,height=1000');
  if(!w){ alert('팝업이 차단되었습니다. 팝업을 허용해 주세요.'); return; }
  w.document.write(`<html><head><meta charset="utf-8"><title>HASHGUARD 채굴보고서</title>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;900&display=swap" rel="stylesheet"></head>
    <body style="margin:0;display:flex;justify-content:center">${html}
    <script>window.onload=function(){setTimeout(function(){window.print();},400);}<\/script></body></html>`);
  w.document.close();
}
