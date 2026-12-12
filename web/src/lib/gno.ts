export type NetworkKey = 'mainnet' | 'onyx';

export interface NetworkConfig {
  key: NetworkKey;
  label: string;
  chainId: string;
  rpcUrl: string;
  fallbackRpcUrls: string[];
  gnowebUrl: string;
  deployer: string;
  vigilPkg: string;
  pulsePkg: string;
  shamirPkg: string;
  treasuryPkg: string;
}

// Updated automatically by scripts/set-namespace.ps1 after deployment.
export const DEPLOYER_ADDR = 'g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr';

export const NETWORKS: Record<NetworkKey, NetworkConfig> = {
  mainnet: {
    key: 'mainnet',
    label: 'Gno.land Mainnet',
    chainId: 'gnoland-1',
    rpcUrl: 'https://rpc.gno.land',
    fallbackRpcUrls: [],
    gnowebUrl: 'https://gno.land',
    deployer: DEPLOYER_ADDR,
    vigilPkg: `gno.land/r/${DEPLOYER_ADDR}/vigil/v3`,
    pulsePkg: `gno.land/p/${DEPLOYER_ADDR}/vigil/pulse`,
    shamirPkg: `gno.land/p/${DEPLOYER_ADDR}/vigil/shamir`,
    treasuryPkg: `gno.land/r/${DEPLOYER_ADDR}/treasury/v1`,
  },
  onyx: {
    key: 'onyx',
    label: 'Onyx Testnet',
    chainId: 'onyx-1',
    rpcUrl: 'https://gno.rpc.testnet.cumulo.me',
    fallbackRpcUrls: [
      'https://gnoland-testnet-rpc.itrocket.net',
      'https://rpc.onyx.testnets.gno.land',
    ],
    gnowebUrl: 'https://onyx.testnets.gno.land',
    deployer: DEPLOYER_ADDR,
    vigilPkg: `gno.land/r/${DEPLOYER_ADDR}/vigil/v3`,
    pulsePkg: `gno.land/p/${DEPLOYER_ADDR}/vigil/pulse`,
    shamirPkg: `gno.land/p/${DEPLOYER_ADDR}/vigil/shamir`,
    treasuryPkg: `gno.land/r/${DEPLOYER_ADDR}/treasury/v1`,
  },
};

export interface ProtocolStats {
  totalVaultsCreated: number;
  totalVaultsSettled: number;
  totalVaultsClosed: number;
  totalValueLockedUgnot: number;
  totalDistributedUgnot: number;
  totalKeeperPaidUgnot: number;
  totalCheckIns: number;
  totalVetoes: number;
  chainTimeUnix: number;
}

export interface HeirShare {
  addr: string;
  bps: number;
}

export interface VaultItem {
  id: number;
  title: string;
  status: 'ACTIVE' | 'SILENT' | 'GRACE' | 'EXECUTABLE' | 'SETTLED' | 'CANCELED';
  progressPct: number;
  remainingSec: number;
  owner: string;
  guardian: string;
  guardianUsed: boolean;
  balanceUgnot: number;
  totalDepositedUgnot: number;
  heartbeatSec: number;
  graceSec: number;
  effectiveGraceSec: number;
  keeperBps: number;
  createdAt: number;
  lastCheckIn: number;
  heartbeatDeadline: number;
  graceStartedAt: number;
  graceDeadline: number;
  graceTriggeredBy: string;
  settledAt: number;
  settledBy: string;
  keeperBountyPaidUgnot: number;
  hasCapsule: boolean;
  capsuleBytes: number;
  capsulePurged: boolean;
  capsule?: string;
  heirs: HeirShare[];
}

function toHex(str: string): string {
  const bytes = new TextEncoder().encode(str);
  return '0x' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function decodeBase64UTF8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// Parse a Gno qeval string result: `("..." string)` -> unescaped string.
function parseGnoStringEval(raw: string): string {
  const trimmed = raw.trim();
  const start = trimmed.indexOf('"');
  const end = trimmed.lastIndexOf('"');
  if (start === -1 || end <= start) return trimmed;
  return JSON.parse(trimmed.slice(start, end + 1));
}

async function fetchWithRpcFailover(net: NetworkConfig, pathAndQuery: string): Promise<Response> {
  const endpoints = [net.rpcUrl, ...net.fallbackRpcUrls];
  let lastErr: unknown;
  for (const base of endpoints) {
    try {
      const res = await fetch(`${base}${pathAndQuery}`);
      if (res.ok) return res;
      lastErr = new Error(`RPC ${base} returned HTTP ${res.status}`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('All RPC endpoints unreachable');
}

export async function queryEval(net: NetworkConfig, pkgPath: string, expr: string): Promise<string> {
  const data = `${pkgPath}.${expr}`;
  const res = await fetchWithRpcFailover(net, `/abci_query?path=%22vm/qeval%22&data=${toHex(data)}`);
  const body = await res.json();
  const resp = body?.result?.response;
  if (!resp) throw new Error('Invalid RPC response');
  if (resp.Error || resp.Log?.includes('not found') || resp.Log?.includes('not available') || !resp.Data) {
    throw new Error(resp.Log || 'Realm deployed — waiting for GPAS approval on this network');
  }
  const decoded = decodeBase64UTF8(resp.Data);
  return parseGnoStringEval(decoded);
}

export async function fetchChainStats(net: NetworkConfig): Promise<ProtocolStats> {
  const raw = await queryEval(net, net.vigilPkg, 'StatsJSON()');
  return JSON.parse(raw) as ProtocolStats;
}

export async function fetchVaultList(net: NetworkConfig): Promise<VaultItem[]> {
  const raw = await queryEval(net, net.vigilPkg, 'ListVaultsJSON(0, 25)');
  return JSON.parse(raw) as VaultItem[];
}

export async function fetchVaultDetail(net: NetworkConfig, id: number): Promise<VaultItem | null> {
  const raw = await queryEval(net, net.vigilPkg, `GetVaultJSON(${id})`);
  return JSON.parse(raw) as VaultItem | null;
}

export async function fetchRpcHeight(net: NetworkConfig): Promise<string> {
  const res = await fetchWithRpcFailover(net, '/status');
  const body = await res.json();
  return body?.result?.sync_info?.latest_block_height || '?';
}

export function formatGnot(ugnot: number): string {
  const val = ugnot / 1_000_000;
  if (Number.isInteger(val)) return `${val.toLocaleString()} GNOT`;
  return `${val.toLocaleString(undefined, { maximumFractionDigits: 4 })} GNOT`;
}

export function formatDuration(sec: number): string {
  if (sec <= 0) return '0s';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (d > 0) return h > 0 ? `${d}d ${h}h` : `${d}d`;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return s > 0 ? `${m}m ${s}s` : `${m}m`;
  return `${s}s`;
}

export function shortAddr(addr: string): string {
  if (!addr || addr.length <= 16) return addr || '—';
  return `${addr.slice(0, 10)}…${addr.slice(-6)}`;
}

// Adena Browser Wallet interface
interface AdenaProvider {
  AddEstablish: (siteName: string) => Promise<{ code: number; message: string }>;
  GetAccount: () => Promise<{ data?: { address?: string; chainId?: string; coins?: string } }>;
  DoContract: (req: {
    messages: Array<{
      type: string;
      value: {
        caller: string;
        send: string;
        pkg_path: string;
        func: string;
        args: string[];
      };
    }>;
    gasFee?: number;
    gasWanted?: number;
    memo?: string;
  }) => Promise<{ status: string; data?: { hash?: string }; message?: string }>;
}

declare global {
  interface Window {
    adena?: AdenaProvider;
  }
}

export async function connectAdena(): Promise<{ address: string; chainId: string }> {
  if (!window.adena) {
    throw new Error('Adena wallet extension not detected. Install Adena or use the gnokey v1.8.1 command below.');
  }
  await window.adena.AddEstablish('Vigil — Gno.land Dead-Man Switch');
  const acct = await window.adena.GetAccount();
  const address = acct?.data?.address;
  if (!address) throw new Error('Could not read Adena account address');
  return { address, chainId: acct?.data?.chainId || 'unknown' };
}

export async function callAdenaRealm(
  net: NetworkConfig,
  caller: string,
  func: string,
  args: string[],
  sendUgnot = 0,
): Promise<string> {
  if (!window.adena) throw new Error('Adena wallet not detected');
  const res = await window.adena.DoContract({
    messages: [
      {
        type: '/vm.m_call',
        value: {
          caller,
          send: sendUgnot > 0 ? `${sendUgnot}ugnot` : '',
          pkg_path: net.vigilPkg,
          func,
          args,
        },
      },
    ],
    gasFee: 1_000_000,
    gasWanted: 15_000_000,
    memo: `Vigil ${func}`,
  });
  if (res.status !== 'success') {
    throw new Error(res.message || 'Transaction rejected or failed');
  }
  return res.data?.hash || 'submitted';
}

export function buildGnokeyCallCmd(
  net: NetworkConfig,
  func: string,
  args: string[],
  sendUgnot = 0,
  keyName = 'mykey',
): string {
  const escapedArgs = args.map((a) => `-args "${a.replace(/"/g, '\\"')}"`).join(' \\\n  ');
  const sendFlag = sendUgnot > 0 ? `-send ${sendUgnot}ugnot \\\n  ` : '';
  return [
    `gnokey maketx call \\`,
    `  -pkgpath "${net.vigilPkg}" \\`,
    `  -func "${func}" \\`,
    escapedArgs ? `  ${escapedArgs} \\` : null,
    `  ${sendFlag}-gas-fee 1000000ugnot \\`,
    `  -gas-wanted 15000000 \\`,
    `  -max-deposit 1000000ugnot \\`,
    `  -broadcast \\`,
    `  -chainid "${net.chainId}" \\`,
    `  -remote "${net.rpcUrl}:443" \\`,
    `  ${keyName}`,
  ]
    .filter(Boolean)
    .join('\n');
}
