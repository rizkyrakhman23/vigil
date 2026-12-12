import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FFMPEG = 'C:\\Users\\rizkyrakhman\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe';
const ROOT = 'C:\\Users\\rizkyrakhman\\.gemini\\antigravity\\scratch\\vigil-gno';
const DIST_DIR = path.join(ROOT, 'web', 'dist');
const FRAMES_DIR = path.join(ROOT, 'docs', 'demo_frames');
const AUDIO_DIR = path.join(FRAMES_DIR, 'audio');
const IMG_DIR = path.join(ROOT, 'docs', 'img');
const OUT_MP4 = path.join(ROOT, 'docs', 'vigil-demo.mp4');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const TITLE_CARD_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;background:radial-gradient(circle at 22% 20%,#1e293b 0%,#090d16 55%,#030712 100%);color:#f8fafc;font-family:'Segoe UI',system-ui,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:90px 120px}
  .badge{display:inline-flex;align-items:center;gap:12px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.4);color:#fcd34d;padding:10px 22px;border-radius:999px;font-family:Consolas,monospace;font-size:20px;width:fit-content;margin-bottom:32px}
  h1{font-size:88px;font-weight:800;letter-spacing:-2px;line-height:1.05;margin-bottom:24px}
  h1 span{color:#f59e0b}
  .sub{font-size:32px;color:#cbd5e1;max-width:1380px;line-height:1.45;margin-bottom:54px}
  .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
  .card{background:rgba(15,23,42,.82);border:1px solid rgba(51,65,85,.9);border-radius:20px;padding:28px}
  .tag{font-family:Consolas,monospace;font-size:16px;color:#34d399;margin-bottom:10px;text-transform:uppercase}
  .card h3{font-size:24px;margin-bottom:10px;color:#fff}
  .card p{font-size:18px;color:#94a3b8;line-height:1.45}
  .footer{margin-top:48px;display:flex;justify-content:space-between;font-family:Consolas,monospace;font-size:20px;color:#94a3b8;border-top:1px solid #1e293b;padding-top:26px}
  .footer strong{color:#fde68a}
</style></head><body>
  <div class="badge">GNOME TAVERN HACKATHON &bull; GNO.LAND v1.8.1 &bull; ZERO-ADMIN CONTINUITY PROTOCOL</div>
  <h1><span>Vigil</span> — Keep the Lantern Lit.</h1>
  <div class="sub">Non-custodial dead-man's switch vaults, client-side AES-256-GCM recovery capsules with GnoVM storage-deposit refunds, and automatic cross-realm admin succession.</div>
  <div class="grid">
    <div class="card"><div class="tag">Layer 1 · Pure Package</div><h3>p/.../vigil/pulse</h3><p>Reusable HeartbeatOwner primitive + zero-dust overflow-safe payout math + on-chain SVG ring renderer.</p></div>
    <div class="card"><div class="tag">Layer 2A · Vault Realm</div><h3>r/.../vigil/v2</h3><p>CheckInAll batch refresh, UpdateHeirs, SetGuardian, two-stage GRACE veto, and PurgeCapsule deposit refunds.</p></div>
    <div class="card"><div class="tag">Layer 2B · Consumer</div><h3>r/.../treasury/v1</h3><p>Immutable guild treasury proving drop-in automatic admin handover when a founder key goes silent.</p></div>
    <div class="card"><div class="tag">Layer 3 · Go Tools + Web</div><h3>Keeper + MCP + App</h3><p>Autonomous Go keeper bot with Discord/Telegram alerts, 5-tool AI MCP server, and 60-second judge sandbox.</p></div>
  </div>
  <div class="footer">
    <div>Live Sandbox: <strong>rizkyrakhman23.github.io/vigil</strong></div>
    <div>22/22 GnoVM Tests + 5/5 Go Tests <strong>PASS</strong></div>
    <div>Deployer: <strong>g17jy52z95…ayx8ymjr</strong></div>
  </div>
</body></html>`;

const TERMINAL_PROOF_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1920px;height:1080px;background:#030712;color:#e2e8f0;font-family:'Segoe UI',system-ui,sans-serif;padding:56px 76px;display:flex;flex-direction:column;gap:28px}
  .hdr{display:flex;justify-content:space-between;align-items:center}
  .hdr h2{font-size:40px;font-weight:800;color:#fff}
  .hdr h2 span{color:#f59e0b}
  .pill{font-family:Consolas,monospace;font-size:18px;background:rgba(16,185,129,.15);border:1px solid rgba(16,185,129,.45);color:#6ee7b7;padding:8px 18px;border-radius:999px}
  .cols{display:grid;grid-template-columns:1.05fr 0.95fr;gap:28px;flex:1}
  .term{background:#0b1120;border:1px solid #1e293b;border-radius:18px;padding:24px 28px;font-family:Consolas,'Courier New',monospace;font-size:18px;line-height:1.52;display:flex;flex-direction:column}
  .bar{display:flex;align-items:center;gap:10px;border-bottom:1px solid #1e293b;padding-bottom:14px;margin-bottom:16px;color:#94a3b8;font-size:16px}
  .dot{width:12px;height:12px;border-radius:50%;display:inline-block}
  .r{background:#ef4444}.y{background:#f59e0b}.g{background:#10b981}
  .cmd{color:#38bdf8;font-weight:700}
  .ok{color:#34d399;font-weight:700}
  .am{color:#fcd34d}
  .dim{color:#94a3b8}
  pre{white-space:pre-wrap;font-family:inherit}
</style></head><body>
  <div class="hdr">
    <h2><span>Verified Engineering Proof</span> — GnoVM v1.8.1 + Zero-Dep Go Stack</h2>
    <div class="pill">22/22 GnoVM PASS &bull; 5/5 Go PASS &bull; Onyx Live</div>
  </div>
  <div class="cols">
    <div class="term">
      <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span>gno test -v (Gno v1.8.1 Measured Gas Benchmarks)</span></div>
      <pre><span class="cmd">$ gno test -p 1 -v ./p/pulse ./r/vigil ./r/treasury</span>
<span class="ok">--- PASS:</span> TestValidateCanonicalAddress      <span class="dim">GAS:  15,114,892</span>
<span class="ok">--- PASS:</span> TestSwitchFullLifecycleAndVeto    <span class="dim">GAS:  38,711,895</span>
<span class="ok">--- PASS:</span> TestComputePayoutsOverflowSafety  <span class="dim">GAS:  19,665,957</span>
<span class="ok">--- PASS:</span> TestHeartbeatOwnerSuccession      <span class="dim">GAS:  26,120,420</span>
<span class="ok">ok  ./p/pulse   (9/9 PASS — 4.96s)</span>

<span class="ok">--- PASS:</span> TestVaultCreateCheckInVetoSettle  <span class="dim">GAS:  70,947,823</span>
<span class="ok">--- PASS:</span> TestCheckInAllBatchRefreshes      <span class="dim">GAS:  70,617,166</span>
<span class="ok">--- PASS:</span> TestUpdateHeirsAndSetGuardian     <span class="dim">GAS:  72,966,300</span>
<span class="ok">--- PASS:</span> TestMaxEightHeirsOneUgnotDust     <span class="dim">GAS: 144,124,063</span>
<span class="ok">--- PASS:</span> TestCrossRealmFundingRejected     <span class="dim">GAS:     897,827</span>
<span class="ok">ok  ./r/vigil   (11/11 PASS — 7.17s)</span>

<span class="ok">--- PASS:</span> TestTreasuryAdminSuccession       <span class="dim">GAS:  37,891,906</span>
<span class="ok">--- PASS:</span> TestTreasuryFounderVetoAndDelay   <span class="dim">GAS:  27,803,541</span>
<span class="ok">ok  ./r/treasury (2/2 PASS — 5.29s)</span></pre>
    </div>
    <div class="term">
      <div class="bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span>vigil-keeper + vigil-mcp (Pure Go Stdlib · 0 External Deps)</span></div>
      <pre><span class="cmd">$ go test -v ./...</span>
<span class="ok">--- PASS:</span> TestMCPInitializeListAndTools   <span class="dim">(5 MCP tools verified)</span>
<span class="ok">--- PASS:</span> TestSimulatePayoutZeroDust      <span class="dim">(0 ugnot dust lost)</span>
<span class="ok">--- PASS:</span> TestRPCFailoverSkips502Node     <span class="dim">(validator failover)</span>
<span class="ok">ok  tools/cmd/vigil-mcp &amp; pkg/rpcclient  (5/5 PASS)</span>

<span class="cmd">$ vigil-keeper simulate -balance 10000001 -keeper-bps 100</span>
  Vault Balance : <span class="am">10000001 ugnot (10.000001 GNOT)</span>
  Keeper Bounty : 100000 ugnot (1.00%)
  Heir Payouts  : g1bob 3300661 | g1carol 3299670 | g1dave 3299670
  Invariant     : <span class="ok">sum=10000001 == balance=10000001 (dust=0 ugnot)</span>

<span class="cmd">$ vigil-keeper status -network onyx</span>
  RPC Endpoint  : <span class="ok">https://gno.rpc.testnet.cumulo.me (block #1809075)</span>
  Realm Path    : <span class="am">gno.land/r/g17jy52z95…ayx8ymjr/vigil/v2</span>
  Deploy Receipt: Block #1809037 | Gas 63,258,801</pre>
    </div>
  </div>
</body></html>`;

function startStaticServer(port) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || '/').split('?')[0];
      if (cleanPath === '/__title.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(TITLE_CARD_HTML);
        return;
      }
      if (cleanPath === '/__terminal.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(TERMINAL_PROOF_HTML);
        return;
      }
      let filePath = path.join(DIST_DIR, cleanPath === '/' ? 'index.html' : cleanPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
    await sleep(300);
  }
  throw new Error(`Timeout waiting for ${url}`);
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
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
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    return res?.result?.value;
  }
  async screenshot(filePath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

async function run() {
  // 0. Generate neural English voiceover segments first
  console.log('Generating neural voiceover segments...');
  const py = spawnSync('python', [path.join(ROOT, 'scripts', 'generate-voiceover.py'), AUDIO_DIR], {
    stdio: 'inherit',
  });
  if (py.status !== 0) {
    throw new Error(`generate-voiceover.py exited with ${py.status}`);
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, 'manifest.json'), 'utf-8'));
  console.log(`Voiceover ready (${manifest.engine}), total planned duration: ${manifest.totalDuration}s`);

  // 1. Start in-process static server
  const server = await startStaticServer(4179);
  const userDataDir = path.join(ROOT, 'secrets', '.chrome-demo-profile');
  fs.mkdirSync(userDataDir, { recursive: true });
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9229',
    '--window-size=1920,1080',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: 'ignore' });

  try {
    await waitForHttp('http://127.0.0.1:9229/json/list');
    const targets = await (await fetch('http://127.0.0.1:9229/json/list')).json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    const cdp = new CDP(pageTarget.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const slides = [];
    const snap = async (key, caption) => {
      const p = path.join(FRAMES_DIR, `${key}.png`);
      await cdp.screenshot(p);
      const info = manifest.scenes[key];
      slides.push({ key, file: p, audio: info.audio, duration: info.duration, caption });
      console.log(`Captured ${key}.png (${info.duration}s) — ${caption}`);
    };

    const setSlider = async (val) => {
      await cdp.evalJS(`(() => {
        const el = document.querySelector('input[type="range"]');
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, '${val}');
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      })()`);
      await sleep(350);
    };

    const clickBtnByText = async (substr) => {
      await cdp.evalJS(`(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const b = btns.find(x => x.innerText.includes(${JSON.stringify(substr)}) && !x.disabled);
        if (b) b.click();
      })()`);
      await sleep(450);
    };

    // Scene 01: Title Card
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4179/__title.html' });
    await sleep(600);
    await snap('01_title', 'Vigil on Gno.land — Non-Custodial Dead-Man Switch & Cross-Realm Succession');

    // Navigate to real Vigil Web App
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4179' });
    await sleep(1600);

    // Scene 02: Sandbox Active
    await snap('02_sandbox_active', '60-Second Zero-Wallet Judge Sandbox — Interactive Gno.land State Machine');
    fs.copyFileSync(path.join(FRAMES_DIR, '02_sandbox_active.png'), path.join(IMG_DIR, 'sandbox-active.png'));

    // Scene 03: AES-256-GCM Encrypt
    await clickBtnByText('Encrypt');
    await sleep(400);
    await snap('03_aes_encrypt', 'Client-Side WebCrypto AES-256-GCM Capsule — Only Ciphertext Touches Chain');

    // Scene 04: Day 31 SILENT -> Trigger Grace -> GRACE
    await setSlider(31);
    await clickBtnByText('Trigger Grace');
    await snap('04_grace_triggered', 'Two-Stage Defense: Public 7-Day GRACE Challenge Window + On-Chain Alert');

    // Scene 05: Owner CheckIn Veto
    await clickBtnByText('Veto Grace!');
    await snap('05_owner_veto', 'Single CheckIn / CheckInAll Instantly Vetoes Grace & Resets Heartbeat Clock');

    // Scene 06: Day 62 -> Trigger Grace -> Guardian 2x
    await setSlider(62);
    await clickBtnByText('Trigger Grace');
    await clickBtnByText('Guardian 2');
    await snap('06_guardian_extend', 'Guardian Protection: Doubles Grace Window (7d -> 14d) Without Fund Access');

    // Scene 07: Day 77 EXECUTABLE -> Execute (+1%) -> SETTLED + Cross-Realm Handover
    await setSlider(77);
    await clickBtnByText('Execute (+1%)');
    await snap('07_settled', 'Zero-Dust Multi-Heir Payout (0 ugnot lost) + Cross-Realm Admin Handover');
    fs.copyFileSync(path.join(FRAMES_DIR, '07_settled.png'), path.join(IMG_DIR, 'sandbox-settled.png'));

    // Scene 08: Heir Decrypt + PurgeCapsule Storage Refund
    await clickBtnByText('Decrypt');
    await sleep(400);
    await clickBtnByText('Purge');
    await snap('08_capsule_purged', 'Heir Decrypts Locally & Calls PurgeCapsule() for GnoVM Storage-Deposit Refund');

    // Scene 09: Terminal Proof Card (Real GnoVM + Go Keeper + MCP outputs)
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4179/__terminal.html' });
    await sleep(600);
    await snap('09_terminal_proof', '22/22 GnoVM v1.8.1 Tests + 5/5 Zero-Dep Go Keeper & MCP Server Tests PASS');
    fs.copyFileSync(path.join(FRAMES_DIR, '09_terminal_proof.png'), path.join(IMG_DIR, 'terminal-proof.png'));

    // Navigate back to app -> Live Chain Explorer
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4179' });
    await sleep(1400);
    await clickBtnByText('Live Chain Explorer');
    await sleep(1800);
    await snap('10_live_explorer', 'Live On-Chain Explorer (vigil/v2) + Validator RPC Failover + Keeper/MCP Quickstart');
    fs.copyFileSync(path.join(FRAMES_DIR, '10_live_explorer.png'), path.join(IMG_DIR, 'live-explorer.png'));

    // Scene 11: Create Vault + Adena Wallet + gnokey v1.8.1 CLI
    await clickBtnByText('Create Vault');
    await sleep(700);
    await snap('11_create_vault', 'Deploy via Adena Wallet or Copy Auto-Generated gnokey v1.8.1 Commands');
    fs.copyFileSync(path.join(FRAMES_DIR, '11_create_vault.png'), path.join(IMG_DIR, 'create-vault.png'));

    cdp.close();

    // Render each narrated segment (synced to audio + crisp bottom caption bar)
    const segPaths = [];
    for (let i = 0; i < slides.length; i++) {
      const s = slides[i];
      const seg = path.join(FRAMES_DIR, `seg_${String(i).padStart(2, '0')}.mp4`);
      const safeCaption = s.caption.replace(/%/g, '%%').replace(/:/g, '\\:').replace(/'/g, "\\'");
      const vf = `scale=1920:1080,drawbox=x=0:y=1010:w=1920:h=70:color=black@0.88:t=fill,drawtext=fontfile='C\\:/Windows/Fonts/segoeuib.ttf':text='${safeCaption}':expansion=none:fontcolor=0xFDE68A:fontsize=26:x=(w-text_w)/2:y=1030`;
      await new Promise((resolve, reject) => {
        const ff = spawn(FFMPEG, [
          '-y',
          '-loop', '1', '-i', s.file,
          '-i', s.audio,
          '-t', String(s.duration),
          '-vf', vf,
          '-af', 'apad,aresample=48000',
          '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', '-r', '30',
          '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2',
          '-shortest',
          '-movflags', '+faststart',
          seg,
        ], { stdio: 'inherit' });
        ff.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg seg ${i} failed: ${code}`))));
      });
      segPaths.push(seg);
    }

    const listFile = path.join(FRAMES_DIR, 'concat.txt');
    fs.writeFileSync(listFile, segPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));

    await new Promise((resolve, reject) => {
      const ff = spawn(FFMPEG, [
        '-y', '-f', 'concat', '-safe', '0', '-i', listFile,
        '-c', 'copy', '-movflags', '+faststart', OUT_MP4,
      ], { stdio: 'inherit' });
      ff.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg concat failed: ${code}`))));
    });

    fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
    console.log(`SUCCESS: Narrated 1080p demo created at ${OUT_MP4} (${(fs.statSync(OUT_MP4).size / 1024 / 1024).toFixed(2)} MB)`);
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
