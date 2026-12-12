import React, { useState } from 'react';
import { Flame, Compass, PlusCircle, Wallet, Play } from 'lucide-react';
import { NETWORKS, NetworkKey, connectAdena, shortAddr } from './lib/gno';
import { SimulatorView } from './components/SimulatorView';
import { ExplorerView } from './components/ExplorerView';
import { CreateVaultView } from './components/CreateVaultView';

type Tab = 'simulator' | 'explorer' | 'create';

export const App: React.FC = () => {
  const [tab, setTab] = useState<Tab>('simulator');
  const [netKey, setNetKey] = useState<NetworkKey>('onyx');
  const [walletAddr, setWalletAddr] = useState<string | null>(null);
  const [walletErr, setWalletErr] = useState<string | null>(null);

  const net = NETWORKS[netKey];

  const handleConnect = async () => {
    setWalletErr(null);
    try {
      const { address } = await connectAdena();
      setWalletAddr(address);
    } catch (e) {
      setWalletErr((e as Error).message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#080A0F]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Flame className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">Vigil</h1>
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  GNO.LAND
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Keep the lantern lit — Dead-Man&apos;s Switch &amp; Cross-Realm Succession
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Network switcher */}
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-0.5 text-xs font-mono">
              <button
                onClick={() => setNetKey('mainnet')}
                className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                  netKey === 'mainnet' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Mainnet
              </button>
              <button
                onClick={() => setNetKey('onyx')}
                className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                  netKey === 'onyx' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Onyx
              </button>
            </div>

            <button
              onClick={handleConnect}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-100 hover:border-amber-500/50 transition cursor-pointer"
            >
              <Wallet className="h-3.5 w-3.5 text-amber-400" />
              {walletAddr ? shortAddr(walletAddr) : 'Connect Adena'}
            </button>
          </div>
        </div>
      </header>

      {/* Nav Tabs */}
      <div className="max-w-6xl w-full mx-auto px-4 pt-6">
        {walletErr && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            {walletErr}
          </div>
        )}

        <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-1.5">
          <button
            onClick={() => setTab('simulator')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === 'simulator'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Play className="h-3.5 w-3.5" />
            60-Second Sandbox
          </button>
          <button
            onClick={() => setTab('explorer')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === 'explorer'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Live Chain Explorer
          </button>
          <button
            onClick={() => setTab('create')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === 'create'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Create Vault
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 py-6 flex-1">
        {tab === 'simulator' && <SimulatorView />}
        {tab === 'explorer' && <ExplorerView net={net} walletAddr={walletAddr} />}
        {tab === 'create' && <CreateVaultView net={net} walletAddr={walletAddr} />}
      </main>

      <footer className="border-t border-slate-800/70 py-5 text-center text-xs text-slate-500 font-mono">
        Vigil — Independent community project built for Gnome Tavern Hackathon · Zero-admin, immutable Gno.land realms
      </footer>
    </div>
  );
};

export default App;
