import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Unlock,
  Flame,
  ShieldAlert,
  Coins,
  Trash2,
} from 'lucide-react';
import {
  NetworkConfig,
  ProtocolStats,
  VaultItem,
  buildGnokeyCallCmd,
  callAdenaRealm,
  fetchChainStats,
  fetchRpcHeight,
  fetchVaultDetail,
  fetchVaultList,
  formatDuration,
  formatGnot,
  shortAddr,
} from '../lib/gno';
import { HeartbeatRing } from './HeartbeatRing';
import { decryptCapsule } from '../lib/crypto';

interface ExplorerViewProps {
  net: NetworkConfig;
  walletAddr: string | null;
}

export const ExplorerView: React.FC<ExplorerViewProps> = ({ net, walletAddr }) => {
  const [height, setHeight] = useState<string>('—');
  const [stats, setStats] = useState<ProtocolStats | null>(null);
  const [vaults, setVaults] = useState<VaultItem[]>([]);
  const [selected, setSelected] = useState<VaultItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [passphrase, setPassphrase] = useState('');
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const [decryptErr, setDecryptErr] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setErr(null);
    try {
      const h = await fetchRpcHeight(net);
      setHeight(h);
      const [s, list] = await Promise.all([fetchChainStats(net), fetchVaultList(net)]);
      setStats(s);
      setVaults(list);
      if (list.length > 0 && !selected) {
        const detail = await fetchVaultDetail(net, list[0].id);
        setSelected(detail);
      }
    } catch (e) {
      setErr((e as Error).message);
      setStats(null);
      setVaults([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelected(null);
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [net.key]);

  const handleSelectVault = async (id: number) => {
    setDecrypted(null);
    setDecryptErr(null);
    setActionMsg(null);
    try {
      const detail = await fetchVaultDetail(net, id);
      setSelected(detail);
    } catch (e) {
      setActionMsg(`Error loading vault #${id}: ${(e as Error).message}`);
    }
  };

  const handleAdenaAction = async (func: string, id?: number) => {
    if (!walletAddr) {
      setActionMsg('Connect Adena wallet in the top bar, or copy the gnokey command below.');
      return;
    }
    try {
      const fnArgs = id !== undefined ? [String(id)] : [];
      setActionMsg(`Broadcasting ${func}(${fnArgs.join(', ')}) via Adena...`);
      const hash = await callAdenaRealm(net, walletAddr, func, fnArgs);
      setActionMsg(`Success! Tx hash: ${hash}`);
      setTimeout(loadData, 2500);
    } catch (e) {
      setActionMsg(`Tx failed: ${(e as Error).message}`);
    }
  };

  const handleCopy = (label: string, cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(label);
    setTimeout(() => setCopiedCmd(null), 1800);
  };

  const handleDecrypt = async () => {
    if (!selected?.capsule) return;
    setDecryptErr(null);
    try {
      const plain = await decryptCapsule(selected.capsule, passphrase);
      setDecrypted(plain);
    } catch (e) {
      setDecryptErr((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live RPC Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{net.label} ({net.chainId})</span>
            <span>·</span>
            <span>Height #{Number(height) ? Number(height).toLocaleString() : height}</span>
          </div>
          <div className="mt-1 font-mono text-xs text-amber-300 break-all">{net.vigilPkg}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleAdenaAction('CheckInAll')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
          >
            <Flame className="h-3.5 w-3.5" /> CheckInAll (v3)
          </button>
          <a
            href={`${net.gnowebUrl}/${net.vigilPkg.replace(/^gno\.land\//, '')}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Open on gnoweb <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh RPC
          </button>
        </div>
      </div>

      {err && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 text-sm text-amber-100 space-y-2">
          <div className="font-semibold">Live RPC &amp; GPAS Status ({net.chainId}):</div>
          <div className="font-mono text-xs text-amber-200/90 break-all">{err}</div>
          <p className="text-xs text-slate-300">
            Packages deployed on <code>onyx-1</code> / <code>gnoland-1</code> wait in the automated GPAS typecheck oracle before <code>vm/qeval</code> becomes callable. Use the <strong>60-Second Sandbox</strong> tab to test the full state machine immediately with zero wallet setup.
          </p>
        </div>
      )}

      {/* Verified Deployment Receipts (always visible when no seeded vaults returned yet) */}
      {vaults.length === 0 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">Verified On-Chain Deployments</h3>
                <p className="text-xs text-slate-400">
                  Gno v1.8.1 packages &amp; realms deployed from canonical key <code className="text-amber-300">{net.deployer}</code>
                </p>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
                29/29 GnoVM + 5/5 Go Tests PASS
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Layer</th>
                    <th className="py-2 pr-4">Package / Realm Path</th>
                    <th className="py-2 pr-4">Onyx Block</th>
                    <th className="py-2 pr-4">Gas Used</th>
                    <th className="py-2">TX Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-slate-200">
                  <tr>
                    <td className="py-2.5 pr-4 text-emerald-300">Layer 1A (p/)</td>
                    <td className="py-2.5 pr-4">{net.pulsePkg}</td>
                    <td className="py-2.5 pr-4">1,804,692</td>
                    <td className="py-2.5 pr-4">42,248,587</td>
                    <td className="py-2.5 text-slate-400">gZRyEI+nCFR6…Un79IE=</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-emerald-300">Layer 1B (p/)</td>
                    <td className="py-2.5 pr-4">{net.shamirPkg}</td>
                    <td className="py-2.5 pr-4">1,809,728</td>
                    <td className="py-2.5 pr-4">15,081,940</td>
                    <td className="py-2.5 text-slate-300">33n75lzz139X…hDGQ2NU=</td>
                  </tr>
                  <tr className="bg-amber-500/5">
                    <td className="py-2.5 pr-4 text-amber-300 font-semibold">Layer 2A (r/ v3)</td>
                    <td className="py-2.5 pr-4 font-semibold">{net.vigilPkg}</td>
                    <td className="py-2.5 pr-4">1,809,730</td>
                    <td className="py-2.5 pr-4">83,803,601</td>
                    <td className="py-2.5 text-slate-300">ISpW/Hl6gimI…FnCpR2c=</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-sky-300">Layer 2B (r/)</td>
                    <td className="py-2.5 pr-4">{net.treasuryPkg}</td>
                    <td className="py-2.5 pr-4">1,804,704</td>
                    <td className="py-2.5 pr-4">13,554,783</td>
                    <td className="py-2.5 text-slate-400">sdUer9pk3i7m…7IX8SE=</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Autonomous Keeper Bot & MCP Server Quickstart */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">Autonomous Keeper &amp; Anti-Theft Daemon</span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">Go stdlib · 0 deps</span>
              </div>
              <p className="text-xs text-slate-400">
                Watches vaults with RPC failover, fires Discord/Telegram alerts on <code>GRACE</code>, verifies bounty profitability, and executes settlement automatically.
              </p>
              <pre className="rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-emerald-300 overflow-x-auto">{`go run ./cmd/vigil-keeper simulate -balance 10000001 -keeper-bps 100
go run ./cmd/vigil-keeper watch -network ${net.key} -dry-run=true -webhook https://...`}</pre>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">AI Agent MCP Server (JSON-RPC 2.0)</span>
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">5 MCP Tools</span>
              </div>
              <p className="text-xs text-slate-400">
                Connect Claude, Cursor, or Antigravity directly to Vigil via stdio: <code>vigil_get_stats</code>, <code>vigil_list_vaults</code>, <code>vigil_check_health</code>, <code>vigil_simulate_payout</code>, <code>vigil_build_gnokey_cmd</code>.
              </p>
              <pre className="rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-amber-200 overflow-x-auto">{`cd tools && go build -o bin/vigil-mcp ./cmd/vigil-mcp
# Add bin/vigil-mcp as a stdio MCP server in your AI client`}</pre>
            </div>
          </div>
        </div>
      )}

      {/* Protocol Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="text-xs font-mono text-slate-400">Total Value Locked</div>
            <div className="mt-1 text-lg font-bold text-amber-300 font-mono">
              {formatGnot(stats.totalValueLockedUgnot)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="text-xs font-mono text-slate-400">Vaults (Total / Settled)</div>
            <div className="mt-1 text-lg font-bold text-white font-mono">
              {stats.totalVaultsCreated} / {stats.totalVaultsSettled}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="text-xs font-mono text-slate-400">Owner Check-Ins (Vetoes)</div>
            <div className="mt-1 text-lg font-bold text-emerald-300 font-mono">
              {stats.totalCheckIns} ({stats.totalVetoes})
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4">
            <div className="text-xs font-mono text-slate-400">Keeper Bounties Paid</div>
            <div className="mt-1 text-lg font-bold text-purple-300 font-mono">
              {formatGnot(stats.totalKeeperPaidUgnot)}
            </div>
          </div>
        </div>
      )}

      {/* Vaults List + Detail */}
      {vaults.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-2.5">
            {vaults.map((v) => (
              <button
                key={v.id}
                onClick={() => handleSelectVault(v.id)}
                className={`w-full text-left rounded-xl border p-4 transition cursor-pointer ${
                  selected?.id === v.id
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-slate-400">Vault #{v.id}</span>
                  <span className="font-mono text-[11px] font-semibold text-amber-300">{v.status}</span>
                </div>
                <div className="mt-1 font-semibold text-white">{v.title}</div>
                <div className="mt-2 flex items-center justify-between font-mono text-xs text-slate-400">
                  <span>{formatGnot(v.balanceUgnot)}</span>
                  <span>{formatDuration(v.heartbeatSec)} / {formatDuration(v.effectiveGraceSec)}</span>
                </div>
              </button>
            ))}
          </div>

          {selected && (
            <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <HeartbeatRing
                  status={selected.status}
                  pct={selected.progressPct}
                  subtitle={
                    selected.remainingSec > 0
                      ? `${formatDuration(selected.remainingSec)} left`
                      : selected.status
                  }
                />
                <div className="flex-1 w-full space-y-2 text-xs font-mono">
                  <div className="text-lg font-sans font-bold text-white">
                    #{selected.id} — {selected.title}
                  </div>
                  <div className="text-slate-400">Owner: <span className="text-slate-200">{shortAddr(selected.owner)}</span></div>
                  <div className="text-slate-400">Guardian: <span className="text-slate-200">{shortAddr(selected.guardian)}</span></div>
                  <div className="text-slate-400">
                    Locked: <span className="text-amber-300 font-semibold">{formatGnot(selected.balanceUgnot)}</span>
                  </div>
                  <div className="text-slate-400">
                    Heirs:{' '}
                    {selected.heirs.map((h) => `${shortAddr(h.addr)} (${(h.bps / 100).toFixed(1)}%)`).join(', ')}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleAdenaAction('CheckIn', selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <Flame className="h-3.5 w-3.5" /> CheckIn
                </button>
                <button
                  onClick={() => handleAdenaAction('TriggerGrace', selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/25 cursor-pointer"
                >
                  <ShieldAlert className="h-3.5 w-3.5" /> TriggerGrace
                </button>
                <button
                  onClick={() => handleAdenaAction('Execute', selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-500/15 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 cursor-pointer"
                >
                  <Coins className="h-3.5 w-3.5" /> Execute
                </button>
                {selected.status === 'SETTLED' && selected.hasCapsule && (
                  <button
                    onClick={() => handleAdenaAction('PurgeCapsule', selected.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> PurgeCapsule
                  </button>
                )}
                <button
                  onClick={() => handleCopy('CheckIn', buildGnokeyCallCmd(net, 'CheckIn', [String(selected.id)]))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  {copiedCmd === 'CheckIn' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy gnokey
                </button>
              </div>

              {actionMsg && (
                <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-amber-200">
                  {actionMsg}
                </div>
              )}

              {/* Capsule Decrypt */}
              {selected.hasCapsule && selected.capsule && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5">
                  <div className="text-xs font-mono text-amber-300">
                    On-Chain Encrypted Recovery Capsule ({selected.capsuleBytes} bytes)
                  </div>
                  <div className="break-all font-mono text-[10px] text-slate-400">{selected.capsule}</div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={passphrase}
                      onChange={(e) => setPassphrase(e.target.value)}
                      placeholder="Enter heir passphrase to decrypt locally"
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-100"
                    />
                    <button
                      onClick={handleDecrypt}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      <Unlock className="h-3.5 w-3.5" /> Decrypt
                    </button>
                  </div>
                  {decrypted && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-100">
                      {decrypted}
                    </div>
                  )}
                  {decryptErr && <div className="font-mono text-xs text-red-400">{decryptErr}</div>}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
