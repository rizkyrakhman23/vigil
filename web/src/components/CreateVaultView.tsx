import React, { useMemo, useState } from 'react';
import { Copy, Check, Lock, Send, Terminal } from 'lucide-react';
import { NetworkConfig, buildGnokeyCallCmd, callAdenaRealm, formatGnot } from '../lib/gno';
import { encryptCapsule, estimateStorageDepositUgnot } from '../lib/crypto';

interface CreateVaultViewProps {
  net: NetworkConfig;
  walletAddr: string | null;
}

export const CreateVaultView: React.FC<CreateVaultViewProps> = ({ net, walletAddr }) => {
  const [title, setTitle] = useState('Personal Continuity Vault');
  const [amountGnot, setAmountGnot] = useState('1');
  const [heirsSpec, setHeirsSpec] = useState('g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5:10000');
  const [guardian, setGuardian] = useState('');
  const [heartbeatSec, setHeartbeatSec] = useState('2592000'); // 30 days
  const [graceSec, setGraceSec] = useState('604800'); // 7 days
  const [keeperBps, setKeeperBps] = useState('100'); // 1%

  const [plainNote, setPlainNote] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [capsuleCipher, setCapsuleCipher] = useState('');

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cliMode, setCliMode] = useState<'CreateVault' | 'CheckInAll' | 'UpdateHeirs'>('CreateVault');

  const amountUgnot = Math.max(1, Math.round(Number(amountGnot || 0) * 1_000_000));

  const args = useMemo(
    () => [heirsSpec.trim(), guardian.trim(), heartbeatSec.trim(), graceSec.trim(), keeperBps.trim(), title.trim(), capsuleCipher.trim()],
    [heirsSpec, guardian, heartbeatSec, graceSec, keeperBps, title, capsuleCipher],
  );

  const gnokeyCmd = useMemo(() => {
    if (cliMode === 'CheckInAll') {
      return buildGnokeyCallCmd(net, 'CheckInAll', [], 0);
    }
    if (cliMode === 'UpdateHeirs') {
      return buildGnokeyCallCmd(net, 'UpdateHeirs', ['1', heirsSpec.trim()], 0);
    }
    return buildGnokeyCallCmd(net, 'CreateVault', args, amountUgnot);
  }, [net, cliMode, args, heirsSpec, amountUgnot]);

  const handleEncrypt = async () => {
    try {
      const cipher = await encryptCapsule(plainNote, passphrase);
      setCapsuleCipher(cipher);
      setStatusMsg(`Capsule encrypted locally (${cipher.length} bytes, est. deposit ~${formatGnot(estimateStorageDepositUgnot(cipher.length))}).`);
    } catch (e) {
      setStatusMsg(`Encryption error: ${(e as Error).message}`);
    }
  };

  const handleSubmitAdena = async () => {
    if (!walletAddr) {
      setStatusMsg('Connect Adena wallet in the top bar first, or copy the gnokey v1.8.1 CLI command.');
      return;
    }
    try {
      setStatusMsg('Requesting signature in Adena Wallet...');
      const hash = await callAdenaRealm(net, walletAddr, 'CreateVault', args, amountUgnot);
      setStatusMsg(`Vault created on ${net.chainId}! Tx hash: ${hash}`);
    } catch (e) {
      setStatusMsg(`Transaction failed: ${(e as Error).message}`);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(gnokeyCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Deploy a Personal Heartbeat Vault ({net.chainId})</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Vault Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Deposit (GNOT)</label>
            <input
              type="number"
              step="0.1"
              min="0.001"
              value={amountGnot}
              onChange={(e) => setAmountGnot(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-amber-300"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-slate-400">
            Heirs Specification (<code className="text-amber-300">g1addr1:6000,g1addr2:4000</code> — must sum to 10000 bps)
          </label>
          <input
            value={heirsSpec}
            onChange={(e) => setHeirsSpec(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Heartbeat (sec)</label>
            <input
              value={heartbeatSec}
              onChange={(e) => setHeartbeatSec(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Grace Window (sec)</label>
            <input
              value={graceSec}
              onChange={(e) => setGraceSec(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Keeper Bounty (0..500 bps)</label>
            <input
              value={keeperBps}
              onChange={(e) => setKeeperBps(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-slate-400">Optional Guardian Address (can extend GRACE 2× once)</label>
          <input
            value={guardian}
            onChange={(e) => setGuardian(e.target.value)}
            placeholder="Leave empty to disable"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
          />
        </div>

        {/* Optional client-side encrypted capsule */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
          <div className="text-xs font-semibold text-amber-300">Optional Client-Side AES-256-GCM Recovery Capsule</div>
          <textarea
            rows={2}
            value={plainNote}
            onChange={(e) => setPlainNote(e.target.value)}
            placeholder="Backup instructions for heirs (encrypted in browser before signing)"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Heir passphrase"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-white"
            />
            <button
              onClick={handleEncrypt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" /> Seal Capsule
            </button>
          </div>
          {capsuleCipher && (
            <div className="font-mono text-[10px] text-emerald-300 break-all">
              Sealed ({capsuleCipher.length} B): {capsuleCipher}
            </div>
          )}
        </div>

        <button
          onClick={handleSubmitAdena}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
        >
          <Send className="h-4 w-4" />
          Sign &amp; Create Vault via Adena Wallet
        </button>

        {statusMsg && (
          <div className="rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-amber-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Right: Exact gnokey v1.8.1 Command */}
      <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Terminal className="h-4 w-4 text-emerald-400" />
            Ready-to-Run gnokey v1.8.1 CLI
          </div>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div className="flex gap-1.5">
          {(['CreateVault', 'CheckInAll', 'UpdateHeirs'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setCliMode(m)}
              className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition cursor-pointer ${
                cliMode === m
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <pre className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-[11px] text-emerald-300 overflow-x-auto leading-relaxed">
          {gnokeyCmd}
        </pre>
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-300 space-y-2">
          <div className="font-semibold text-white">Why Vigil is Zero-Admin &amp; Non-Custodial</div>
          <ul className="list-disc pl-4 space-y-1 text-slate-400">
            <li>No deployer admin key can touch locked vault funds.</li>
            <li>Canonical Bech32 validation prevents permanent funds lock from uppercase typos.</li>
            <li>Two-stage silence + grace window guarantees an active owner can always veto with one <code className="text-emerald-300">CheckIn</code>.</li>
            <li>Deleting a recovery capsule after settlement refunds the storage deposit directly to the heir.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
