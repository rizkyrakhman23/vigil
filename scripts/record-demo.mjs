import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FFMPEG = 'C:\\Users\\rizkyrakhman\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe';
const ROOT = 'C:\\Users\\rizkyrakhman\\.gemini\\antigravity\\scratch\\vigil-gno';
const DIST_DIR = path.join(ROOT, 'web', 'dist');
const FRAMES_DIR = path.join(ROOT, 'docs', 'demo_frames');
const IMG_DIR = path.join(ROOT, 'docs', 'img');
const OUT_MP4 = path.join(ROOT, 'docs', 'vigil-demo.mp4');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function startStaticServer(port) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || '/').split('?')[0];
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
  // 1. Start instant in-process static server for web/dist
  const server = await startStaticServer(4179);
  // 2. Start headless Chrome with CDP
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

    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:4179' });
    await sleep(1800);

    const slides = [];
    const snap = async (name, durationSec, caption) => {
      const p = path.join(FRAMES_DIR, `${name}.png`);
      await cdp.screenshot(p);
      slides.push({ file: p, duration: durationSec, caption });
      console.log(`Captured ${name}.png (${durationSec}s) — ${caption}`);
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

    // Scene 1: Initial ACTIVE Vault + 60-Second Sandbox
    await snap('01_sandbox_active', 5, 'Vigil on Gno.land — Non-Custodial Dead-Man Switch & Cross-Realm Succession');
    fs.copyFileSync(path.join(FRAMES_DIR, '01_sandbox_active.png'), path.join(IMG_DIR, 'sandbox-active.png'));

    // Scene 2: Encrypt real AES-256-GCM recovery capsule in browser
    await clickBtnByText('Encrypt');
    await sleep(400);
    await snap('02_aes_encrypt', 5, 'Real Client-Side AES-256-GCM Recovery Capsule — Ciphertext Stored On-Chain');

    // Scene 3: Scrub clock to Day 31 -> SILENT
    await setSlider(31);
    await snap('03_silent', 4, 'Day 31: Owner Silent — Permissionless TriggerGrace Unlocks Challenge Window');

    // Scene 4: Trigger Grace -> GRACE (red alert)
    await clickBtnByText('Trigger Grace');
    await snap('04_grace_triggered', 5, 'Two-Stage Defense: Public 7-Day GRACE Window Opens (On-Chain Event Emitted)');

    // Scene 5: Owner CheckIn Veto!
    await clickBtnByText('Veto Grace!');
    await snap('05_owner_veto', 5, 'One Owner CheckIn Instantly Vetoes Grace and Resets the Heartbeat Clock');

    // Scene 6: Owner disappears again -> Day 62 -> Trigger Grace -> Guardian 2x!
    await setSlider(62);
    await clickBtnByText('Trigger Grace');
    await clickBtnByText('Guardian 2');
    await snap('06_guardian_extend', 5, 'Guardian Protection: Doubles Grace Window (7d -> 14d) to Protect Offline Owners');

    // Scene 7: Advance past extended grace (Day 77) -> EXECUTABLE
    await setSlider(77);
    await snap('07_executable', 4, 'Extended Grace Expired -> EXECUTABLE with 1% Permissionless Keeper Bounty');

    // Scene 8: Execute (+1%) -> SETTLED + Cross-Realm Admin Handover!
    await clickBtnByText('Execute (+1%)');
    await snap('08_settled', 6, 'Dust-Free Settlement (0 ugnot dust) + Automatic Cross-Realm Admin Handover');
    fs.copyFileSync(path.join(FRAMES_DIR, '08_settled.png'), path.join(IMG_DIR, 'sandbox-settled.png'));

    // Scene 9: Heir decrypts capsule locally + Purges on-chain storage for deposit refund!
    await clickBtnByText('Decrypt');
    await sleep(400);
    await snap('09_heir_decrypt', 5, 'Heir Decrypts AES-256-GCM Recovery Note Locally in Browser');
    await clickBtnByText('Purge');
    await snap('10_capsule_purged', 5, 'Heir Calls PurgeCapsule() — Frees Storage & Collects Gno VM Deposit Refund');

    // Scene 10: Live Chain Explorer (Onyx Testnet with RPC failover)
    await clickBtnByText('Live Chain Explorer');
    await sleep(1600);
    await snap('11_live_explorer', 5, 'Live On-Chain Explorer (gnoland-1 & onyx-1) with Automatic RPC Failover');
    fs.copyFileSync(path.join(FRAMES_DIR, '11_live_explorer.png'), path.join(IMG_DIR, 'live-explorer.png'));

    // Scene 11: Create Vault + Adena Wallet + gnokey v1.8.1 CLI generator
    await clickBtnByText('Create Vault');
    await sleep(800);
    await snap('12_create_vault', 6, 'Deploy Personal Vaults via Adena Wallet or Auto-Generated gnokey v1.8.1 CLI');
    fs.copyFileSync(path.join(FRAMES_DIR, '12_create_vault.png'), path.join(IMG_DIR, 'create-vault.png'));

    cdp.close();

    // Build FFmpeg concat + bottom caption bar -> crisp 1080p MP4!
    const segPaths = [];
    for (let i = 0; i < slides.length; i++) {
      const s = slides[i];
      const seg = path.join(FRAMES_DIR, `seg_${String(i).padStart(2, '0')}.mp4`);
      const safeCaption = s.caption.replace(/%/g, '%%').replace(/:/g, '\\:').replace(/'/g, "\\'");
      const vf = `scale=1920:1080,drawbox=x=0:y=1008:w=1920:h=72:color=black@0.86:t=fill,drawtext=fontfile='C\\:/Windows/Fonts/segoeuib.ttf':text='${safeCaption}':expansion=none:fontcolor=0xFDE68A:fontsize=28:x=(w-text_w)/2:y=1028`;
      await new Promise((resolve, reject) => {
        const ff = spawn(FFMPEG, [
          '-y', '-loop', '1', '-i', s.file,
          '-t', String(s.duration),
          '-vf', vf,
          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30',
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

    // Clean temp frames directory, keep docs/img/* screenshots and docs/vigil-demo.mp4
    fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
    fs.rmSync(userDataDir, { recursive: true, force: true });
    console.log(`SUCCESS: Demo video created at ${OUT_MP4} (${(fs.statSync(OUT_MP4).size / 1024 / 1024).toFixed(2)} MB)`);
  } finally {
    server.close();
    chrome.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
