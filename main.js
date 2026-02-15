(() => {
  const root = document.getElementById('app');

  const SUITS = ['♠','♥','♦','♣'];
  const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const rankValue = (r)=> (r==='A'?14 : r==='K'?13 : r==='Q'?12 : r==='J'?11 : parseInt(r,10));

  let deck, hand, holds, phase, credits, bet, message;

  const payout = [
    {name:'ロイヤルフラッシュ', mult:250},
    {name:'ストレートフラッシュ', mult:50},
    {name:'フォーカード', mult:25},
    {name:'フルハウス', mult:9},
    {name:'フラッシュ', mult:6},
    {name:'ストレート', mult:4},
    {name:'スリーカード', mult:3},
    {name:'ツーペア', mult:2},
    {name:'ワンペア（J以上）', mult:1},
  ];

  function makeDeck(){
    const d=[];
    for (const s of SUITS) for (const r of RANKS) d.push({s,r});
    for (let i=d.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [d[i],d[j]]=[d[j],d[i]];
    }
    return d;
  }

  function deal(){
    deck = makeDeck();
    hand = [deck.pop(),deck.pop(),deck.pop(),deck.pop(),deck.pop()];
    holds = [false,false,false,false,false];
    phase = 'hold';
    message='ホールドするカードを選んで「引き直し」';
  }

  function reset(){
    credits = 100;
    bet = 5;
    deal();
    render();
  }

  function toggleHold(i){
    if (phase!=='hold') return;
    holds[i] = !holds[i];
    render();
  }

  function draw(){
    if (phase!=='hold') return;
    if (credits < bet){ message='クレジット不足。リスタートしてください。'; render(); return; }
    credits -= bet;
    for (let i=0;i<5;i++){
      if (!holds[i]) hand[i]=deck.pop();
    }
    phase='result';
    const res = evaluate(hand);
    if (res){
      const win = bet * res.mult;
      credits += win;
      message = `役：${res.name} / +${win} クレジット`;
    } else {
      message = '役なし…';
    }
    render();
  }

  function nextRound(){
    if (phase!=='result') return;
    deal();
    render();
  }

  function evaluate(hand){
    const rs = hand.map(c=>c.r);
    const sv = hand.map(c=>c.s);
    const vals = rs.map(rankValue).sort((a,b)=>a-b);

    // counts
    const count = {};
    rs.forEach(r=>count[r]=(count[r]||0)+1);
    const counts = Object.values(count).sort((a,b)=>b-a);
    const pairs = counts.filter(c=>c===2).length;

    const isFlush = sv.every(s=>s===sv[0]);
    // straight (A as low)
    const unique = [...new Set(vals)];
    let isStraight = unique.length===5 && (vals[4]-vals[0]===4);
    const wheel = JSON.stringify(vals)===JSON.stringify([2,3,4,5,14]);
    if (wheel) isStraight=true;

    const highRanks = rs.map(r=> rankValue(r)).sort((a,b)=>a-b);
    const isRoyal = isFlush && JSON.stringify(highRanks)===JSON.stringify([10,11,12,13,14]);
    if (isRoyal) return payout[0];
    if (isFlush && isStraight) return payout[1];
    if (counts[0]===4) return payout[2];
    if (counts[0]===3 && counts[1]===2) return payout[3];
    if (isFlush) return payout[4];
    if (isStraight) return payout[5];
    if (counts[0]===3) return payout[6];
    if (pairs===2) return payout[7];

    if (pairs===1){
      // Jacks or Better
      const pairRank = Object.entries(count).find(([r,c])=>c===2)[0];
      if (['J','Q','K','A'].includes(pairRank)) return payout[8];
    }
    return null;
  }

  function render(){
    root.innerHTML = `
      <div class="card">
        <div class="row" style="justify-content:space-between">
          <div class="kpi">
            <span>Credits: <b style="color:var(--text)">${credits}</b></span>
            <span>Bet: <b style="color:var(--text)">${bet}</b></span>
            <span>Phase: <b style="color:${phase==='hold'?'var(--accent)':'var(--muted)'}">${phase==='hold'?'HOLD':'RESULT'}</b></span>
          </div>
          <div class="row">
            <button id="btnReset">Restart</button>
          </div>
        </div>
        <hr/>
        <div class="row" style="gap:10px; justify-content:center; flex-wrap:wrap">
          ${hand.map((c,i)=>`
            <button class="cardbtn" data-i="${i}" style="
              width:140px; height:180px;
              background:${holds[i]?'rgba(99,255,155,.12)':'rgba(255,255,255,.05)'};
              border:1px solid rgba(255,255,255,.14);
              border-radius:14px;
              display:flex; flex-direction:column; align-items:center; justify-content:center;
              cursor:pointer;
            ">
              <div style="font-size:34px">${c.r}</div>
              <div style="font-size:34px">${c.s}</div>
              <div class="badge" style="margin-top:10px">${holds[i]?'HOLD':' '}</div>
            </button>
          `).join('')}
        </div>
        <hr/>
        <div class="row" style="justify-content:center">
          <button id="btnDraw" ${phase!=='hold'?'disabled':''}>引き直し</button>
          <button id="btnNext" ${phase!=='result'?'disabled':''}>次のラウンド</button>
          <button id="btnBetDec">Bet -</button>
          <button id="btnBetInc">Bet +</button>
        </div>
        <p class="note" style="text-align:center">${message}</p>
      </div>

      <div class="card">
        <h2 style="margin:0 0 6px 0; font-size:16px;">配当表（倍率）</h2>
        <div class="note">${payout.map(p=>`・${p.name}: x${p.mult}`).join('<br>')}</div>
        <hr/>
        <div class="note">操作：カードをクリックでHOLD切替 → 引き直し</div>
      </div>
    `;

    document.getElementById('btnReset').onclick = reset;
    document.getElementById('btnDraw').onclick = draw;
    document.getElementById('btnNext').onclick = nextRound;
    document.getElementById('btnBetDec').onclick = ()=>{ bet=Math.max(1, bet-1); render(); };
    document.getElementById('btnBetInc').onclick = ()=>{ bet=Math.min(10, bet+1); render(); };

    root.querySelectorAll('.cardbtn').forEach(b=>{
      b.onclick = ()=> toggleHold(parseInt(b.dataset.i,10));
    });
  }

  reset();
})();
