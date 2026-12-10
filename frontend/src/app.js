
import { BrowserWallet, TxBuilder, guard, mConStr0, output, resolvePaymentKeyHash, spend, validity, deserializeDatum } from "@meshsdk/core";
import { FALLBACK_PARAMS, FALLBACK_COST_MODELS } from "./params.js";

const SCRIPT_CODE = "59075b01010029800aba2aba1aba0aab9faab9eaab9dab9a488888896600264653001300800198041804800cdc3a400530080024888966002600460106ea800e2653001300d00198069807000cdc3a400091119912cc004c00c0062b3001300f37540150028b20208acc004c0200062b3001300f37540150028b20208b201a40342b30013001300c37540051332259800980198071baa0018cc00488966002600c60226ea800e264646600200200844b30010018a508acc004cdc79bae30180010038a51899801001180c800a02640586eb8c054c048dd5001c4c8cc004004008896600200314a115980099baf005301330170018a51899801001180c000a024405480824602660286028602860280032301330143014301400191809980a000a4444b300130073012375401d19800912cc004cdc8001000c5300103d87980008acc004cdc7801000c530103d87a80008a6103d87b8000404c809a4602e603060300032259800800c52000899b8048008cc008008c064005016488c8cc00400400c896600200314a31598009801980d000c4cc008008c06c00629410152030980098099baa30163013375400b301337540169111114c004c010012444b30013375e603e60386ea800c00a266ebcc020c070dd5001800c5282034912cc0040062946264b3001001899b8948000dd69804180e1baa301f002899912cc004cdc4a40006eb4c028c078dd5001456600264b300130130018a518acc004c060006266ebd300103d87980003300c375c601a603e6ea800cdd71806980f9baa0028a50407480e8c074dd5198059bae3021301e37540046eb8c084c078dd5000c4cc014014cc080004c08800e294101c45282038301f002301f0014074603e00280e2603a603a00291111919912cc0066002604660406ea804e6eb0c08cc09000a6eacc08c00d011456600266e20dd6980798101baa013375a602060406ea804e2b300130013758601860406ea804e264b3001301a3020375400315980099b8748010c080dd5180698109baa00a8994c004c8cc004004008896600200314bd7044cc89660033001002981498131baa00f980918131baa00f403113302800233004004001899802002000a048302700130280014095375a604a60446ea800a6eb0c0940292225980099b89375a602a604a6ea806000a29462b3001337126644646600200200844b30010018a40011332259800cc004c064c0acdd5001401a00a808a266e0120020018800a052302c00133002002302d00140a86050604a6ea8038c044c094dd50071806001c4cc03c00c96600264b30013375e98103d87a80003016302737540051323300100132330010013756602e60526ea8010896600200314bd7044c8cc88cc88cc00800800489660020031003899198191ba733032375200a66064605e00266064606000297ae0330030033034002303200140c06eacc0b400cdd718150009980180198178011816800a0562259800800c528c566002646644b30013371e911000028a5189919800800803912cc00400629422b3001325980099b8f375c6064605e6ea8004016266e3cdd7180e98179baa0010048a5040b4606200314a3133002002303200140b0817902a1bae302d001375c605a605c0026eb0c0b0006266004004605a00314a0813902a4528204a37586024604c6ea80662660206eb0c048c098dd500c919b89337026eb4c04cc09cdd5000cc004dd6980998139baa0019bad301630273754035375a602e604e6ea80692225980099b890070028a400115980099b890010078801c4cdc199b820033370200e00466e0400400902820504c004dd5980a98139baa0029bae302a30273754003375c602a604e6ea8006290002444466446600200200464646600200200c44b3001001801c4c8c96600266e440200062b30013371e01000313756606000500540b9133004004303400340b86eb8c0b8004c0c400502f0a5eb7bdb1808966002003003899192cc004cdc8803000c56600266e3c01800626eb4c0bc00a00a816a26600800860660068168dd718168009818000a05c452820488a50408c81186eb0c0900162c80fa2c80f8c08cc080dd5181198101baa30230028b203c8b203c8b203c30220013003003302130213021302100122646644b300198009802180b1baa0099bac3019301a0029bab3019003401d15980099b88375a600a602c6ea8024dd69803180b1baa0098acc004cdc41bad3006301637540126eb4c004c058dd5004c4c8c8cc8966002602600513259800980a180d1baa3009301b3754603c60366ea8016266e20008006266e240080050191bad301d301a3754007159800980700145284528a0304060602e6ea8004dd69801980c1baa00b301a301737546034602e6ea8004c06400a2c80a22c80a22c80a0c0600048c060c064c064c064c064c064004c05cc05cc05cc05cc05cc05cc04cdd5005a02245900d180818069baa002323300100137586022601c6ea8018896600200314c103d87a80008992cc004cdd7980998081baa001006899ba548000cc0480052f5c113300300330140024038602400280822c8058c030dd50040c024dd5001c590070c020004c00cdd5004452689b2b200201";
const SCRIPT_ADDRESS = "addr_test1wqj2e2qpdq44khaapzswalng92sy7sgp72gqzgr6usy0cqc6n9tus";
const $ = id => document.getElementById(id);
let wallet=null, walletName="", myAddress="", myKeyHash="";

// Koios public tier restricts CORS: preflight answers with
// Access-Control-Allow-Origin: *, but the actual GET/POST response omits it,
// so a browser on github.io cannot read it (axios ERR_NETWORK). Reads therefore
// go direct first, then via a public CORS proxy; protocol parameters and cost
// models fall back to the bundled epoch-330 values, payer UTxOs come from the
// CIP-30 wallet, and submission goes through the wallet — so Lock never
// depends on the proxy.
const KOIOS = "https://preprod.koios.rest/api/v1/";
async function koios(path, opts){
  try{
    const r = await fetch(KOIOS+path, opts);
    if(r.ok) return await r.json();
    throw new Error("Koios HTTP "+r.status);
  }catch(e){
    const r = await fetch("https://corsproxy.link/?"+encodeURIComponent(KOIOS+path), opts);
    if(!r.ok) throw new Error("Koios via CORS proxy HTTP "+r.status);
    return await r.json();
  }
}
function mapParams(d){
  return {epoch:d.epoch_no,coinsPerUtxoSize:Number(d.coins_per_utxo_size),priceMem:d.price_mem,priceStep:d.price_step,minFeeA:d.min_fee_a,minFeeB:d.min_fee_b,keyDeposit:Number(d.key_deposit),maxTxSize:d.max_tx_size,maxValSize:d.max_val_size,poolDeposit:Number(d.pool_deposit),maxCollateralInputs:d.max_collateral_inputs,decentralisation:d.decentralisation,maxBlockSize:d.max_block_size,collateralPercent:d.collateral_percent,maxBlockHeaderSize:d.max_bh_size,minPoolCost:String(d.min_pool_cost),maxTxExMem:String(d.max_tx_ex_mem),maxTxExSteps:String(d.max_tx_ex_steps),maxBlockExMem:String(d.max_block_ex_mem),maxBlockExSteps:String(d.max_block_ex_steps),minFeeRefScriptCostPerByte:d.min_fee_ref_script_cost_per_byte};
}
let epochCache=null;
async function epochParams(){
  if(epochCache) return epochCache;
  const [tip] = await koios("tip");
  const [d] = await koios("epoch_params?_epoch_no="+tip.epoch_no);
  epochCache = d; return d;
}
const provider = {
  async fetchProtocolParameters(){
    try{ return mapParams(await epochParams()); }
    catch(e){ log("Koios params tidak terjangkau ("+(e?.message||e)+"), pakai fallback epoch "+FALLBACK_PARAMS.epoch+"."); return FALLBACK_PARAMS; }
  },
  async fetchCostModels(){
    try{
      const cm = (await epochParams()).cost_models;
      return ["PlutusV1","PlutusV2","PlutusV3"].filter(v=>Array.isArray(cm[v])&&cm[v].length).map(v=>cm[v]);
    }catch(e){ return FALLBACK_COST_MODELS; }
  },
  async fetchAddressUTxOs(address){
    if(wallet && address===myAddress) return wallet.getUtxos();
    const data = await koios("address_info",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({_addresses:[address]})});
    return (data||[]).flatMap(info=>info.utxo_set||[]).map(u=>({
      input:{txHash:u.tx_hash,outputIndex:u.tx_index},
      output:{address,amount:[{unit:"lovelace",quantity:String(u.value)},...(u.asset_list||[]).map(a=>({unit:a.policy_id+a.asset_name,quantity:String(a.quantity)}))],dataHash:u.datum_hash??undefined,plutusData:u.inline_datum?.bytes??undefined,scriptHash:u.reference_script?.hash??undefined}
    }));
  },
  async submitTx(tx){
    return submitSignedBytes(tx);
  }
};

// Submit jalur pasti, TIDAK lewat built.submit(): wrapper Mesh itu menelan
// error asli wallet jadi "outcome unknown" tanpa sebab. Di sini byte signed
// yang sama dicoba ke wallet dulu; bila wallet menolak/gagal, byte yang sama
// persis disubmit ke Koios submittx (endpoint ini balas ACAO:* sehingga bisa
// dari browser; fallback CORS proxy). Hasilnya selalu salah satu: tx hash,
// atau error persis dari wallet + Koios — tidak ada "unknown".
function errText(e, depth=0){
  if(e==null) return String(e);
  if(typeof e==="string") return e;
  const parts=[];
  if(e.code!==undefined) parts.push("code="+e.code);
  if(e.info) parts.push("info="+e.info);
  if(e.message) parts.push(e.message);
  if(e.details) parts.push("details="+JSON.stringify(e.details));
  if(!parts.length){ try{ parts.push(JSON.stringify(e)); }catch{ parts.push(String(e)); } }
  let s=parts.join(" · ");
  if(e.cause && depth<3) s+=" | cause: "+errText(e.cause, depth+1);
  return s;
}
function hexToBytes(hex){
  const b=new Uint8Array(hex.length/2);
  for(let i=0;i<b.length;i++) b[i]=parseInt(hex.substr(i*2,2),16);
  return b;
}
async function koiosSubmit(signedTxHex){
  const body=hexToBytes(signedTxHex);
  const attempts=[
    ["Koios langsung", KOIOS+"submittx"],
    ["Koios via CORS proxy", "https://corsproxy.link/?"+encodeURIComponent(KOIOS+"submittx")]
  ];
  let lastErr="";
  for(const [label,url] of attempts){
    try{
      const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/cbor"},body});
      const text=(await r.text()).trim();
      if(r.ok){
        let hash=text; try{ hash=JSON.parse(text); }catch{}
        if(typeof hash==="string" && /^[0-9a-f]{64}$/i.test(hash)) return hash;
        throw new Error(label+" balas HTTP "+r.status+" tanpa tx hash: "+text.slice(0,500));
      }
      // Penolakan ledger dari Koios itu pasti: byte sama akan ditolak juga
      // lewat proxy, jadi langsung lempar error persisnya.
      throw new Error(label+" menolak tx (HTTP "+r.status+"): "+text.slice(0,2000));
    }catch(e){
      lastErr=errText(e);
      if(/menolak tx/.test(lastErr)) throw e;
      log(label+" submit gagal jaringan: "+lastErr);
    }
  }
  throw new Error("Submit Koios gagal: "+lastErr);
}
async function submitSignedBytes(signedTxHex){
  if(wallet){
    try{
      const hash=await wallet.submitTx(signedTxHex);
      log("Wallet submit OK: "+hash);
      return hash;
    }catch(e){
      log("Wallet submit gagal: "+errText(e)+" — coba byte signed yang sama via Koios submittx…");
    }
  }
  const hash=await koiosSubmit(signedTxHex);
  log("Koios submit OK: "+hash);
  return hash;
}
async function signAndSubmit(built,label){
  await built.sign();
  const signedTx=built.signedTx;
  if(!signedTx) throw new Error(label+": signature belum lengkap, missing="+JSON.stringify(built.missing));
  let localHash=""; try{ localHash=JSON.parse(JSON.stringify(built)).txHash||""; }catch{}
  if(localHash) log(label+" tx hash (lokal, sebelum submit): "+localHash);
  const hash=await submitSignedBytes(signedTx);
  if(localHash && hash && hash.toLowerCase()!==localHash.toLowerCase())
    log("PERINGATAN: hash submit "+hash+" != hash lokal "+localHash);
  return hash||localHash;
}

function log(msg){ const el=$("log"); el.textContent += `\n${new Date().toLocaleTimeString()} ${msg}`; el.scrollTop=el.scrollHeight; }
function ada(l){ return (Number(l)/1e6).toFixed(6).replace(/0+$/,"").replace(/\.$/,"")+" tADA"; }
function datumData(beneficiaryKey, lockerKey, total, start, end, recovery){
  return mConStr0([
    mConStr0([beneficiaryKey]),
    mConStr0([lockerKey]),
    [mConStr0(["", "", total])],
    start, end, recovery
  ]);
}
async function connect(name){
  const api = window.cardano?.[name];
  if(!api || typeof api.enable!=="function"){
    const msg=`Connect ${name} gagal: ekstensi ${name} tidak terdeteksi di browser ini. Install/unlock ${name}, set network Preprod, lalu refresh halaman.`;
    $("walletStatus").textContent=msg; log(msg); return;
  }
  try{
    log(`Connect ${name}… approve di popup wallet.`);
    wallet = await BrowserWallet.enable(name); walletName=name;
    const net = await wallet.getNetworkId();
    if(net!==0){ const msg=`Wallet ${name} bukan testnet (networkId ${net}). Ganti network ke Preprod di ${name}, lalu klik Connect lagi.`; $("walletStatus").textContent=msg; log(msg); wallet=null; return; }
    myAddress = await wallet.getChangeAddress();
    myKeyHash = resolvePaymentKeyHash(myAddress);
    if(!$("beneficiary").value) $("beneficiary").value=myAddress;
    window.__vestpayConnected=true;
    $("walletStatus").textContent=`Terhubung: ${name} · ${myAddress}`;
    log(`Connect ${name} OK (preprod). Alamat ${myAddress}`);
    await refreshLocks();
  }catch(e){
    const msg="Connect "+name+" gagal: "+(e?.message||e?.info||JSON.stringify(e))+". Pastikan wallet ter-unlock, network Preprod, dan approve popup connect-nya.";
    $("walletStatus").textContent=msg; log(msg);
  }
}
function detectedWallets(){
  try{ return window.cardano ? Object.keys(window.cardano).filter(k=>typeof window.cardano[k]?.enable==="function") : []; }
  catch(e){ return []; }
}
let walletLogDone=false;
function renderWallets(){
  // Tombol eternl/lace SELALU tampil dan selalu bisa diklik (tidak disabled):
  // klik saat wallet absen menghasilkan pesan error jelas, bukan tombol mati.
  const names = detectedWallets();
  const box=$("wallets"); box.innerHTML="";
  const preferred=["eternl","lace",...names.filter(n=>!["eternl","lace"].includes(n))];
  for(const n of [...new Set(preferred)]){
    const b=document.createElement("button"); b.type="button"; b.dataset.connect=n;
    b.textContent="Connect "+n+(names.includes(n)?"":" (belum terdeteksi)");
    b.onclick=()=>connect(n); box.appendChild(b);
  }
  if(names.length && !walletLogDone){ walletLogDone=true; log("Wallet terdeteksi: "+names.join(", ")); }
}
async function lock(){
  if(!wallet) return log("Connect wallet dulu.");
  try{
    const total = BigInt(Math.round(Number($("amount").value)*1e6));
    const mins = Number($("minutes").value);
    if(total<2000000n) return log("Minimal lock 2 tADA.");
    if(!(mins>=1)) return log("Durasi minimal 1 menit.");
    const beneficiaryAddr=$("beneficiary").value.trim()||myAddress;
    const beneficiaryKey=resolvePaymentKeyHash(beneficiaryAddr);
    const now=Date.now(), start=now, end=now+Math.round(mins*60000), recovery=end+10*60000;
    const datum=datumData(beneficiaryKey,myKeyHash,total,start,end,recovery);
    log(`Build lock ${ada(total)} vesting ${mins} menit, beneficiary ${beneficiaryAddr}`);
    const builder=new TxBuilder({network:"preprod",provider});
    const built=await builder.build([
      output({address:SCRIPT_ADDRESS,value:{lovelace:total},datum:{type:"inline",data:datum},label:"vestpay-lock"})
    ],{payer:wallet});
    log(`Tx lock siap, fee ${ada(built.fee)}. Sign di wallet…`);
    const txHash=await signAndSubmit(built,"Lock");
    log(`LOCK terkirim: ${txHash}`);
    $("lastTx").innerHTML=`Lock tx: <a target="_blank" href="https://preprod.cardanoscan.io/transaction/${txHash}">${txHash}</a>. Tunggu ±30 detik lalu klik Refresh locks, tunggu vesting, lalu Claim.`;
    setTimeout(refreshLocks,30000);
  }catch(e){ log("Lock gagal: "+errText(e)); }
}
function parseDatum(cbor){
  try{
    const d=deserializeDatum(cbor);
    // Mesh deserializeDatum: {constructor, fields:[{constructor,fields:[{bytes}]},...,{list:[...]},{int},...]}
    const f=d.fields;
    const key=x=>x.fields[0].bytes;
    const vest=f[2].list[0].fields;
    return {beneficiary:key(f[0]),locker:key(f[1]),total:BigInt(vest[2].int),start:Number(f[3].int),end:Number(f[4].int),recovery:Number(f[5].int),raw:d};
  }catch(e){ return null; }
}
let locks=[];
async function refreshLocks(){
  try{
    const utxos=await provider.fetchAddressUTxOs(SCRIPT_ADDRESS);
    locks=[];
    for(const u of utxos){
      if(!u.output.plutusData) continue;
      const d=parseDatum(u.output.plutusData); if(!d) continue;
      if(myKeyHash && d.beneficiary!==myKeyHash) continue;
      const locked=BigInt(u.output.amount.find(a=>a.unit==="lovelace")?.quantity||"0");
      locks.push({utxo:u,datum:d,locked});
    }
    const box=$("locks");
    if(!locks.length){ box.textContent=myKeyHash?"Belum ada lock VestPay untuk wallet ini di script address.":"Connect wallet untuk melihat lock milikmu."; return; }
    box.innerHTML=locks.map((x,i)=>{
      const now=Date.now(), d=x.datum;
      const vested=now<=d.start?0n:now>=d.end?d.total:d.total*BigInt(now-d.start)/BigInt(d.end-d.start);
      const claimable=vested-(d.total-x.locked);
      return `<div class="card"><b>Lock #${i+1}</b> ${x.utxo.input.txHash.slice(0,12)}…#${x.utxo.input.outputIndex}<br>
      Terkunci ${ada(x.locked)} dari total ${ada(d.total)} · vested ${ada(vested)} · claimable ±${ada(claimable>0n?claimable:0n)}<br>
      Start ${new Date(d.start).toLocaleTimeString()} · End ${new Date(d.end).toLocaleTimeString()} · Recovery ${new Date(d.recovery).toLocaleTimeString()}<br>
      <button data-claim="${i}">Claim vested</button></div>`;
    }).join("");
    box.querySelectorAll("[data-claim]").forEach(b=>b.onclick=()=>claim(Number(b.dataset.claim)));
    log(`Refresh locks: ${locks.length} lock untuk wallet ini.`);
  }catch(e){ log("Refresh gagal: "+(e?.message||e)); }
}
async function claim(i){
  if(!wallet) return log("Connect wallet dulu.");
  const x=locks[i]; if(!x) return;
  try{
    const d=x.datum;
    const from=Date.now()-30000; // script reads validity lower bound as now
    const vested=from<=d.start?0n:from>=d.end?d.total:d.total*BigInt(from-d.start)/BigInt(d.end-d.start);
    const already=d.total-x.locked;
    const claimable=vested-already;
    if(claimable<=0n) return log("Belum ada yang vested untuk di-claim. Tunggu sebentar lalu Refresh.");
    const required=d.total-vested;
    const parts=[
      spend.plutus({utxo:x.utxo,script:{code:SCRIPT_CODE,version:"V3"},redeemer:{data:mConStr0([])},label:"vestpay-claim"}),
      guard.pubKey({keyHash:myKeyHash}),
      validity({from,until:Date.now()+10*60000})
    ];
    if(from<d.end){
      if(required<1500000n) return log(`Sisa terkunci tinggal ${ada(required)} (<1,5 tADA), tunggu sampai end ${new Date(d.end).toLocaleTimeString()} lalu claim penuh.`);
      parts.push(output({address:SCRIPT_ADDRESS,value:{lovelace:required},datum:{type:"inline",data:datumData(d.beneficiary,d.locker,d.total,d.start,d.end,d.recovery)},label:"vestpay-continuation"}));
    }
    log(`Build claim ±${ada(claimable)}${from<d.end?`, sisa tetap terkunci ${ada(required)}`:" (penuh)"}…`);
    const builder=new TxBuilder({network:"preprod",provider});
    const built=await builder.build(parts,{payer:wallet});
    log(`Tx claim siap, fee ${ada(built.fee)}. Sign di wallet…`);
    const txHash=await signAndSubmit(built,"Claim");
    log(`CLAIM terkirim: ${txHash}`);
    $("lastTx").innerHTML=`Claim tx: <a target="_blank" href="https://preprod.cardanoscan.io/transaction/${txHash}">${txHash}</a>`;
    setTimeout(refreshLocks,30000);
  }catch(e){ log("Claim gagal: "+errText(e)); }
}
$("lock").onclick=lock;
$("refresh").onclick=refreshLocks;
window.__vestpayConnect=connect;
renderWallets();
// Ekstensi wallet sering menyuntik window.cardano sesudah load: poll ulang
// deteksi selama 15 detik agar label tombol/status mengikuti keadaan nyata.
let pollTries=0;
const pollTimer=setInterval(()=>{
  renderWallets();
  if(detectedWallets().length || ++pollTries>=15){
    clearInterval(pollTimer);
    if(!detectedWallets().length && !window.__vestpayConnected)
      log("Tidak ada wallet CIP-30 terdeteksi. Unlock Eternl/Lace di browser ini, set Preprod, refresh.");
  }
},1000);
koios("tip").then(([t])=>log(`Koios preprod tip epoch ${t.epoch_no} block ${t.block_height} (tanpa API key).`)).catch(()=>log("Koios tip tidak terjangkau; params fallback epoch "+FALLBACK_PARAMS.epoch+" siap."));
