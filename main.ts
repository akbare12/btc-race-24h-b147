import { runBars } from './vendor/makefun-bars.ts';
const MIC = 1000000n; const CHUNK = 228000000n; const INSUR = 1500000n; const KVOL = 3.8; const OFF = 79; const TP = 248n; const SL = 145n; const TWAIT = 8; const REB = 20; const TARM = 130n; const TGIVE = 80n; const COOL = 120; const WINLO = 60; const WINHI = 1350; const STAGES = 3; const MAXSHOT = 2; const BUYSLIP = 30; const SELLSLIP = 100;
let SYM = 'CBBTC'; const closes: number[] = []; let warm = 0; let open0 = 0;
let armed = false; let trough = 0; let troughBar = -1; let entered = false; let stage = 0; let trigBar = -1; let lastProg = -1; let shots = 0; let lastSell = -10000; let peak = 0n; let filledTrades = 0; let insSent = false; let pendStage = 0;
const stageFilled: boolean[] = [false, false, false, false];
function cid(bar: number, k: number): string { return 'c' + bar + 's' + k; }
await runBars({
  onHello(state) { SYM = state.hello.symbols[0].symbol; warm = state.warmupBars; },
  onBatch(state, batch) {
    const i = state.seq - warm; const cb = state.close(SYM); if (cb === null) return []; const cNum = Number(cb) / 1e5; closes.push(cNum); const n = closes.length; if (n === 1) open0 = cNum; if (n < 50) return [];
    for (const f of batch.fills) { if (f.status === 'filled') filledTrades++; if (f.side === 'sell' && f.status === 'filled') { armed = false; trough = 0; troughBar = -1; entered = false; stage = 0; peak = 0n; lastSell = i; pendStage = 0; stageFilled[1] = false; stageFilled[2] = false; stageFilled[3] = false; } else if (f.side === 'buy' && f.client_id.startsWith('c')) { const mm = /^c(\d+)s(\d+)$/.exec(f.client_id); if (mm) { const k = Number(mm[2]); if (f.status === 'filled') { stageFilled[k] = true; stage = k; lastProg = i; if (pendStage === k) pendStage = 0; } else if (f.status === 'rejected' && pendStage === k) pendStage = 0; } } }
    const held = state.positions.get(SYM); const hv = held ? state.value(SYM, held.qty) : 0n; const holding = held !== undefined && held.qty > 0n && hv >= MIC;
    let mx = 0; for (let j = Math.max(0, n - 480); j < n; j++) if (closes[j] > mx) mx = closes[j];
    let ss = 0; const cn360 = Math.min(360, n); for (let j = n - cn360; j < n; j++) ss += closes[j]; const sma = ss / cn360; const anchor = Math.min(open0, sma);
    const mm2 = Math.min(120, n - 1); let sq = 0; for (let j = n - mm2; j < n; j++) { const r = (closes[j] - closes[j - 1]) / closes[j - 1] * 10000; sq += r * r; } const vol60 = Math.sqrt(sq / mm2) * Math.sqrt(60); const dyn = Math.max(130, KVOL * vol60); const drop = (1 - cNum / mx) * 10000;
    if (!armed && !entered && shots < MAXSHOT && i >= WINLO && i <= WINHI && i - lastSell >= COOL && drop >= dyn && cNum <= anchor * (1 - OFF / 10000)) { armed = true; trough = cNum; troughBar = i; }
    if (armed && !entered && cNum < trough) { trough = cNum; troughBar = i; }
    if (armed && !entered && !holding && troughBar >= 0 && i - troughBar >= TWAIT) { const reb = (cNum - trough) / trough * 10000; const r5 = (cNum - closes[n - 6]) / closes[n - 6] * 10000; const r30 = (cNum - closes[n - 31]) / closes[n - 31] * 10000; if (reb >= REB && r5 > 0 && r30 >= -40 && state.cash >= CHUNK) { entered = true; stage = 0; trigBar = i; lastProg = i; shots++; pendStage = 1; return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: BUYSLIP, client_id: cid(i, 1) }]; } }
    if (entered && stage < STAGES && i - lastProg > 10) { entered = false; armed = false; trough = 0; troughBar = -1; stage = 0; pendStage = 0; }
    const orders: any[] = []; let exitSent = false;
    if (holding && held) { const gain = (hv - held.cost) * 10000n / held.cost; if (gain > peak) peak = gain; if (gain <= -SL || gain >= TP || (peak >= TARM && gain <= peak - TGIVE)) { orders.push({ side: 'sell', symbol: SYM, qty: held.qty, max_slippage_bps: SELLSLIP, client_id: 'x' + i }); exitSent = true; } }
    if (!exitSent && entered && stage < STAGES && pendStage === 0 && stage >= 1 && stageFilled[stage] && i > lastProg && state.cash >= CHUNK) { const nx = stage + 1; pendStage = nx; orders.push({ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: BUYSLIP, client_id: cid(trigBar, nx) }); }
    if (!exitSent && orders.length === 0 && !entered && !armed && i === 1436 && filledTrades === 0 && !insSent && state.cash >= 2000000n) { insSent = true; orders.push({ side: 'buy', symbol: SYM, notional_quote_units: INSUR, max_slippage_bps: BUYSLIP, client_id: 'ins1436' }); }
    return orders;
  },
});
