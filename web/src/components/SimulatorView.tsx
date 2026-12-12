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
} from 'lucide-react';
import { HeartbeatRing } from './HeartbeatRing';
import { decryptCapsule, encryptCapsule, estimateStorageDepositUgnot } from '../lib/crypto';
import { formatDuration, formatGnot } from '../lib/gno';

interface LogEntry {
  day: number;
  actor: string;
  event: string;
  detail: string;
  tone: 'emerald' | 'amber' | 'red' | 'purple' | 'sky';
}

const DAY_SEC = 86_400;

export const SimulatorView: React.FC = () => {
  // Vault simulation state (exact mirror of p/vigil/pulse.Switch)
  const heartbeatDays = 30;
  const graceDays = 7;
  const keeperBps = 100; // 1%
  const [balanceUgnot, setBalanceUgnot] = useState(15_000_000); // 15 GNOT
  const [dayNow, setDayNow] = useState(12);
  const [lastCheckInDay, setLastCheckInDay] = useState(0);
  const [graceStartDay, setGraceStartDay] = useState<number | null>(null);
  const [guardianUsed, setGuardianUsed] = useState(false);
  const [settled, setSettled] = useState(false);
  const [capsulePurged, setCapsulePurged] = useState(false);
  const [payouts, setPayouts] = useState<{ keeper: number; heir1: number; heir2: number; heir3: number } | null>(null);

  // Real browser AES-256-GCM capsule workshop
  const [noteInput, setNoteInput] = useState(
    'Hardware wallet backup located in BCA safe-deposit box #412. Notary contact: +62-812-0000-1234.',
  );
  const [passphrase, setPassphrase] = useState('lantern-2026');
  const [encryptedPayload, setEncryptedPayload] = useState<string>('');
  const [decryptPass, setDecryptPass] = useState('lantern-2026');
  const [decryptedNote, setDecryptedNote] = useState<string>('');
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
      event: 'VaultCreated',
      detail: 'Locked 15 GNOT | 30d heartbeat / 7d grace | Heirs: 60% / 25% / 15% | Keeper: 1%',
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
      return { pct: 0, subtitle: 'Silent — anyone can trigger Grace' };
    }
    if (status === 'GRACE' && graceDeadlineDay !== null) {
      const rem = Math.max(0, graceDeadlineDay - dayNow);
      return {
        pct: Math.round((rem / effectiveGraceDays) * 100),
        subtitle: `${formatDuration(rem * DAY_SEC)} grace challenge left`,
      };
    }
    if (status === 'EXECUTABLE') {
      return { pct: 0, subtitle: 'Grace expired — ready for Execute()' };
    }
    return { pct: 100, subtitle: 'Distributed dust-free on-chain' };
  }, [status, heartbeatDeadlineDay, dayNow, graceDeadlineDay, effectiveGraceDays]);

  const pushLog = (entry: LogEntry) => setLogs((prev) => [entry, ...prev].slice(0, 12));

  const handleTriggerGrace = () => {
    if (status !== 'SILENT') return;
    setGraceStartDay(dayNow);
    pushLog({
      day: dayNow,
      actor: 'Keeper',
      event: 'VaultGraceStarted',
      detail: `Opened ${graceDays}d public challenge window (deadline Day ${dayNow + graceDays})`,
      tone: 'red',
    });
  };

  const handleCheckIn = () => {
    if (settled) return;
    const wasGrace = graceStartDay !== null;
    setLastCheckInDay(dayNow);
    setGraceStartDay(null);
    setGuardianUsed(false);
    pushLog({
      day: dayNow,
      actor: 'Owner',
      event: wasGrace ? 'VaultCheckIn (VETOED GRACE)' : 'VaultCheckIn',
      detail: wasGrace
        ? `Owner proved life! Grace window aborted; next deadline Day ${dayNow + heartbeatDays}`
        : `Heartbeat reset; next deadline Day ${dayNow + heartbeatDays}`,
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
      detail: `Grace doubled from ${graceDays}d to ${graceDays * 2}d (new deadline Day ${graceStartDay + graceDays * 2})`,
      tone: 'amber',
    });
  };

  const handleExecute = () => {
    if (status !== 'EXECUTABLE') return;
    const keeperAmt = Math.floor((balanceUgnot * keeperBps) / 10_000);
    const dist = balanceUgnot - keeperAmt;
    const h1 = Math.floor((dist * 6000) / 10_000);
    const h2 = Math.floor((dist * 2500) / 10_000);
    const h3 = Math.floor((dist * 1500) / 10_000);
    const rem = dist - (h1 + h2 + h3);
    const plan = { keeper: keeperAmt, heir1: h1 + rem, heir2: h2, heir3: h3 };
    setPayouts(plan);
    setBalanceUgnot(0);
    setSettled(true);
    if (treasuryOwner.startsWith('Founder')) {
      setTreasuryOwner('Backup Multisig (g1backup...)');
      setHandoverCount((c) => c + 1);
    }
    pushLog({
      day: dayNow,
      actor: 'Keeper',
      event: 'VaultExecuted + AdminHandedOver',
      detail: `Paid keeper ${formatGnot(plan.keeper)} | Heirs split ${formatGnot(dist)} (0 ugnot dust) | Realm admin handed to Backup`,
      tone: 'purple',
    });
  };

  const handlePurgeCapsule = () => {
    if (!settled || !encryptedPayload || capsulePurged) return;
    const refund = estimateStorageDepositUgnot(encryptedPayload.length);
    setCapsulePurged(true);
    pushLog({
      day: dayNow,
      actor: 'Heir #1',
      event: 'VaultCapsulePurged',
      detail: `Deleted ${encryptedPayload.length} bytes on-chain; Gno VM refunded ~${formatGnot(refund)} storage deposit to heir`,
      tone: 'sky',
    });
  };

  const handleReset = () => {
    setBalanceUgnot(15_000_000);
    setDayNow(12);
    setLastCheckInDay(0);
    setGraceStartDay(null);
    setGuardianUsed(false);
    setSettled(false);
    setCapsulePurged(false);
    setPayouts(null);
    setTreasuryOwner('Founder (g1founder...)');
    setHandoverCount(0);
    setLogs([
      {
        day: 0,
        actor: 'Owner',
        event: 'VaultCreated',
        detail: 'Locked 15 GNOT | 30d heartbeat / 7d grace | Heirs: 60% / 25% / 15% | Keeper: 1%',
        tone: 'emerald',
      },
    ]);
  };

  const handleEncrypt = async () => {
    setCryptoError('');
    setDecryptedNote('');
    try {
      const out = await encryptCapsule(noteInput, passphrase);
      setEncryptedPayload(out);
      setCapsulePurged(false);
    } catch (e) {
      setCryptoError((e as Error).message);
    }
  };

  const handleDecrypt = async () => {
    setCryptoError('');
    try {
      const plain = await decryptCapsule(encryptedPayload, decryptPass);
      setDecryptedNote(plain);
    } catch (e) {
      setCryptoError((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-slate-900/90 to-emerald-500/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-300">
              <Zap className="h-3.5 w-3.5" />
              60-SECOND JUDGE SANDBOX — NO WALLET REQUIRED
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">
              Time-Travel Through a Real Vigil Dead-Man&apos;s Switch
            </h2>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              Scrub the chain clock past Day 30 to trigger <code className="text-red-300">GRACE</code>, test an{' '}
              <code className="text-emerald-300">Owner Check-In</code> veto, double grace with{' '}
              <code className="text-amber-300">GuardianExtend</code>, or execute as a permissionless keeper to collect the 1% bounty.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Simulation
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Heartbeat Ring + Time Slider + Controls */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <HeartbeatRing status={status} pct={pct} subtitle={subtitle} size={156} />
            <div className="flex-1 w-full space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Simulated Vault #1
                </span>
                <span className="font-mono text-sm font-semibold text-amber-300">
                  {formatGnot(balanceUgnot)} Locked
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white">Family Emergency &amp; Guild Recovery Vault</h3>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
                  <div className="text-slate-400">Heartbeat</div>
                  <div className="text-slate-100 font-semibold mt-0.5">{heartbeatDays} days</div>
                </div>
                <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
                  <div className="text-slate-400">Grace Window</div>
                  <div className="text-slate-100 font-semibold mt-0.5">
                    {effectiveGraceDays} days {guardianUsed ? '(2×)' : ''}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-2.5">
                  <div className="text-slate-400">Keeper Bounty</div>
                  <div className="text-purple-300 font-semibold mt-0.5">1.00%</div>
                </div>
              </div>
              {/* Heirs bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>Heir 1 (60%)</span>
                  <span>Heir 2 (25%)</span>
                  <span>Heir 3 (15%)</span>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-800">
                  <div className="bg-emerald-500 w-[60%]" />
                  <div className="bg-amber-400 w-[25%]" />
                  <div className="bg-sky-400 w-[15%]" />
                </div>
              </div>
            </div>
          </div>

          {/* Time-Travel Slider */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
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

          {/* Interactive Action Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              onClick={handleCheckIn}
              disabled={settled}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <Flame className="h-4 w-4" />
              <span>{status === 'GRACE' ? 'Veto Grace!' : 'Owner CheckIn'}</span>
            </button>

            <button
              onClick={handleTriggerGrace}
              disabled={status !== 'SILENT'}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-3 text-xs font-semibold text-red-200 hover:bg-red-500/25 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Trigger Grace</span>
            </button>

            <button
              onClick={handleGuardianExtend}
              disabled={status !== 'GRACE' || guardianUsed}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Guardian 2×</span>
            </button>

            <button
              onClick={handleExecute}
              disabled={status !== 'EXECUTABLE'}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-purple-500/40 bg-purple-500/15 px-3 py-3 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <Coins className="h-4 w-4" />
              <span>Execute (+1%)</span>
            </button>
          </div>

          {payouts && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-4 font-mono text-xs space-y-1.5">
              <div className="font-semibold text-sky-200">SETTLEMENT RECEIPT (0 ugnot dust invariant verified)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-slate-200">
                <div>Keeper: <span className="text-purple-300">{formatGnot(payouts.keeper)}</span></div>
                <div>Heir 1: <span className="text-emerald-300">{formatGnot(payouts.heir1)}</span></div>
                <div>Heir 2: <span className="text-amber-300">{formatGnot(payouts.heir2)}</span></div>
                <div>Heir 3: <span className="text-sky-300">{formatGnot(payouts.heir3)}</span></div>
              </div>
            </div>
          )}

          {/* Immortal Realm Cross-Realm Succession Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-500/15 p-2 text-amber-300">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-mono text-slate-400">
                  p/vigil/pulse.HeartbeatOwner — Cross-Realm Admin Succession
                </div>
                <div className="text-sm font-semibold text-white">
                  Active Realm Admin: <span className="font-mono text-emerald-300">{treasuryOwner}</span>
                </div>
              </div>
            </div>
            <span className="font-mono text-xs rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300">
              Handovers: {handoverCount}
            </span>
          </div>
        </div>

        {/* Right: Real Client-Side AES-256-GCM Capsule Workshop + Event Feed */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <KeyRound className="h-4 w-4 text-amber-400" />
                Live AES-256-GCM Recovery Capsule
              </div>
              <span className="font-mono text-[11px] text-slate-400">Browser WebCrypto</span>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-400">Secret Recovery Note (plaintext stays in browser)</label>
              <textarea
                rows={2}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Shared heir passphrase"
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                />
                <button
                  onClick={handleEncrypt}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Encrypt
                </button>
              </div>
            </div>

            {encryptedPayload && (
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-amber-300">
                    On-chain ciphertext ({encryptedPayload.length} B)
                  </span>
                  <span className="text-emerald-300">
                    Est. refundable deposit: ~{formatGnot(estimateStorageDepositUgnot(encryptedPayload.length))}
                  </span>
                </div>
                <div className="break-all font-mono text-[10px] text-slate-400 max-h-16 overflow-y-auto">
                  {capsulePurged ? '[PURGED FROM ON-CHAIN STORAGE — DEPOSIT REFUNDED TO HEIR]' : encryptedPayload}
                </div>

                {!capsulePurged && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={decryptPass}
                      onChange={(e) => setDecryptPass(e.target.value)}
                      placeholder="Heir passphrase"
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                    />
                    <button
                      onClick={handleDecrypt}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Decrypt
                    </button>
                    {settled && (
                      <button
                        onClick={handlePurgeCapsule}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Purge
                      </button>
                    )}
                  </div>
                )}

                {decryptedNote && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-100">
                    <div className="font-mono text-[10px] text-emerald-400 mb-0.5">DECRYPTED BY HEIR LOCALLY:</div>
                    {decryptedNote}
                  </div>
                )}
              </div>
            )}

            {cryptoError && <div className="text-xs text-red-400 font-mono">{cryptoError}</div>}
          </div>

          {/* Event Stream */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
              On-Chain Event Log (chain.Emit)
            </div>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {logs.map((l, idx) => (
                <div key={idx} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-xs">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-amber-300">{l.event}</span>
                    <span className="text-[11px] text-slate-500">Day {l.day} · {l.actor}</span>
                  </div>
                  <div className="mt-1 text-slate-300">{l.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
