import React, { useMemo, useState } from 'react';
import {
  Flame,
  ShieldCheck,
  ShieldAlert,
  Clock,
  KeyRound,
  Lock,
  Unlock,
  Coins,
  RotateCcw,
  Trash2,
  UserCheck,
  Zap,
  Layers,
  BellRing,
  CheckCircle2,
} from 'lucide-react';
import { HeartbeatRing } from './HeartbeatRing';
import { decryptCapsule, encryptCapsule, estimateStorageDepositUgnot } from '../lib/crypto';
import { combineShares, decodeShare, encodeShare, splitSecret } from '../lib/shamir';
import { formatDuration, formatGnot } from '../lib/gno';

interface LogEntry {
  day: number;
  actor: string;
  event: string;
  detail: string;
  tone: 'emerald' | 'amber' | 'red' | 'purple' | 'sky';
}

interface StoredShard {
  id: number;
  heirLabel: string;
  passphrase: string;
  cipher: string;
  bytes: number;
  purged: boolean;
}

const DAY_SEC = 86_400;

export const SimulatorView: React.FC = () => {
  // Multi-asset vault simulation (exact mirror of r/.../vigil/v3)
  const heartbeatDays = 30;
  const graceDays = 7;
  const keeperBps = 100; // 1%
  const [balanceUgnot, setBalanceUgnot] = useState(15_000_000); // 15 GNOT
  const [balanceUsdg, setBalanceUsdg] = useState(10_000_001); // 10.000001 USDG (GRC20 odd dust test)
  const [dayNow, setDayNow] = useState(12);
  const [lastCheckInDay, setLastCheckInDay] = useState(0);
  const [graceStartDay, setGraceStartDay] = useState<number | null>(null);
  const [guardianUsed, setGuardianUsed] = useState(false);
  const [settled, setSettled] = useState(false);
  const [alertFired, setAlertFired] = useState(false);
  const [payouts, setPayouts] = useState<{
    gnot: { keeper: number; h1: number; h2: number; h3: number };
    usdg: { keeper: number; h1: number; h2: number; h3: number };
  } | null>(null);

  // Real GF(256) Shamir 2-of-3 + WebCrypto AES-256-GCM per-heir shards
  const [noteInput, setNoteInput] = useState(
    'Hardware wallet in Zurich Safe #42 — Master PIN 918273 — gnokey backup sealed inside fireproof tube.',
  );
  const [shards, setShards] = useState<StoredShard[]>([]);
  const [selectedShardIds, setSelectedShardIds] = useState<number[]>([1, 2]);
  const [recoveredSecret, setRecoveredSecret] = useState<string>('');
  const [cryptoError, setCryptoError] = useState<string>('');

  // Cross-Realm Immortal Treasury succession state (mirror of p/vigil/pulse.HeartbeatOwner)
  const [treasuryOwner, setTreasuryOwner] = useState<'Founder (g1founder...)' | 'Backup Multisig (g1backup...)'>(
    'Founder (g1founder...)',
  );
  const [handoverCount, setHandoverCount] = useState(0);

  const [logs, setLogs] = useState<LogEntry[]>([
    {
      day: 0,
      actor: 'Owner',
      event: 'VaultCreated + DepositGRC20',
      detail: 'Locked 15 GNOT + 10.000001 USDG (GRC20) | 30d heartbeat / 7d grace | Heirs: 60% / 25% / 15%',
      tone: 'emerald',
    },
  ]);

  const effectiveGraceDays = guardianUsed ? graceDays * 2 : graceDays;
  const heartbeatDeadlineDay = lastCheckInDay + heartbeatDays;
  const graceDeadlineDay = graceStartDay !== null ? graceStartDay + effectiveGraceDays : null;

  const status = useMemo(() => {
    if (settled) return 'SETTLED';
    if (graceStartDay !== null && graceDeadlineDay !== null) {
      return dayNow >= graceDeadlineDay ? 'EXECUTABLE' : 'GRACE';
    }
    return dayNow >= heartbeatDeadlineDay ? 'SILENT' : 'ACTIVE';
  }, [settled, graceStartDay, graceDeadlineDay, dayNow, heartbeatDeadlineDay]);

  const { pct, subtitle } = useMemo(() => {
    if (status === 'ACTIVE') {
      const rem = Math.max(0, heartbeatDeadlineDay - dayNow);
      return {
        pct: Math.round((rem / heartbeatDays) * 100),
        subtitle: `${formatDuration(rem * DAY_SEC)} until silent`,
      };
    }
    if (status === 'SILENT') {
      return { pct: 0, subtitle: 'Silent — TriggerGrace unlocked' };
    }
    if (status === 'GRACE' && graceDeadlineDay !== null) {
      const rem = Math.max(0, graceDeadlineDay - dayNow);
      return {
        pct: Math.round((rem / effectiveGraceDays) * 100),
        subtitle: `${formatDuration(rem * DAY_SEC)} grace left`,
      };
    }
    if (status === 'EXECUTABLE') {
      return { pct: 0, subtitle: 'Grace expired — Execute ready' };
    }
    return { pct: 100, subtitle: 'Settled dust-free (GNOT + USDG)' };
  }, [status, heartbeatDeadlineDay, dayNow, graceDeadlineDay, effectiveGraceDays]);

  const pushLog = (entry: LogEntry) => setLogs((prev) => [entry, ...prev].slice(0, 14));

  const splitDustFree = (bal: number) => {
    const keeper = Math.floor((bal * keeperBps) / 10_000);
    const dist = bal - keeper;
    const h1 = Math.floor((dist * 6000) / 10_000);
    const h2 = Math.floor((dist * 2500) / 10_000);
    const h3 = Math.floor((dist * 1500) / 10_000);
    const rem = dist - (h1 + h2 + h3);
    return { keeper, h1: h1 + rem, h2, h3 };
  };

  const handleTriggerGrace = () => {
    if (status !== 'SILENT') return;
    setGraceStartDay(dayNow);
    setAlertFired(true);
    pushLog({
      day: dayNow,
      actor: 'vigil-keeper',
      event: 'VaultGraceStarted + Anti-Theft Alert',
      detail: `Opened ${graceDays}d public GRACE window (Day ${dayNow + graceDays}) & fired Discord/Telegram alert to owner`,
      tone: 'red',
    });
  };

  const handleCheckIn = () => {
    if (settled) return;
    const wasGrace = graceStartDay !== null;
    setLastCheckInDay(dayNow);
    setGraceStartDay(null);
    setGuardianUsed(false);
    setAlertFired(false);
    pushLog({
      day: dayNow,
      actor: 'Owner',
      event: wasGrace ? 'CheckInAll (VETOED GRACE)' : 'CheckInAll',
      detail: wasGrace
        ? `Owner proved life! Grace aborted across all active vaults; next deadline Day ${dayNow + heartbeatDays}`
        : `Refreshed all active vaults in 1 tx; next deadline Day ${dayNow + heartbeatDays}`,
      tone: 'emerald',
    });
  };

  const handleGuardianExtend = () => {
    if (status !== 'GRACE' || guardianUsed || graceStartDay === null) return;
    setGuardianUsed(true);
    pushLog({
      day: dayNow,
      actor: 'Guardian',
      event: 'VaultGuardianExtended',
      detail: `Grace doubled ${graceDays}d → ${graceDays * 2}d (deadline Day ${graceStartDay + graceDays * 2}) — zero fund access`,
      tone: 'amber',
    });
  };

  const handleExecute = () => {
    if (status !== 'EXECUTABLE') return;
    const gnotPlan = splitDustFree(balanceUgnot);
    const usdgPlan = splitDustFree(balanceUsdg);
    setPayouts({ gnot: gnotPlan, usdg: usdgPlan });
    setBalanceUgnot(0);
    setBalanceUsdg(0);
    setSettled(true);
    setAlertFired(false);
    if (treasuryOwner.startsWith('Founder')) {
      setTreasuryOwner('Backup Multisig (g1backup...)');
      setHandoverCount((c) => c + 1);
    }
    pushLog({
      day: dayNow,
      actor: 'vigil-keeper',
      event: 'VaultExecuted + VaultGRC20Settled + AdminHandedOver',
      detail: `Settled 15 GNOT + 10.000001 USDG (0 dust) | Keeper earned 1% bounty | Treasury admin handed to Backup`,
      tone: 'purple',
    });
  };

  const handleSplitShards = async () => {
    setCryptoError('');
    setRecoveredSecret('');
    try {
      const rawShares = splitSecret(noteInput, 2, 3);
      const heirSpecs = [
        { id: 1, label: 'Heir #1 (60%)', pass: 'heir1-lantern-key' },
        { id: 2, label: 'Heir #2 (25%)', pass: 'heir2-lantern-key' },
        { id: 3, label: 'Heir #3 (15%)', pass: 'heir3-lantern-key' },
      ];
      const sealed: StoredShard[] = [];
      for (let i = 0; i < 3; i++) {
        const encoded = encodeShare(rawShares[i]);
        const cipher = await encryptCapsule(encoded, heirSpecs[i].pass);
        sealed.push({
          id: heirSpecs[i].id,
          heirLabel: heirSpecs[i].label,
          passphrase: heirSpecs[i].pass,
          cipher,
          bytes: cipher.length,
          purged: false,
        });
      }
      setShards(sealed);
      setSelectedShardIds([1, 2]);
      pushLog({
        day: dayNow,
        actor: 'Owner',
        event: 'SetHeirShard (2-of-3 GF256)',
        detail: `Split recovery secret into 3 GF(256) Shamir shards & sealed each with AES-256-GCM (${sealed.reduce((a, b) => a + b.bytes, 0)} B total)`,
        tone: 'amber',
      });
    } catch (e) {
      setCryptoError((e as Error).message);
    }
  };

  const toggleShardSelection = (id: number) => {
    setRecoveredSecret('');
    setCryptoError('');
    setSelectedShardIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleReconstructShards = async () => {
    setCryptoError('');
    setRecoveredSecret('');
    const chosen = shards.filter((s) => selectedShardIds.includes(s.id) && !s.purged);
    if (chosen.length < 2) {
      setCryptoError('Cryptographic threshold not met: select at least 2 of 3 unpurged heir shards.');
      return;
    }
    try {
      const decoded = [];
      for (const s of chosen) {
        const encodedShare = await decryptCapsule(s.cipher, s.passphrase);
        decoded.push(decodeShare(encodedShare));
      }
      const plain = combineShares(decoded);
      setRecoveredSecret(plain);
      pushLog({
        day: dayNow,
        actor: `Quorum (${chosen.map((c) => `#${c.id}`).join('+')})`,
        event: 'GF256 Lagrange Reconstruction',
        detail: `Combined ${chosen.length}-of-3 decrypted Shamir shards locally in browser — secret recovered`,
        tone: 'emerald',
      });
    } catch (e) {
      setCryptoError((e as Error).message);
    }
  };

  const handlePurgeShard = (id: number) => {
    if (!settled) return;
    const target = shards.find((s) => s.id === id);
    if (!target || target.purged) return;
    const refund = estimateStorageDepositUgnot(target.bytes);
    setShards((prev) => prev.map((s) => (s.id === id ? { ...s, purged: true } : s)));
    pushLog({
      day: dayNow,
      actor: target.heirLabel,
      event: 'VaultShardPurged (Storage Refund)',
      detail: `Deleted ${target.bytes} B shard from on-chain AVL tree; GnoVM refunded ~${formatGnot(refund)} deposit to Heir #${id}`,
      tone: 'sky',
    });
  };

  const handleReset = () => {
    setBalanceUgnot(15_000_000);
    setBalanceUsdg(10_000_001);
    setDayNow(12);
    setLastCheckInDay(0);
    setGraceStartDay(null);
    setGuardianUsed(false);
    setSettled(false);
    setAlertFired(false);
    setPayouts(null);
    setShards([]);
    setRecoveredSecret('');
    setCryptoError('');
    setTreasuryOwner('Founder (g1founder...)');
    setHandoverCount(0);
    setLogs([
      {
        day: 0,
        actor: 'Owner',
        event: 'VaultCreated + DepositGRC20',
        detail: 'Locked 15 GNOT + 10.000001 USDG (GRC20) | 30d heartbeat / 7d grace | Heirs: 60% / 25% / 15%',
        tone: 'emerald',
      },
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="vigil-glass rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="flex flex-wrap items-center justify-between gap-4 relative">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-amber-300">
                <Zap className="h-3.5 w-3.5" />
                60-SECOND ZERO-WALLET SANDBOX
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
                <Layers className="h-3.5 w-3.5" />
                v3: GNOT + GRC20 + GF(256) Shamir
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Time-Travel Through Vigil&apos;s Complete Continuity Protocol
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Split real <code className="text-amber-300">2-of-3 GF(256)</code> Shamir shards, scrub the chain clock past Day 30 to fire{' '}
              <code className="text-red-300">GRACE</code> alerts, veto with <code className="text-emerald-300">CheckInAll</code>, or settle{' '}
              <strong>native GNOT + GRC20</strong> with 0 dust and automatic cross-realm admin handover.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-amber-500/50 hover:text-white transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Simulation
          </button>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Vault Ring + Multi-Asset Balances + Clock + Controls */}
        <div className="lg:col-span-7 vigil-glass rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <HeartbeatRing status={status} pct={pct} subtitle={subtitle} size={160} />
            <div className="flex-1 w-full space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
                  Vigil v3 Multi-Asset Vault #1
                </span>
                <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                  Zero-Admin Custody
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">Family Emergency &amp; DAO Treasury Vault</h3>

              {/* Multi-Asset Balance Strip (GNOT + GRC20 USDG) */}
              <div className="grid grid-cols-2 gap-2.5 font-mono">
                <div className="rounded-xl bg-slate-950/85 border border-amber-500/25 p-3">
                  <div className="text-[10px] uppercase text-slate-400">Native Asset</div>
                  <div className="text-base font-bold text-amber-300 mt-0.5">{formatGnot(balanceUgnot)}</div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-sky-500/25 p-3">
                  <div className="text-[10px] uppercase text-slate-400">GRC20 Token (USDG)</div>
                  <div className="text-base font-bold text-sky-300 mt-0.5">
                    {(balanceUsdg / 1_000_000).toFixed(6)} USDG
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-2">
                  <div className="text-slate-400 text-[10px]">Heartbeat</div>
                  <div className="text-slate-100 font-semibold">{heartbeatDays} days</div>
                </div>
                <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-2">
                  <div className="text-slate-400 text-[10px]">Grace Window</div>
                  <div className="text-slate-100 font-semibold">
                    {effectiveGraceDays}d {guardianUsed ? '(2×)' : ''}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-2">
                  <div className="text-slate-400 text-[10px]">Keeper Bounty</div>
                  <div className="text-purple-300 font-semibold">1.00%</div>
                </div>
              </div>

              {/* Heirs bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span className="text-emerald-300">Heir #1 · 60%</span>
                  <span className="text-amber-300">Heir #2 · 25%</span>
                  <span className="text-sky-300">Heir #3 · 15%</span>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-800">
                  <div className="bg-emerald-500 w-[60%]" />
                  <div className="bg-amber-400 w-[25%]" />
                  <div className="bg-sky-400 w-[15%]" />
                </div>
              </div>
            </div>
          </div>

          {alertFired && status === 'GRACE' && (
            <div className="flex items-center gap-3 rounded-xl border border-red-500/45 bg-red-500/12 px-4 py-3 text-xs text-red-100">
              <BellRing className="h-4 w-4 text-red-400 shrink-0 animate-bounce" />
              <div>
                <strong className="text-red-300">ANTI-THEFT ALERT DISPATCHED:</strong> <code>vigil-keeper</code> detected{' '}
                <code>VaultGraceStarted</code> and pinged Owner Discord/Telegram. Click <strong>Veto Grace!</strong> to cancel instantly.
              </div>
            </div>
          )}

          {/* Time-Travel Slider */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Clock className="h-4 w-4 text-amber-400" />
                Chain Clock Time-Travel
              </div>
              <span className="font-mono text-sm font-bold text-amber-300">
                Day {dayNow} <span className="text-slate-500 font-normal">(Block ~{(dayNow * 43200).toLocaleString()})</span>
              </span>
            </div>
            <input
              type="range"
              min={lastCheckInDay}
              max={lastCheckInDay + 60}
              value={dayNow}
              onChange={(e) => setDayNow(Number(e.target.value))}
              className="vigil-slider w-full"
            />
            <div className="flex justify-between font-mono text-[11px] text-slate-400">
              <span>Day {lastCheckInDay} (Check-In)</span>
              <span>Day {heartbeatDeadlineDay} (Silent)</span>
              <span>
                {graceDeadlineDay !== null ? `Day ${graceDeadlineDay} (Executable)` : `Day ${lastCheckInDay + 60}`}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              onClick={handleCheckIn}
              disabled={settled}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 py-3 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <Flame className="h-4 w-4" />
              <span>{status === 'GRACE' ? 'Veto Grace!' : 'CheckInAll'}</span>
            </button>

            <button
              onClick={handleTriggerGrace}
              disabled={status !== 'SILENT'}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-red-500/45 bg-red-500/15 px-3 py-3 text-xs font-bold text-red-200 hover:bg-red-500/25 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Trigger Grace</span>
            </button>

            <button
              onClick={handleGuardianExtend}
              disabled={status !== 'GRACE' || guardianUsed}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Guardian 2×</span>
            </button>

            <button
              onClick={handleExecute}
              disabled={status !== 'EXECUTABLE'}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-purple-500/45 bg-purple-500/15 px-3 py-3 text-xs font-bold text-purple-200 hover:bg-purple-500/25 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <Coins className="h-4 w-4" />
              <span>Execute (+1%)</span>
            </button>
          </div>

          {/* Multi-Asset Zero-Dust Settlement Receipt */}
          {payouts && (
            <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 font-mono text-[11px] space-y-2">
              <div className="flex items-center justify-between font-bold text-sky-200">
                <span>MULTI-ASSET SETTLEMENT RECEIPT</span>
                <span className="text-emerald-300">0 ugnot / 0 USDG dust</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-200 border-t border-sky-500/20 pt-2">
                <div>
                  <div className="text-slate-400">Keeper (1%)</div>
                  <div className="text-purple-300">{formatGnot(payouts.gnot.keeper)}</div>
                  <div className="text-sky-300">{(payouts.usdg.keeper / 1e6).toFixed(6)} USDG</div>
                </div>
                <div>
                  <div className="text-slate-400">Heir #1 (60%)</div>
                  <div className="text-emerald-300">{formatGnot(payouts.gnot.h1)}</div>
                  <div className="text-sky-300">{(payouts.usdg.h1 / 1e6).toFixed(6)} USDG</div>
                </div>
                <div>
                  <div className="text-slate-400">Heir #2 (25%)</div>
                  <div className="text-amber-300">{formatGnot(payouts.gnot.h2)}</div>
                  <div className="text-sky-300">{(payouts.usdg.h2 / 1e6).toFixed(6)} USDG</div>
                </div>
                <div>
                  <div className="text-slate-400">Heir #3 (15%)</div>
                  <div className="text-sky-200">{formatGnot(payouts.gnot.h3)}</div>
                  <div className="text-sky-300">{(payouts.usdg.h3 / 1e6).toFixed(6)} USDG</div>
                </div>
              </div>
            </div>
          )}

          {/* Immortal Realm Cross-Realm Succession Card */}
          <div
            className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 transition ${
              handoverCount > 0
                ? 'border-purple-500/50 bg-purple-500/12'
                : 'border-slate-800 bg-slate-950/70'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-500/15 p-2 text-amber-300">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-mono text-slate-400">
                  p/vigil/pulse.HeartbeatOwner — r/.../treasury/v1 Admin Guard
                </div>
                <div className="text-sm font-bold text-white">
                  Active Realm Admin:{' '}
                  <span className={`font-mono ${handoverCount > 0 ? 'text-purple-300' : 'text-emerald-300'}`}>
                    {treasuryOwner}
                  </span>
                </div>
              </div>
            </div>
            <span className="font-mono text-xs rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-slate-200">
              Handovers: {handoverCount}
            </span>
          </div>
        </div>

        {/* Right: Real GF(256) Shamir 2-of-3 Threshold Workshop + Live Events */}
        <div className="lg:col-span-5 space-y-5">
          <div className="vigil-glass rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <KeyRound className="h-4 w-4 text-amber-400" />
                GF(256) Shamir 2-of-3 Threshold Shards
              </div>
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                AES-256-GCM
              </span>
            </div>

            <div className="space-y-2.5">
              <label className="text-xs text-slate-400">
                Master Recovery Dossier (split in browser via GF(256) polynomial 0x11B)
              </label>
              <textarea
                rows={2}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
              <button
                onClick={handleSplitShards}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition cursor-pointer vigil-lantern-glow"
              >
                <Lock className="h-3.5 w-3.5" />
                Split &amp; Seal 2-of-3 Shards Locally
              </button>
            </div>

            {shards.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                  <span>Select any 2-of-3 heirs to reconstruct:</span>
                  <span className="text-emerald-300">
                    {selectedShardIds.filter((id) => !shards.find((s) => s.id === id)?.purged).length}/2 quorum
                  </span>
                </div>
                <div className="space-y-2">
                  {shards.map((s) => {
                    const checked = selectedShardIds.includes(s.id) && !s.purged;
                    return (
                      <div
                        key={s.id}
                        className={`rounded-xl border p-2.5 transition ${
                          s.purged
                            ? 'border-sky-500/30 bg-sky-500/5 opacity-75'
                            : checked
                            ? 'border-emerald-500/50 bg-emerald-500/10'
                            : 'border-slate-800 bg-slate-950/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={s.purged}
                            onClick={() => toggleShardSelection(s.id)}
                            className="flex items-center gap-2 text-left cursor-pointer disabled:cursor-not-allowed"
                          >
                            <CheckCircle2
                              className={`h-4 w-4 ${
                                s.purged ? 'text-sky-400' : checked ? 'text-emerald-400' : 'text-slate-600'
                              }`}
                            />
                            <span className="font-mono text-xs font-semibold text-white">
                              Shard #{s.id} · {s.heirLabel}
                            </span>
                          </button>
                          <div className="flex items-center gap-2 font-mono text-[10px]">
                            <span className="text-slate-400">{s.bytes} B</span>
                            {settled && !s.purged && (
                              <button
                                onClick={() => handlePurgeShard(s.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-sky-500/45 bg-sky-500/15 px-2 py-0.5 text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" /> PurgeShard
                              </button>
                            )}
                            {s.purged && <span className="text-sky-300 font-semibold">REFUNDED</span>}
                          </div>
                        </div>
                        <div className="mt-1 truncate font-mono text-[10px] text-slate-500">
                          {s.purged ? '[PURGED — STORAGE DEPOSIT REFUNDED TO HEIR]' : s.cipher}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={handleReconstructShards}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 transition cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  Combine Selected Shards (GF256 Lagrange)
                </button>

                {recoveredSecret && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                    <div className="font-mono text-[10px] font-bold text-emerald-400 mb-1">
                      RECONSTRUCTED BY 2-OF-3 QUORUM IN BROWSER:
                    </div>
                    {recoveredSecret}
                  </div>
                )}
              </div>
            )}

            {cryptoError && <div className="text-xs text-red-400 font-mono">{cryptoError}</div>}
          </div>

          {/* Live On-Chain Event Feed */}
          <div className="vigil-glass rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
                On-Chain Event Stream (chain.Emit)
              </span>
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {logs.map((l, idx) => (
                <div key={idx} className="rounded-xl border border-slate-800/90 bg-slate-950/80 p-2.5 text-xs">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-amber-300">{l.event}</span>
                    <span className="text-[10px] text-slate-500">
                      Day {l.day} · {l.actor}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-300 leading-snug">{l.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
