# Vol-Scaled True-Anchor Washout Sniper V129-24h — BTC race bot (btc-race-24h-20261130-0200)

Bot trading BTC race 24h: sniper washout dengan anchor sejati dan volatilitas dinamis. Menunggu penurunan dalam (washout) terhadap anchor, mengunci arming (latch), lalu masuk bertahap 3 stage setelah trough + rebound terkonfirmasi.

## Strategi (5 layer)

- L1 Vol-scaled dip: vol60 = RMS 120 return terakhir x sqrt(60); dyn_dip = max(130 bps, k_vol x vol60); drop_hi = (1 - close / max_close_480) x 10000.
- L2 True anchor: anchor = min(open0, SMA360); arming saat drop_hi >= dyn_dip dan close <= anchor x (1 - offset/10000); jendela bar 60-1350, max 2 shot, cooldown 120 bar. Arming di-LATCH sampai trigger atau sell fill.
- L3 Trough + rebound: beli hanya jika bar - trough_bar >= 8, rebound >= +20 bps, r5 > 0, r30 >= -40 bps.
- L4 Staged entry/exit: 3 stage @ $228/bar, satu chunk per bar, match fill via client_id; exit hard stop gain <= -SL, TP >= +TP, trailing arms di peak >= +130 (exit saat giveback >= 80 dari peak).
- L5 Insurance: bar 1436, trades == 0, cash >= $2 -> micro-buy $1,50.

## Parameter V129

k_vol 3.8, anchor offset -79, TP +248, SL 145 (positif), chunk $228/bar, stages 3, trough 8, rebound +20, trailing +130/80, cooldown 120, window 60-1350, buy slippage 30.

## Grade-local

Hasil grade-local (driver process, 2 eksekusi identik, commit 9b88ca4): net PnL **+$8,871238**, 4 trades, win rate 100%, max drawdown 0,65%, 0 rejected, fee $0,550860 (2x fees tetap +$8,317865). Guardrails met (trades ok, symbols ok, drawdown ok), status finished. action_log_sha256 e1d0f353e0e6c41cd53122894e00d600c45d65a12100d6f11319140b60db4427. L1 regrade reproduced byte for byte.
