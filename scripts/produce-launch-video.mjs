import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FFMPEG = 'C:\\Users\\rizkyrakhman\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe';
const ROOT = 'C:\\Users\\rizkyrakhman\\.gemini\\antigravity\\scratch\\vigil-gno';
const DIST_DIR = path.join(ROOT, 'web', 'dist');
const IMG_DIR = path.join(ROOT, 'docs', 'img');
const VOICE_MP3 = path.join(ROOT, 'docs', 'voiceover.mp3');
const OUT_MP4 = path.join(ROOT, 'docs', 'vigil-demo.mp4');
const CAPTURE_FPS = 12;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

// 1. Cinematic Animated Intro Scene (00:00 -> 00:17.5)
const INTRO_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;overflow:hidden;background:#04060b;color:#f8fafc;font-family:'Segoe UI',system-ui,sans-serif;position:relative}
  canvas{position:absolute;inset:0;width:1920px;height:1080px}
  .stage{position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:80px}
  .pill{font-family:Consolas,monospace;font-size:18px;letter-spacing:2.5px;color:#fcd34d;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.4);padding:10px 26px;border-radius:999px;margin-bottom:40px;opacity:0;transform:translateY(14px);transition:all .7s cubic-bezier(.16,1,.3,1)}
  .title{font-size:84px;font-weight:800;letter-spacing:-2.4px;line-height:1.08;max-width:1460px;opacity:0;transform:translateY(22px);transition:all .8s cubic-bezier(.16,1,.3,1)}
  .title span.red{color:#f87171}
  .title span.amber{color:#f59e0b}
  .sub{margin-top:30px;font-size:30px;color:#cbd5e1;max-width:1240px;line-height:1.5;opacity:0;transform:translateY(18px);transition:all .8s cubic-bezier(.16,1,.3,1)}
  .ring-wrap{margin-bottom:36px;position:relative;width:170px;height:170px;display:flex;align-items:center;justify-content:center;opacity:0;transform:scale(.82);transition:all .9s cubic-bezier(.16,1,.3,1)}
  .show{opacity:1!important;transform:none!important}
  .hide{opacity:0!important;transform:translateY(-18px)!important}
  .badge-row{margin-top:46px;display:flex;gap:18px;opacity:0;transform:translateY(16px);transition:all .8s cubic-bezier(.16,1,.3,1)}
  .b{font-family:Consolas,monospace;font-size:17px;padding:10px 20px;border-radius:12px;background:rgba(15,23,42,.85);border:1px solid rgba(71,85,105,.7);color:#e2e8f0}
  .b strong{color:#34d399}
</style></head><body>
<canvas id="bg" width="1920" height="1080"></canvas>
<div class="stage">
  <div id="p1" class="pill">GNO.LAND CONTINUITY PROTOCOL · GNOME TAVERN HACKATHON</div>
  <div id="ring" class="ring-wrap">
    <svg width="170" height="170" viewBox="0 0 170 170">
      <circle cx="85" cy="85" r="70" fill="none" stroke="rgba(245,158,11,0.16)" stroke-width="10"/>
      <circle id="arc" cx="85" cy="85" r="70" fill="none" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"
        stroke-dasharray="440" stroke-dashoffset="110" transform="rotate(-90 85 85)"/>
      <circle cx="85" cy="85" r="34" fill="rgba(245,158,11,0.14)"/>
      <path d="M85 60 C95 74 102 82 102 92 C102 102 94 110 85 110 C76 110 68 102 68 92 C68 82 75 74 85 60 Z" fill="#f59e0b"/>
      <path d="M85 78 C90 85 93 89 93 94 C93 99 89 103 85 103 C81 103 77 99 77 94 C77 89 80 85 85 78 Z" fill="#fef3c7"/>
    </svg>
  </div>
  <h1 id="h1" class="title">One lost private key doesn&apos;t just burn tokens — it <span class="red">permanently bricks immutable realms</span>.</h1>
  <p id="s1" class="sub">Zero-admin dead-man&apos;s switch, GF(256) Shamir threshold recovery, multi-asset GNOT + GRC20 vaults, and cross-realm admin succession.</p>
  <div id="badges" class="badge-row">
    <div class="b"><strong>30/30</strong> GnoVM v1.8.1 Tests</div>
    <div class="b"><strong>-2,592 B</strong> Measured Storage Refund</div>
    <div class="b"><strong>Zero-Dep Go</strong> Keeper + 5-Tool MCP</div>
    <div class="b"><strong>Onyx Live</strong> pulse · shamir · vigil/v3 · treasury</div>
  </div>
</div>
<script>
  const c = document.getElementById('bg'), ctx = c.getContext('2d');
  const pts = Array.from({length: 70}, (_, i) => ({
    x: (i * 197) % 1920, y: (i * 313) % 1080,
    vx: ((i % 7) - 3) * 0.25, vy: -0.25 - (i % 5) * 0.12,
    r: 1.5 + (i % 3) * 1.1, a: 0.25 + (i % 4) * 0.16
  }));
  window.setIntroTime = (t) => {
    ctx.clearRect(0, 0, 1920, 1080);
    const g = ctx.createRadialGradient(960, 440, 40, 960, 440, 760);
    g.addColorStop(0, t < 8.0 ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.22)');
    g.addColorStop(0.6, 'rgba(15,23,42,0.12)');
    g.addColorStop(1, 'rgba(4,6,11,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
    // Subtle grid
    ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.lineWidth = 1;
    for (let x = 0; x < 1920; x += 64) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,1080); ctx.stroke(); }
    for (let y = 0; y < 1080; y += 64) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(1920,y); ctx.stroke(); }
    for (const p of pts) {
      const x = (p.x + p.vx * t * 30 + 1920) % 1920;
      const y = (p.y + p.vy * t * 30 + 1080) % 1080;
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = t < 8.0 ? 'rgba(248,113,113,'+p.a+')' : 'rgba(251,191,36,'+p.a+')';
      ctx.fill();
    }
    const arc = document.getElementById('arc');
    if (arc) {
      const dash = 440 * (0.25 + 0.15 * Math.sin(t * 2.4));
      arc.setAttribute('stroke-dashoffset', String(dash));
    }
    document.getElementById('p1').classList.add('show');
    if (t >= 0.4) document.getElementById('h1').classList.add('show');
    if (t >= 8.1) {
      document.getElementById('ring').classList.add('show');
      document.getElementById('h1').innerHTML = 'Meet <span class="amber">Vigil</span> — Keep the Lantern Lit.';
      document.getElementById('s1').classList.add('show');
    }
    if (t >= 11.2) {
      document.getElementById('badges').classList.add('show');
    }
  };
  window.setIntroTime(0);
</script></body></html>`;

// 2. Animated 4-Layer Architecture Scene (00:17.5 -> 00:39.0)
const ARCH_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;overflow:hidden;background:#04060b;color:#f8fafc;font-family:'Segoe UI',system-ui,sans-serif;padding:72px 96px;display:flex;flex-direction:column;justify-content:space-between;position:relative}
  .bg-grid{position:absolute;inset:0;background-image:radial-gradient(rgba(148,163,184,.11) 1px,transparent 1px);background-size:32px 32px;pointer-events:none}
  .top{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:flex-end}
  .top h2{font-size:52px;font-weight:800;letter-spacing:-1.2px}
  .top h2 span{color:#f59e0b}
  .top p{font-family:Consolas,monospace;font-size:18px;color:#94a3b8;margin-top:8px}
  .status{font-family:Consolas,monospace;font-size:18px;padding:10px 22px;border-radius:999px;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.45);color:#6ee7b7}
  .layers{position:relative;z-index:2;display:grid;grid-template-columns:repeat(4,1fr);gap:28px;margin-top:24px}
  .card{background:linear-gradient(180deg,rgba(15,23,42,.88),rgba(8,12,22,.94));border:1.5px solid rgba(51,65,85,.7);border-radius:24px;padding:34px 28px;transition:all .45s cubic-bezier(.16,1,.3,1);opacity:.38;transform:translateY(16px) scale(.97)}
  .card.active{opacity:1;transform:translateY(0) scale(1.02);border-color:#f59e0b;box-shadow:0 0 42px -10px rgba(245,158,11,.55)}
  .card.done{opacity:.92;transform:none;border-color:rgba(52,211,153,.55)}
  .num{font-family:Consolas,monospace;font-size:15px;letter-spacing:1.5px;color:#f59e0b;margin-bottom:14px;text-transform:uppercase}
  .card h3{font-size:28px;font-weight:800;margin-bottom:10px;color:#fff}
  .pkg{font-family:Consolas,monospace;font-size:15px;color:#38bdf8;margin-bottom:18px;background:rgba(2,6,23,.8);padding:8px 12px;border-radius:10px;border:1px solid #1e293b}
  .card ul{list-style:none;display:flex;flex-direction:column;gap:12px;font-size:18px;color:#cbd5e1;line-height:1.4}
  .card li::before{content:'▸ ';color:#34d399;font-weight:700}
  .receipt{margin-top:22px;padding-top:14px;border-top:1px solid #1e293b;font-family:Consolas,monospace;font-size:14px;color:#94a3b8}
  .receipt strong{color:#fde68a}
  .flow{position:relative;z-index:2;height:76px;display:flex;align-items:center;justify-content:center}
</style></head><body>
<div class="bg-grid"></div>
<div class="top">
  <div>
    <h2><span>4 Battle-Tested Layers</span> — Engineered Native to Gno.land v1.8.1</h2>
    <p>Deployer: g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr · Pure Gno Packages + Stateful Realms + Zero-Dep Go</p>
  </div>
  <div class="status">ALL 4 LAYERS VERIFIED &amp; DEPLOYED ON ONYX</div>
</div>
<div class="layers">
  <div id="c1" class="card">
    <div class="num">Layer 1 · Pure Packages</div>
    <h3>pulse + shamir</h3>
    <div class="pkg">p/.../vigil/{pulse,shamir}</div>
    <ul>
      <li>2-stage heartbeat state machine &amp; zero-dust bps math</li>
      <li>Pure-Gno GF(256) Shamir Secret Sharing (0x11B)</li>
      <li>Drop-in HeartbeatOwner &amp; on-chain SVG rings</li>
    </ul>
    <div class="receipt">Onyx Blocks: <strong>1,804,692</strong> &amp; <strong>1,809,728</strong></div>
  </div>
  <div id="c2" class="card">
    <div class="num">Layer 2A · Vault Realm</div>
    <h3>Multi-Asset vigil/v3</h3>
    <div class="pkg">r/.../vigil/v3</div>
    <ul>
      <li>Locks native ugnot + canonical p/nt/grc20/v0 tokens</li>
      <li>Enforces grc20.IsCanonicalTeller capability guard</li>
      <li>Per-heir Shamir shards + PurgeShard refunds (-2,592 B)</li>
    </ul>
    <div class="receipt">Onyx Block: <strong>1,809,730</strong> · Gas 83.8M</div>
  </div>
  <div id="c3" class="card">
    <div class="num">Layer 2B · Consumer</div>
    <h3>Immortal Treasury</h3>
    <div class="pkg">r/.../treasury/v1</div>
    <ul>
      <li>Imports p/vigil/pulse.HeartbeatOwner directly</li>
      <li>Automatic admin handover after founder silence</li>
      <li>Proves immutable Gno realms never brick forever</li>
    </ul>
    <div class="receipt">Onyx Block: <strong>1,804,704</strong> · Gas 13.5M</div>
  </div>
  <div id="c4" class="card">
    <div class="num">Layer 3 · Go Tooling</div>
    <h3>Keeper Bot + MCP</h3>
    <div class="pkg">tools/cmd/{vigil-keeper,vigil-mcp}</div>
    <ul>
      <li>Pure Go stdlib (0 external dependencies)</li>
      <li>RPC failover + Discord/Telegram GRACE alerts</li>
      <li>5-tool JSON-RPC 2.0 MCP server for AI agents</li>
    </ul>
    <div class="receipt">Tests: <strong>30/30 GnoVM</strong> + <strong>5/5 Go</strong> PASS</div>
  </div>
</div>
<div class="flow">
  <svg width="1720" height="60" viewBox="0 0 1720 60">
    <line x1="80" y1="30" x2="1640" y2="30" stroke="rgba(148,163,184,0.22)" stroke-width="3" stroke-dasharray="10 8"/>
    <circle id="pkt1" cx="80" cy="30" r="8" fill="#f59e0b"/>
    <circle id="pkt2" cx="480" cy="30" r="6" fill="#34d399"/>
    <circle id="pkt3" cx="980" cy="30" r="6" fill="#38bdf8"/>
  </svg>
</div>
<script>
  window.setArchTime = (t) => {
    const cards = ['c1','c2','c3','c4'].map(id => document.getElementById(id));
    const activeIdx = t < 5.5 ? 0 : t < 11.0 ? 1 : t < 15.8 ? 2 : 3;
    cards.forEach((el, i) => {
      el.classList.remove('active','done');
      if (i === activeIdx) el.classList.add('active');
      else if (i < activeIdx) el.classList.add('done');
    });
    const x1 = 80 + ((t * 210) % 1560);
    const x2 = 80 + (((t * 210) + 520) % 1560);
    const x3 = 80 + (((t * 210) + 1040) % 1560);
    document.getElementById('pkt1').setAttribute('cx', String(x1));
    document.getElementById('pkt2').setAttribute('cx', String(x2));
    document.getElementById('pkt3').setAttribute('cx', String(x3));
  };
  window.setArchTime(0);
</script></body></html>`;

// 3. Real GnoVM Storage-Deposit Refund + Native gnoweb SVG Ring Proof (01:58 -> 02:09)
const GNOWEB_PROOF_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;overflow:hidden;background:#04060b;color:#f8fafc;font-family:'Segoe UI',system-ui,sans-serif;padding:56px 80px;display:flex;flex-direction:column;gap:26px}
  .hdr{display:flex;justify-content:space-between;align-items:center}
  .hdr h2{font-size:42px;font-weight:800}
  .hdr h2 span{color:#38bdf8}
  .pill{font-family:Consolas,monospace;font-size:18px;background:rgba(56,189,248,.14);border:1px solid rgba(56,189,248,.45);color:#7dd3fc;padding:10px 22px;border-radius:999px}
  .grid{display:grid;grid-template-columns:1.05fr 0.95fr;gap:28px;flex:1}
  .gnoweb{background:#0d1117;border:1px solid #30363d;border-radius:20px;overflow:hidden;display:flex;flex-direction:column}
  .chrome-bar{background:#161b22;border-bottom:1px solid #30363d;padding:14px 20px;display:flex;align-items:center;gap:14px;font-family:Consolas,monospace;font-size:15px;color:#8b949e}
  .url{background:#0d1117;border:1px solid #30363d;padding:6px 14px;border-radius:8px;color:#e6edf3;flex:1}
  .gbody{padding:26px 32px;display:flex;flex-direction:column;gap:18px;font-size:17px}
  .gbody h3{font-size:28px;color:#fff}
  .ring-row{display:flex;align-items:center;gap:26px;background:#161b22;border:1px solid #30363d;border-radius:16px;padding:18px 24px}
  table{width:100%;border-collapse:collapse;font-family:Consolas,monospace;font-size:15px}
  th,td{padding:10px 12px;border-bottom:1px solid #21262d;text-align:left}
  th{color:#8b949e}
  .ok{color:#34d399;font-weight:700}
  .sky{color:#38bdf8;font-weight:700}
  .am{color:#fcd34d;font-weight:700}
  .term{background:#0b1120;border:1px solid #1e293b;border-radius:20px;padding:28px;font-family:Consolas,monospace;font-size:17px;line-height:1.58;display:flex;flex-direction:column;gap:16px}
  .box{background:rgba(16,185,129,.12);border:1.5px solid rgba(16,185,129,.5);border-radius:16px;padding:22px;margin-top:auto}
  .big{font-size:44px;font-weight:800;color:#34d399;letter-spacing:-1px}
  pre{white-space:pre-wrap;font-family:inherit}
</style></head><body>
  <div class="hdr">
    <h2><span>Real GnoVM Storage-Deposit Refund</span> + Native gnoweb SVG Render</h2>
    <div class="pill">DIRECTLY MEASURED BY GNO v1.8.1 FILETEST</div>
  </div>
  <div class="grid">
    <div class="gnoweb">
      <div class="chrome-bar"><span>gnoweb</span><div class="url">gno.land/r/g17jy52z95…ayx8ymjr/vigil/v3:v/1</div></div>
      <div class="gbody">
        <h3>Vault #1 — 2-of-3 Shamir Threshold Vault</h3>
        <div class="ring-row">
          <svg width="118" height="118" viewBox="0 0 140 140">
            <circle cx="70" cy="70" r="56" fill="none" stroke="#1e293b" stroke-width="11"/>
            <circle cx="70" cy="70" r="56" fill="none" stroke="#38bdf8" stroke-width="11" stroke-dasharray="352" stroke-dashoffset="0"/>
            <text x="70" y="66" text-anchor="middle" fill="#38bdf8" font-family="Consolas" font-size="16" font-weight="700">SETTLED</text>
            <text x="70" y="86" text-anchor="middle" fill="#94a3b8" font-family="Consolas" font-size="11">100% Paid</text>
          </svg>
          <div>
            <div style="font-weight:700;font-size:20px;color:#fff">Native On-Chain SVG Ring (data:image/svg+xml;base64)</div>
            <div style="color:#94a3b8;font-size:15px;margin-top:6px">Zero-server gnoweb UI generated by <code>p/vigil/pulse.RenderRingDataURI</code></div>
            <div style="margin-top:10px;font-family:Consolas;font-size:14px;color:#7dd3fc">txlink: [Heir Purge My Shamir Shard] → PurgeShard(1)</div>
          </div>
        </div>
        <table>
          <thead><tr><th>Heir</th><th>Share</th><th>Multi-Asset Payout</th><th>Shamir Shard</th></tr></thead>
          <tbody>
            <tr><td>g1vfhky…03vdhu</td><td class="ok">40%</td><td>3.96 GNOT + 3.96 USDG</td><td class="sky">PURGED (-2,592 B)</td></tr>
            <tr><td>g1vdshy…2asz94</td><td class="am">35%</td><td>3.465 GNOT + 3.465 USDG</td><td>Stored (512 B)</td></tr>
            <tr><td>g1v3shv…el7d9l</td><td>25%</td><td>2.475 GNOT + 2.475 USDG</td><td class="sky">PURGED (-2,592 B)</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="term">
      <div style="color:#94a3b8;border-bottom:1px solid #1e293b;padding-bottom:12px">filetests/z_purge_shard_storage_refund_filetest.gno</div>
      <pre><span style="color:#38bdf8">$ gno test -p 1 -v ./gno/r/vigil</span>
=== RUN ./gno/r/vigil/z_purge_shard_storage_refund_filetest.gno
PURGED_SHARD_FOR_BOB_OK
<span class="ok">--- PASS:</span> z_purge_shard_storage_refund_filetest.gno
  gas:     <span class="am">79,053,279</span>
  storage: <span class="sky">gno.land/r/.../vigil/v3: -2592b</span>

// Emitted chain.Emit Event:
{
  "type": "<span class="ok">VaultShardPurged</span>",
  "attrs": [
    {"key": "id", "value": "1"},
    {"key": "heir", "value": "g1vfhkyh6l…03vdhu"},
    {"key": "freed_bytes", "value": "512"}
  ]
}</pre>
      <div class="box">
        <div style="font-size:14px;color:#a7f3d0;letter-spacing:1.2px">VERIFIED GNOVM STATE RECLAMATION PER HEIR</div>
        <div class="big">-2,592 Bytes Freed</div>
        <div style="font-size:16px;color:#d1fae5;margin-top:6px">≈ 259,200 ugnot (0.2592 GNOT) refunded directly to each heir on PurgeShard() — keeping validator state lean.</div>
      </div>
    </div>
  </div>
</body></html>`;

// 4. Verified Engineering Proof Card (02:09 -> 02:18)
const PROOF_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;background:#04060b;color:#e2e8f0;font-family:'Segoe UI',system-ui,sans-serif;padding:52px 76px;display:flex;flex-direction:column;gap:24px}
  .hdr{display:flex;justify-content:space-between;align-items:center}
  .hdr h2{font-size:40px;font-weight:800;color:#fff}
  .hdr h2 span{color:#f59e0b}
  .pill{font-family:Consolas,monospace;font-size:18px;background:rgba(16,185,129,.15);border:1px solid rgba(16,185,129,.45);color:#6ee7b7;padding:8px 20px;border-radius:999px}
  .cols{display:grid;grid-template-columns:1.06fr 0.94fr;gap:26px;flex:1}
  .term{background:#0b1120;border:1px solid #1e293b;border-radius:18px;padding:22px 26px;font-family:Consolas,monospace;font-size:16.5px;line-height:1.5;display:flex;flex-direction:column}
  .bar{display:flex;align-items:center;gap:10px;border-bottom:1px solid #1e293b;padding-bottom:12px;margin-bottom:14px;color:#94a3b8;font-size:15px}
  .dot{width:12px;height:12px;border-radius:50%;display:inline-block}
  .r{background:#ef4444}.y{background:#f59e0b}.g{background:#10b981}
  .cmd{color:#38bdf8;font-weight:700}.ok{color:#34d399;font-weight:700}.am{color:#fcd34d}.dim{color:#94a3b8}
  pre{white-space:pre-wrap;font-family:inherit}
</style></head><body>
  <div class="hdr">
    <h2><span>30/30 GnoVM v1.8.1 Tests</span> + Zero-Dependency Go Keeper &amp; MCP</h2>
    <div class="pill">GITHUB ACTIONS CI GREEN · MEASURED GAS BENCHMARKS</div>
  </div>
  <div class="cols">
    <div class="term">
      <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span>GnoVM v1.8.1 Measured Gas &amp; Storage Benchmarks</span></div>
      <pre><span class="cmd">$ gno test -p 1 -v ./gno/p/pulse ./gno/p/shamir ./gno/r/vigil ./gno/r/treasury</span>
<span class="ok">ok  ./gno/p/pulse    (9/9 PASS)</span>   Canonical Bech32 · Overflow · HeartbeatOwner
<span class="ok">ok  ./gno/p/shamir   (4/4 PASS)</span>   All 255 GF(256) Inverses · 2-of-3 · 5-of-8

<span class="ok">--- PASS:</span> TestMultiAssetGRC20DepositSettleZeroDust   <span class="dim">GAS: 117,765,477</span>
<span class="ok">--- PASS:</span> TestNonCanonicalGRC20TellerRejected        <span class="dim">GAS:  21,695,114</span>
<span class="ok">--- PASS:</span> TestPerHeirShamirShardsCombineAndPurge     <span class="dim">GAS: 114,428,605</span>
<span class="ok">--- PASS:</span> TestMaxEightHeirsOneUgnotDustEdgeCase      <span class="dim">GAS: 144,129,330</span>
<span class="ok">--- PASS:</span> z_purge_shard_storage_refund_filetest.gno  <span class="am">STORAGE: -2,592 B</span>
<span class="ok">ok  ./gno/r/vigil    (15/15 PASS — v3)</span>

<span class="ok">--- PASS:</span> TestTreasuryAdminSuccessionEndToEnd        <span class="dim">GAS:  37,891,906</span>
<span class="ok">ok  ./gno/r/treasury (2/2 PASS)</span></pre>
    </div>
    <div class="term">
      <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span>vigil-keeper + vigil-mcp (Pure Go Stdlib · 0 Deps)</span></div>
      <pre><span class="cmd">$ cd tools &amp;&amp; go test -v ./...</span>
<span class="ok">--- PASS:</span> TestMCPInitializeListAndTools  <span class="dim">(5 MCP tools JSON-RPC 2.0)</span>
<span class="ok">--- PASS:</span> TestSimulatePayoutZeroDust     <span class="dim">(0 ugnot dust verified)</span>
<span class="ok">--- PASS:</span> TestRPCFailoverSkips502Node    <span class="dim">(automatic validator failover)</span>
<span class="ok">ok  tools/cmd/vigil-mcp &amp; pkg/rpcclient (5/5 PASS)</span>

<span class="cmd">$ vigil-keeper status -network onyx</span>
  RPC Endpoint : <span class="ok">https://gno.rpc.testnet.cumulo.me</span>
  p/shamir     : <span class="am">Block #1,809,728 · Gas 15,081,940</span>
  r/vigil/v3   : <span class="am">Block #1,809,730 · Gas 83,803,601</span>

<span class="cmd">$ vigil-mcp (5 Native AI Agent Tools)</span>
  vigil_get_stats · vigil_list_vaults · vigil_check_health
  vigil_simulate_payout · vigil_build_gnokey_cmd</pre>
    </div>
  </div>
</body></html>`;

// 5. Closing Lantern Card (02:23 -> 02:29)
const CLOSING_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;overflow:hidden;background:radial-gradient(circle at 50% 42%,rgba(245,158,11,.24) 0%,#060911 52%,#03050a 100%);color:#f8fafc;font-family:'Segoe UI',system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
  h1{font-size:96px;font-weight:800;letter-spacing:-2.5px;margin-top:26px}
  h1 span{color:#f59e0b}
  p{font-size:32px;color:#cbd5e1;margin-top:16px}
  .links{margin-top:46px;display:flex;gap:24px;font-family:Consolas,monospace;font-size:21px}
  .links div{padding:14px 28px;border-radius:14px;background:rgba(15,23,42,.88);border:1px solid rgba(245,158,11,.4);color:#fde68a}
</style></head><body>
  <svg width="160" height="160" viewBox="0 0 170 170">
    <circle cx="85" cy="85" r="70" fill="none" stroke="rgba(245,158,11,0.22)" stroke-width="10"/>
    <circle cx="85" cy="85" r="70" fill="none" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/>
    <circle cx="85" cy="85" r="36" fill="rgba(245,158,11,0.18)"/>
    <path d="M85 58 C96 73 103 82 103 93 C103 103 95 111 85 111 C75 111 67 103 67 93 C67 82 74 73 85 58 Z" fill="#f59e0b"/>
    <path d="M85 77 C90 84 93 89 93 94 C93 99 89 103 85 103 C81 103 77 99 77 94 C77 89 80 84 85 77 Z" fill="#fef3c7"/>
  </svg>
  <h1><span>Vigil</span>. Keep the Lantern Lit.</h1>
  <p>Non-Custodial Dead-Man&apos;s Switch · GF(256) Shamir · Multi-Asset GRC20 · Cross-Realm Succession</p>
  <div class="links">
    <div>Live Sandbox: rizkyrakhman23.github.io/vigil</div>
    <div>GitHub: github.com/rizkyrakhman23/vigil</div>
  </div>
</body></html>`;

function startServer(port) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = (req.url || '/').split('?')[0];
      const routes = {
        '/__intro.html': INTRO_HTML,
        '/__arch.html': ARCH_HTML,
        '/__gnoweb.html': GNOWEB_PROOF_HTML,
        '/__proof.html': PROOF_HTML,
        '/__closing.html': CLOSING_HTML,
      };
      if (routes[p]) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(routes[p]);
        return;
      }
      let filePath = path.join(DIST_DIR, p === '/' ? 'index.html' : p);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    srv.listen(port, '127.0.0.1', () => resolve(srv));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error(`Timeout waiting for ${url}`);
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pending = new Map();
    this.ready = new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = rej;
    });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      }
    };
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalJS(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    return r?.result?.value;
  }
  async jpegFrame() {
    const { data } = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    return Buffer.from(data, 'base64');
  }
  async savePng(outPath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

async function run() {
  fs.mkdirSync(IMG_DIR, { recursive: true });
  const server = await startServer(4181);
  const userDataDir = path.join(ROOT, 'secrets', '.chrome-launch-profile');
  fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9231',
    '--window-size=1920,1080',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: 'ignore' });

  // Stream live JPEG frames directly to FFmpeg muxed with user's ElevenLabs voiceover!
  const ff = spawn(FFMPEG, [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(CAPTURE_FPS),
    '-i', 'pipe:0',
    '-i', VOICE_MP3,
    '-vf', 'scale=1920:1080,fps=30',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    '-movflags', '+faststart',
    OUT_MP4,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const ffDone = new Promise((res, rej) => {
    ff.on('exit', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`))));
  });

  let frameCount = 0;
  const writeFrame = async (buf) => {
    frameCount++;
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
  };

  try {
    await waitForHttp('http://127.0.0.1:9231/json/list');
    const targets = await (await fetch('http://127.0.0.1:9231/json/list')).json();
    const page = targets.find((t) => t.type === 'page') || targets[0];
    const cdp = new CDP(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });

    const holdFrames = async (sec, onStep = null) => {
      const total = Math.max(1, Math.round(sec * CAPTURE_FPS));
      if (!onStep) {
        const buf = await cdp.jpegFrame();
        for (let i = 0; i < total; i++) {
          await writeFrame(buf);
        }
        return;
      }
      for (let i = 0; i < total; i++) {
        await onStep(i / CAPTURE_FPS, i / Math.max(1, total - 1));
        const buf = await cdp.jpegFrame();
        await writeFrame(buf);
      }
    };

    // Helper: inject smooth glowing virtual cursor + subtle chapter lower-third pill into app
    const injectOverlay = async () => {
      await cdp.evalJS(`(() => {
        if (document.getElementById('v-cursor')) return;
        const cur = document.createElement('div');
        cur.id = 'v-cursor';
        cur.style.cssText = 'position:fixed;left:960px;top:540px;width:24px;height:24px;border-radius:50%;background:rgba(245,158,11,0.9);border:3px solid #fef3c7;box-shadow:0 0 22px rgba(245,158,11,0.95);pointer-events:none;z-index:99999;transform:translate(-50%,-50%);transition:transform 0.12s ease;';
        document.body.appendChild(cur);
        const cap = document.createElement('div');
        cap.id = 'v-cap';
        cap.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(4,6,11,0.88);border:1px solid rgba(245,158,11,0.4);color:#fde68a;font-family:Consolas,monospace;font-size:18px;font-weight:700;padding:9px 24px;border-radius:999px;z-index:99998;pointer-events:none;box-shadow:0 12px 30px rgba(0,0,0,0.6);white-space:nowrap;';
        document.body.appendChild(cap);
        window.__vPos = { x: 960, y: 540 };
        window.__setCap = (t) => { document.getElementById('v-cap').textContent = t; };
        window.__moveCur = (x, y) => {
          window.__vPos = { x, y };
          const c = document.getElementById('v-cursor');
          c.style.left = x + 'px'; c.style.top = y + 'px';
        };
        window.__clickFlash = () => {
          const c = document.getElementById('v-cursor');
          c.style.transform = 'translate(-50%,-50%) scale(1.6)';
          setTimeout(() => { c.style.transform = 'translate(-50%,-50%) scale(1)'; }, 180);
        };
      })()`);
    };

    const setCap = (text) => cdp.evalJS(`window.__setCap && window.__setCap(${JSON.stringify(text)})`);

    const glideToBtn = async (substr, sec = 0.7) => {
      const target = await cdp.evalJS(`(() => {
        const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.includes(${JSON.stringify(substr)}) && !x.disabled);
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, sx: window.__vPos?.x || 960, sy: window.__vPos?.y || 540 };
      })()`);
      if (!target) { await holdFrames(sec); return; }
      await holdFrames(sec, async (_, p) => {
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const x = target.sx + (target.x - target.sx) * ease;
        const y = target.sy + (target.y - target.sy) * ease;
        await cdp.evalJS(`window.__moveCur(${x.toFixed(1)}, ${y.toFixed(1)})`);
      });
      await cdp.evalJS(`(() => {
        window.__clickFlash();
        const b = Array.from(document.querySelectorAll('button')).find(x => x.innerText.includes(${JSON.stringify(substr)}) && !x.disabled);
        if (b) b.click();
      })()`);
      await holdFrames(0.35);
    };

    const scrubSlider = async (fromVal, toVal, sec = 2.0) => {
      const rect = await cdp.evalJS(`(() => {
        const el = document.querySelector('input[type="range"]');
        const r = el.getBoundingClientRect();
        return { left: r.left, width: r.width, y: r.top + r.height / 2, min: Number(el.min), max: Number(el.max) };
      })()`);
      await holdFrames(sec, async (_, p) => {
        const val = Math.round(fromVal + (toVal - fromVal) * p);
        const frac = (val - rect.min) / Math.max(1, rect.max - rect.min);
        const cx = rect.left + frac * rect.width;
        await cdp.evalJS(`(() => {
          window.__moveCur(${cx.toFixed(1)}, ${rect.y.toFixed(1)});
          const el = document.querySelector('input[type="range"]');
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(el, '${val}');
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        })()`);
      });
    };

    // === SCENE 1: 00:00.0 -> 00:17.5 (17.5s) Animated Lantern Intro ===
    console.log('Scene 1: Animated Intro (17.5s)...');
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4181/__intro.html' });
    await sleep(400);
    await holdFrames(17.5, async (t) => { await cdp.evalJS(`window.setIntroTime(${t.toFixed(3)})`); });

    // === SCENE 2: 00:17.5 -> 00:39.0 (21.5s) Animated 4-Layer Architecture ===
    console.log('Scene 2: Animated 4-Layer Architecture (21.5s)...');
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4181/__arch.html' });
    await sleep(300);
    await holdFrames(21.5, async (t) => { await cdp.evalJS(`window.setArchTime(${t.toFixed(3)})`); });

    // === SCENE 3: 00:39.0 -> 01:01.0 (22.0s) Live Sandbox + 2-of-3 GF(256) Shamir Split ===
    console.log('Scene 3: Live 60-Second Sandbox + GF(256) Shamir Split (22.0s)...');
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4181' });
    await sleep(1100);
    await injectOverlay();
    await setCap('60-Second Zero-Wallet Sandbox — 15 GNOT + 10.000001 USDG (GRC20)');
    await holdFrames(6.5);
    await setCap('GF(256) Shamir Secret Sharing — Splitting 2-of-3 Per-Heir AES-256-GCM Shards');
    await glideToBtn('Split & Seal 2-of-3', 1.1);
    await sleep(400);
    await cdp.savePng(path.join(IMG_DIR, 'sandbox-active.png'));
    await holdFrames(14.05);

    // === SCENE 4: 01:01.0 -> 01:17.0 (16.0s) Two-Stage Defense: Day 31 SILENT -> TriggerGrace -> Alert ===
    console.log('Scene 4: Two-Stage Defense + Anti-Theft Alert (16.0s)...');
    await setCap('Two-Stage Anti-Sweep Defense — Scrubbing Chain Clock to Day 31 (SILENT)');
    await holdFrames(4.0);
    await scrubSlider(12, 31, 3.2);
    await holdFrames(1.5);
    await setCap('Permissionless TriggerGrace() -> Public 7-Day GRACE + Discord/Telegram Alert');
    await glideToBtn('Trigger Grace', 1.0);
    await holdFrames(5.95);

    // === SCENE 5: 01:17.0 -> 01:31.5 (14.5s) Owner CheckInAll Veto + Guardian 2x ===
    console.log('Scene 5: Owner CheckInAll Veto + Guardian 2x (14.5s)...');
    await setCap('Owner Proves Life — Single CheckInAll() Instantly Vetoes GRACE');
    await glideToBtn('Veto Grace!', 1.0);
    await holdFrames(4.2);
    await setCap('Guardian Protection — Doubles Grace Window (7d -> 14d) Without Fund Access');
    await scrubSlider(31, 62, 2.5);
    await glideToBtn('Trigger Grace', 0.8);
    await glideToBtn('Guardian 2', 0.9);
    await holdFrames(4.05);

    // === SCENE 6: 01:31.5 -> 01:51.0 (19.5s) Execute (+1%) -> Zero-Dust GNOT+GRC20 + Cross-Realm Handover ===
    console.log('Scene 6: Zero-Dust GNOT+GRC20 Settlement + Cross-Realm Admin Handover (19.5s)...');
    await setCap('Extended Grace Expired (Day 77) -> Permissionless Execute (+1% Keeper Bounty)');
    await scrubSlider(62, 77, 2.6);
    await holdFrames(1.4);
    await glideToBtn('Execute (+1%)', 1.0);
    await setCap('Settled Dust-Free (0 ugnot & 0 USDG lost) + Cross-Realm Admin Handover to Backup');
    await cdp.savePng(path.join(IMG_DIR, 'sandbox-settled.png'));
    await holdFrames(14.15);

    // === SCENE 7: 01:51.0 -> 02:09.0 (18.0s) Combine 2-of-3 Shards + PurgeShard + Real gnoweb Proof ===
    console.log('Scene 7: Quorum Reconstruct + PurgeShard + Real gnoweb -2,592B Refund (18.0s)...');
    await setCap('2-of-3 Heirs Combine Decrypted GF(256) Shards Locally in Browser');
    await glideToBtn('Combine Selected Shards', 0.9);
    await holdFrames(2.8);
    await setCap('Each Heir Calls PurgeShard() -> GnoVM Refunds Locked Storage Deposit');
    await glideToBtn('PurgeShard', 0.8);
    await glideToBtn('PurgeShard', 0.7);
    await holdFrames(2.1);

    // Transition to Real gnoweb + Measured -2,592B Storage Refund Proof (10.0s)
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4181/__gnoweb.html' });
    await sleep(300);
    await cdp.savePng(path.join(IMG_DIR, 'gnoweb-proof.png'));
    await holdFrames(10.0);

    // === SCENE 8: 02:09.0 -> 02:29.5 (20.5s) Engineering Proof + Live Explorer + Create Vault + Close ===
    console.log('Scene 8: Engineering Proof + Live Explorer + Create Vault + Close (20.5s)...');
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4181/__proof.html' });
    await sleep(300);
    await cdp.savePng(path.join(IMG_DIR, 'terminal-proof.png'));
    await holdFrames(7.5);

    // Quick Live Explorer + Create Vault flash
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4181' });
    await sleep(900);
    await injectOverlay();
    await setCap('Live On-Chain Explorer (vigil/v3) · Validator RPC Failover · Go Keeper & MCP');
    await glideToBtn('Live Chain Explorer', 0.6);
    await sleep(900);
    await cdp.savePng(path.join(IMG_DIR, 'live-explorer.png'));
    await holdFrames(3.6);

    await setCap('Deploy Personal Vaults via Adena Wallet or Auto-Generated gnokey v1.8.1 CLI');
    await glideToBtn('Create Vault', 0.6);
    await sleep(400);
    await cdp.savePng(path.join(IMG_DIR, 'create-vault.png'));
    await holdFrames(3.2);

    // Closing Lantern Card
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4181/__closing.html' });
    await sleep(300);
    await holdFrames(5.0);

    cdp.close();
    ff.stdin.end();
    await ffDone;
    console.log(`SUCCESS: Rendered ${frameCount} animated frames -> ${OUT_MP4} (${(fs.statSync(OUT_MP4).size / 1024 / 1024).toFixed(2)} MB)`);
  } finally {
    server.close();
    chrome.kill();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
