const key1Hex = "475e03683caeea1a248b1ad194d18fde359d1f0dabd49a748e868d2ec3d16bde";
const key2Hex = "6a15c4b8dc32e7fc8b1ca5e5d9f2c212a5c4b67b584745cbb8963b5aea0d4c69";

const key1 = Uint8Array.from(key1Hex.match(/.{1,2}/g).map(h => parseInt(h, 16)));
const key2 = Uint8Array.from(key2Hex.match(/.{1,2}/g).map(h => parseInt(h, 16)));

let finalHTML = "";

// ── Drag & drop ──
const zone = document.getElementById('uploadZone');
zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
zone.addEventListener('drop', e => {
  e.preventDefault();
  zone.classList.remove('drag-over');
  const f = e.dataTransfer.files[0];
  if (f && f.name.endsWith('.html')) {
    onFileSelect({ files: e.dataTransfer.files });
  }
});

function onFileSelect(input) {
  const f = input.files[0];
  if (!f) return;
  document.getElementById('fileName').textContent = f.name + ' (' + (f.size / 1024).toFixed(1) + ' KB)';
  document.getElementById('fileSelected').classList.add('show');
}

async function setProgress(pct) {
  document.getElementById('progressBar').classList.add('show');
  document.getElementById('progressFill').style.width = pct + '%';
  await new Promise(r => setTimeout(r, 120));
}

async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function aesEncrypt(data, keyBytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
  const enc = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(data));
  return {
    cipher: btoa(String.fromCharCode(...new Uint8Array(enc))),
    iv: btoa(String.fromCharCode(...iv))
  };
}

function downloadHTML() {
  if (!finalHTML) return Swal.fire({ icon: 'warning', title: '⚠️', text: 'Encode dulu filenya', background: '#0e1420', color: '#c8d6ef' });
  const blob = new Blob([finalHTML], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "sibayu-encoded.html";
  a.click();
}

function copyToClipboard() {
  if (!finalHTML) return Swal.fire({ icon: 'warning', title: '⚠️', text: 'Encode dulu filenya', background: '#0e1420', color: '#c8d6ef' });
  navigator.clipboard.writeText(finalHTML);
  Swal.fire({ icon: 'success', title: '✅ Copied!', text: 'Kode berhasil disalin ke clipboard', background: '#0e1420', color: '#c8d6ef', timer: 1800, showConfirmButton: false });
}

async function encodeHTML() {
  const file = document.getElementById("fileInput").files[0];
  if (!file) return Swal.fire({ icon: 'error', title: '❌', text: 'Pilih file HTML dulu', background: '#0e1420', color: '#c8d6ef' });

  const btn = document.getElementById('encodeBtn');
  btn.classList.add('loading');
  btn.textContent = 'Encrypting...';

  await setProgress(15);
  const html = await file.text();

  await setProgress(30);
  const hash = await sha256(html);

  await setProgress(50);
  const layer1 = await aesEncrypt(html, key1);
  const layer1JSON = JSON.stringify(layer1);

  await setProgress(70);
  const layer2 = await aesEncrypt(layer1JSON, key2);

  await setProgress(90);

  // Key split 4 bagian — susah di-extract manual
  const k1parts = [key1Hex.slice(0, 16), key1Hex.slice(16, 32), key1Hex.slice(32, 48), key1Hex.slice(48)];
  const k2parts = [key2Hex.slice(0, 16), key2Hex.slice(16, 32), key2Hex.slice(32, 48), key2Hex.slice(48)];

  finalHTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<style>
body{margin:0;background:#080c14;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:monospace;}
.loader{color:#00e5ff;text-align:center;font-size:14px;letter-spacing:2px;animation:blink 1s infinite;}
@keyframes blink{0%,100%{opacity:1}50%{opacity:0.3}}
</style>
</head>
<body>
<div class="loader" id="__ldr">DECRYPTING...</div>
<script>
/*ENCODE BY SIBAYU*/
(async()=>{
try{
  // [1] Anti-iframe
  if(window.self!==window.top){document.body.innerHTML="";return;}

  // [2] Anti-webdriver / bot
  if(navigator.webdriver===true){document.body.innerHTML="<h2 style='color:red;text-align:center'>Bot Detected</h2>";return;}

  // [3] Canvas fingerprint
  const cv=document.createElement('canvas');
  const cx=cv.getContext('2d');
  cx.fillStyle='#f60';cx.fillRect(0,0,10,10);
  cx.fillStyle='#069';cx.font='11px Arial';
  cx.fillText('SB',2,8);
  const fp=cv.toDataURL();
  if(!fp||fp.length<500){document.body.innerHTML="<h2 style='color:red;text-align:center'>Blocked</h2>";return;}

  // [4] Blokir DevTools keyboard shortcuts
  document.addEventListener('keydown',e=>{
    if(e.key==="F12"||(e.ctrlKey&&e.shiftKey&&["I","J","C"].includes(e.key.toUpperCase()))||(e.ctrlKey&&e.key.toUpperCase()==="U"))e.preventDefault();
  });
  document.addEventListener("contextmenu",e=>e.preventDefault());

  // [5] Key reconstruction (split 4 bagian)
  const k1h="${k1parts[0]}"+"${k1parts[1]}"+"${k1parts[2]}"+"${k1parts[3]}";
  const k2h="${k2parts[0]}"+"${k2parts[1]}"+"${k2parts[2]}"+"${k2parts[3]}";
  const k1=Uint8Array.from(k1h.match(/.{1,2}/g).map(x=>parseInt(x,16)));
  const k2=Uint8Array.from(k2h.match(/.{1,2}/g).map(x=>parseInt(x,16)));

  const h="${hash}";
  const i2="${layer2.iv}";
  const c2="${layer2.cipher}";

  // [6] Layer 2 AES-GCM decrypt
  const iv2=Uint8Array.from(atob(i2),c=>c.charCodeAt(0));
  const cb2=Uint8Array.from(atob(c2),c=>c.charCodeAt(0));
  const key2i=await crypto.subtle.importKey("raw",k2,"AES-GCM",false,["decrypt"]);
  const dec1=await crypto.subtle.decrypt({name:"AES-GCM",iv:iv2},key2i,cb2);

  // [7] Layer 1 AES-GCM decrypt
  const obj=JSON.parse(new TextDecoder().decode(dec1));
  const iv1=Uint8Array.from(atob(obj.iv),c=>c.charCodeAt(0));
  const cb1=Uint8Array.from(atob(obj.cipher),c=>c.charCodeAt(0));
  const key1i=await crypto.subtle.importKey("raw",k1,"AES-GCM",false,["decrypt"]);
  const dec2=await crypto.subtle.decrypt({name:"AES-GCM",iv:iv1},key1i,cb1);

  // [8] SHA-256 integrity check
  const hb=await crypto.subtle.digest("SHA-256",dec2);
  const hx=[...new Uint8Array(hb)].map(b=>b.toString(16).padStart(2,"0")).join("");
  if(hx!==h)throw"Hash mismatch";

  // [9] Render
  const html=new TextDecoder().decode(dec2);
  document.open();document.write(html);document.close();

}catch(e){
  document.body.innerHTML="<h1 style='color:red;text-align:center;font-family:monospace;padding:2rem'>\\u274C Decryption Failed</h1>";
}
})();
<\/script>
</body>
</html>`;

  await setProgress(100);
  btn.classList.remove('loading');
  btn.textContent = '🔐 Encode File';
  document.getElementById('progressBar').classList.remove('show');
  document.getElementById('progressFill').style.width = '0%';

  const outputArea = document.getElementById('outputArea');
  outputArea.value = finalHTML;
  document.getElementById('outputWrap').classList.add('show');
  document.getElementById('outputStats').textContent =
    (finalHTML.length / 1024).toFixed(1) + ' KB · 9 protection layers';

  Swal.fire({
    icon: 'success',
    title: '✅ Berhasil!',
    html: 'File terenkripsi dengan <b>Double AES-256-GCM</b><br>+ SHA-256 + 6 layer proteksi aktif',
    background: '#0e1420',
    color: '#c8d6ef',
    confirmButtonColor: '#00e5ff',
    confirmButtonText: 'Siap!'
  });
}
