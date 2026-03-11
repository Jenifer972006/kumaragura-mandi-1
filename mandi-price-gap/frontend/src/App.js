import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

const API = '/api';
const fmt = (n) => n?.toLocaleString('en-IN') ?? '—';
const fmtRs = (n) => `₹${fmt(Math.round(n ?? 0))}`;

/* ─── GLOBAL STYLES ───────────────────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --soil:    #1e1208;
    --bark:    #5c3317;
    --harvest: #e8a020;
    --harvest2:#d4811a;
    --leaf:    #1a7a3f;
    --sprout:  #3ec46d;
    --sky:     #0f4c75;
    --cream:   #fdf8f0;
    --card:    #ffffff;
    --border:  #ede3d8;
    --muted:   #8a7060;
    --danger:  #c0392b;
    --warn:    #e67e22;
    --radius:  18px;
    --sh:      0 2px 16px rgba(30,18,8,.08);
    --sh-lg:   0 8px 40px rgba(30,18,8,.14);
  }

  html { scroll-behavior: smooth; }
  body { font-family: 'DM Sans', sans-serif; background: var(--cream); color: var(--soil); min-height: 100vh; }
  h1,h2,h3,h4,h5 { font-family: 'Syne', sans-serif; }

  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: #f5ede0; }
  ::-webkit-scrollbar-thumb { background: var(--harvest); border-radius: 99px; }

  @keyframes fadeUp {
    from { opacity:0; transform:translateY(18px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes spin { to { transform:rotate(360deg); } }
  @keyframes float {
    0%,100% { transform:translateY(0px); }
    50%      { transform:translateY(-7px); }
  }
  @keyframes growBar {
    from { transform:scaleX(0); }
    to   { transform:scaleX(1); }
  }
  @keyframes pulse {
    0%,100% { opacity:1; }
    50%      { opacity:.4; }
  }

  .fu  { animation: fadeUp .45s cubic-bezier(.22,1,.36,1) both; }
  .fu1 { animation: fadeUp .45s .08s cubic-bezier(.22,1,.36,1) both; }
  .fu2 { animation: fadeUp .45s .16s cubic-bezier(.22,1,.36,1) both; }
  .fu3 { animation: fadeUp .45s .24s cubic-bezier(.22,1,.36,1) both; }
  .float { animation: float 3.2s ease-in-out infinite; }

  /* Card */
  .card {
    background: var(--card);
    border-radius: var(--radius);
    box-shadow: var(--sh);
    border: 1.5px solid var(--border);
  }
  .card-hover { transition: transform .2s, box-shadow .2s; }
  .card-hover:hover { transform: translateY(-3px); box-shadow: var(--sh-lg); }

  /* Fields bg */
  .field-bg {
    background: linear-gradient(160deg, #0a2e15 0%, #143d22 40%, #0a2240 100%);
  }

  /* Input */
  .inp {
    width: 100%; padding: 13px 16px;
    border: 2px solid var(--border); border-radius: 12px;
    font-family: 'DM Sans', sans-serif; font-size: 14.5px;
    background: #fffcf8; color: var(--soil);
    transition: border-color .18s, box-shadow .18s;
    outline: none; appearance: none;
  }
  .inp:focus { border-color: var(--harvest); box-shadow: 0 0 0 4px rgba(232,160,32,.14); }
  select.inp {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235c3317' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 13px center;
    padding-right: 38px; cursor: pointer;
  }

  /* Buttons */
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    padding: 13px 26px; border-radius: 12px; border: none; cursor: pointer;
    font-family: 'Syne', sans-serif; font-weight: 700; font-size: 14.5px; letter-spacing: .2px;
    transition: all .18s; text-decoration: none; white-space: nowrap;
  }
  .btn:disabled { opacity: .55; cursor: not-allowed; pointer-events: none; }
  .btn-harvest {
    background: linear-gradient(135deg, var(--harvest), var(--harvest2));
    color: #fff; box-shadow: 0 4px 18px rgba(232,160,32,.42);
  }
  .btn-harvest:hover { transform: translateY(-2px); box-shadow: 0 8px 26px rgba(232,160,32,.5); }
  .btn-leaf   { background: linear-gradient(135deg, var(--leaf), #115c2e); color:#fff; box-shadow: 0 4px 16px rgba(26,122,63,.32); }
  .btn-leaf:hover   { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(26,122,63,.38); }
  .btn-sky    { background: linear-gradient(135deg, #0f4c75, #0a3258); color:#fff; }
  .btn-ghost  { background: rgba(255,255,255,.12); color:#fff; border: 1.5px solid rgba(255,255,255,.28); }
  .btn-ghost:hover  { background: rgba(255,255,255,.22); }
  .btn-ink    { background: var(--soil); color:#fff; }
  .btn-ink:hover    { background: #2d1e10; transform: translateY(-1px); }
  .btn-whatsapp { background: linear-gradient(135deg,#25D366,#128C7E); color:#fff; box-shadow: 0 4px 16px rgba(37,211,102,.32); }
  .btn-whatsapp:hover { transform: translateY(-2px); }

  /* Tag pill */
  .tag {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 11px; border-radius: 99px;
    font-size: 12px; font-weight: 600; font-family: 'Syne', sans-serif;
  }
  .tag-g  { background:#dcfce7; color:#166534; }
  .tag-r  { background:#fee2e2; color:#991b1b; }
  .tag-y  { background:#fef9c3; color:#854d0e; }
  .tag-b  { background:#dbeafe; color:#1e40af; }
  .tag-o  { background:#ffedd5; color:#9a3412; }

  /* Table */
  .tbl { width:100%; border-collapse:collapse; }
  .tbl th { background:#f7efe6; color:var(--bark); font-family:'Syne',sans-serif; font-size:11.5px; text-transform:uppercase; letter-spacing:.6px; padding:10px 14px; text-align:left; }
  .tbl td { padding:11px 14px; border-bottom:1px solid #f7efe6; font-size:14px; }
  .tbl tr:last-child td { border:none; }
  .tbl tr:hover td { background:#fffcf8; }

  /* Progress */
  .prog { height:7px; background:#f0e4d6; border-radius:99px; overflow:hidden; }
  .prog-fill { height:100%; border-radius:99px; transform-origin:left; animation: growBar .7s ease both; }

  /* Toggle */
  .toggle-track { width:50px; height:27px; border-radius:99px; border:none; cursor:pointer; padding:3px; display:flex; transition:background .2s; }
  .toggle-thumb { width:21px; height:21px; background:#fff; border-radius:50%; box-shadow:0 1px 5px rgba(0,0,0,.25); transition:transform .2s; }
`;

function StyleTag() {
  useEffect(() => {
    const s = document.createElement('style');
    s.innerHTML = GLOBAL_CSS;
    document.head.appendChild(s);
    return () => document.head.removeChild(s);
  }, []);
  return null;
}

/* ─── SPINNER ─────────────────────────────────────────────────────────────── */
function Spinner() {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'64px 0', gap:18 }}>
      <div style={{ position:'relative', width:52, height:52 }}>
        <div style={{ position:'absolute', inset:0, border:'3px solid #f0e4d6', borderRadius:'50%' }} />
        <div style={{ position:'absolute', inset:0, border:'3px solid transparent', borderTopColor:'var(--harvest)', borderRadius:'50%', animation:'spin .75s linear infinite' }} />
        <span style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>🌾</span>
      </div>
      <p style={{ color:'var(--muted)', fontWeight:500, fontSize:14 }}>Analysing mandi data…</p>
    </div>
  );
}

/* ─── LOGIN PAGE ──────────────────────────────────────────────────────────── */
function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ name:'', mobile:'', district:'' });
  const [err, setErr]   = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setErr('');
    if (!form.name || !form.mobile || !form.district) { setErr('Please fill all fields'); return; }
    if (form.mobile.replace(/\D/g,'').length < 10) { setErr('Enter a valid 10-digit mobile number'); return; }
    setBusy(true);
    try { const r = await axios.post(`${API}/login`, form); onLogin(r.data.farmer); }
    catch(e) { setErr(e.response?.data?.error || 'Login failed. Check backend is running.'); }
    setBusy(false);
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', fontFamily:"'DM Sans',sans-serif" }}>
      <StyleTag />

      {/* ── LEFT: hero panel ── */}
      <div className="field-bg" style={{ flex:'0 0 46%', padding:'56px 60px', display:'flex', flexDirection:'column', justifyContent:'space-between', position:'relative', overflow:'hidden' }}>
        {/* decorative blobs */}
        <div style={{ position:'absolute', top:-100, right:-100, width:340, height:340, borderRadius:'50%', background:'rgba(232,160,32,.10)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', bottom:-80, left:-80, width:260, height:260, borderRadius:'50%', background:'rgba(62,196,109,.07)', pointerEvents:'none' }} />

        {/* Logo */}
        <div className="fu" style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ width:42, height:42, background:'linear-gradient(135deg,var(--harvest),var(--harvest2))', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>🌾</div>
          <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:18, color:'#fff', letterSpacing:.3 }}>Mandi Price Gap</span>
        </div>

        {/* Headline */}
        <div className="fu1">
          <h1 style={{ fontSize:'clamp(30px,3.5vw,50px)', fontWeight:800, color:'#fff', lineHeight:1.18, marginBottom:18 }}>
            Smart Pricing<br/>
            <span style={{ color:'var(--harvest)' }}>for Every</span><br/>
            Farmer 🌱
          </h1>
          <p style={{ color:'rgba(255,255,255,.60)', fontSize:15, lineHeight:1.72, maxWidth:370 }}>
            Real-time mandi prices, AI sell/wait advice, oversupply alerts and profit calculation — all in one free tool.
          </p>
          <p style={{ color:'rgba(255,255,255,.35)', fontSize:13, marginTop:10, fontStyle:'italic' }}>किसान का डिजिटल साथी।</p>
        </div>

        {/* Stats */}
        <div className="fu2" style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
          {[['7,600+','Mandi Records'],['150+','Crops'],['20+','States']].map(([n,l]) => (
            <div key={l} style={{ background:'rgba(255,255,255,.07)', borderRadius:14, padding:'16px 14px', border:'1px solid rgba(255,255,255,.10)', textAlign:'center' }}>
              <p style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:'var(--harvest)' }}>{n}</p>
              <p style={{ color:'rgba(255,255,255,.45)', fontSize:11.5, marginTop:3 }}>{l}</p>
            </div>
          ))}
        </div>

        <p style={{ color:'rgba(255,255,255,.22)', fontSize:11.5 }}>Data sourced from Agmarknet · data.gov.in</p>
      </div>

      {/* ── RIGHT: login form ── */}
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'48px', background:'var(--cream)' }}>
        <div style={{ width:'100%', maxWidth:400 }} className="fu">
          <h2 style={{ fontSize:26, fontWeight:800, color:'var(--soil)', marginBottom:6 }}>Welcome Back 👋</h2>
          <p style={{ color:'var(--muted)', marginBottom:32, fontSize:14.5 }}>Enter your details to continue</p>

          {err && (
            <div style={{ background:'#fee2e2', border:'1.5px solid #fca5a5', borderRadius:12, padding:'12px 16px', marginBottom:18, color:'#991b1b', fontSize:13.5, display:'flex', gap:8 }}>
              ⚠️ {err}
            </div>
          )}

          <div style={{ display:'flex', flexDirection:'column', gap:15 }}>
            {[
              { k:'name',     l:'Your Name / आपका नाम',    p:'e.g., Rajesh Kumar',        i:'👤' },
              { k:'mobile',   l:'Mobile Number / मोबाइल',   p:'10-digit mobile',           i:'📱' },
              { k:'district', l:'District / जिला',          p:'e.g., Jodhpur, Salem…',     i:'📍' },
            ].map(f => (
              <div key={f.k}>
                <label style={{ display:'block', fontSize:13, fontWeight:600, color:'var(--bark)', marginBottom:6 }}>{f.l}</label>
                <div style={{ position:'relative' }}>
                  <span style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', fontSize:16, zIndex:1 }}>{f.i}</span>
                  <input className="inp" style={{ paddingLeft:40 }} placeholder={f.p}
                    maxLength={f.k==='mobile'?10:undefined} value={form[f.k]}
                    onChange={e => setForm({...form,[f.k]:f.k==='mobile'?e.target.value.replace(/\D/g,''):e.target.value})}
                    onKeyDown={e => e.key==='Enter' && go()} />
                </div>
              </div>
            ))}
          </div>

          <button className="btn btn-harvest" style={{ width:'100%', marginTop:26, fontSize:16, padding:'16px 0', borderRadius:13 }} onClick={go} disabled={busy}>
            {busy
              ? <><span style={{ animation:'spin .7s linear infinite', display:'inline-block' }}>⏳</span> Logging in…</>
              : <><span>🚀</span> Login &amp; Get Started</>}
          </button>

          <p style={{ textAlign:'center', fontSize:12, color:'#b0907a', marginTop:18 }}>
            No registration required · Free for all farmers
          </p>

          {/* feature pills */}
          <div style={{ display:'flex', flexWrap:'wrap', gap:7, marginTop:26, justifyContent:'center' }}>
            {['🔮 Price Forecast','⚠️ Oversupply Alert','💰 Profit Calc','📱 WhatsApp Share','🧊 Cold Storage'].map(t => (
              <span key={t} style={{ fontSize:12, background:'#f5ede0', color:'var(--bark)', padding:'5px 12px', borderRadius:99, fontWeight:500 }}>{t}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── HEADER ──────────────────────────────────────────────────────────────── */
function Header({ farmer, activeTab, setActiveTab, onLogout }) {
  const tabs = [
    { id:'predict', label:'🔮 Predict' },
    { id:'compare', label:'📊 Compare' },
    { id:'validate', label:'🔬 Validate' },
  ];
  return (
    <header style={{ background:'linear-gradient(135deg,#0a2e15 0%,#143d22 55%,#0a2240 100%)', position:'sticky', top:0, zIndex:100, boxShadow:'0 4px 28px rgba(0,0,0,.28)' }}>
      <div style={{ maxWidth:1140, margin:'0 auto', padding:'0 28px', display:'flex', alignItems:'center', gap:20 }}>

        <div style={{ display:'flex', alignItems:'center', gap:10, padding:'14px 0', flexShrink:0 }}>
          <div style={{ width:36, height:36, background:'linear-gradient(135deg,var(--harvest),var(--harvest2))', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>🌾</div>
          <div>
            <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:14.5, color:'#fff', lineHeight:1.1 }}>Mandi Price Gap</p>
            <p style={{ fontSize:10, color:'rgba(255,255,255,.42)' }}>किसान का साथी</p>
          </div>
        </div>

        <nav style={{ display:'flex', gap:4, flex:1, justifyContent:'center' }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{ padding:'8px 22px', borderRadius:99, border:'none', cursor:'pointer',
                fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:13,
                background: activeTab===t.id ? 'rgba(232,160,32,1)' : 'rgba(255,255,255,.09)',
                color: activeTab===t.id ? '#fff' : 'rgba(255,255,255,.65)',
                transition:'all .18s', letterSpacing:.2 }}>
              {t.label}
            </button>
          ))}
        </nav>

        <div style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
          <div style={{ background:'rgba(255,255,255,.09)', borderRadius:10, padding:'7px 14px', display:'flex', alignItems:'center', gap:9 }}>
            <div style={{ width:27, height:27, background:'var(--harvest)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, color:'#fff', flexShrink:0 }}>
              {farmer.name[0].toUpperCase()}
            </div>
            <div>
              <p style={{ fontSize:12, fontWeight:600, color:'#fff', lineHeight:1 }}>{farmer.name}</p>
              <p style={{ fontSize:10, color:'rgba(255,255,255,.42)', marginTop:1 }}>📍 {farmer.district}</p>
            </div>
          </div>
          <button className="btn btn-ghost" style={{ padding:'8px 14px', fontSize:12.5 }} onClick={onLogout}>Logout</button>
        </div>
      </div>
    </header>
  );
}

/* ─── CROP FORM ───────────────────────────────────────────────────────────── */
function CropForm({ farmer, onResult, onLoading }) {
  const [form, setForm] = useState({ commodity:'', state:'', district:farmer.district||'', quantity:'', input_cost:'', cold_storage:false, language:'both' });
  const [commodities, setCommodities] = useState([]);
  const [states, setStates] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    axios.get(`${API}/commodities`).then(r => setCommodities(r.data.commodities)).catch(()=>{});
    axios.get(`${API}/states`).then(r => setStates(r.data.states)).catch(()=>{});
  }, []);

  const go = async () => {
    setErr('');
    if (!form.commodity || !form.quantity || !form.input_cost) { setErr('Please fill crop, quantity and input cost (marked *)'); return; }
    onLoading(true);
    try {
      const r = await axios.post(`${API}/predict`, { ...form, farmer_name:farmer.name, quantity:parseFloat(form.quantity), input_cost:parseFloat(form.input_cost) });
      onResult(r.data, form);
    } catch(e) { setErr(e.response?.data?.error || 'Prediction failed. Is the backend running on port 5000?'); }
    onLoading(false);
  };

  return (
    <div className="card fu" style={{ padding:'30px 32px', marginBottom:24 }}>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:26 }}>
        <div style={{ width:42, height:42, background:'linear-gradient(135deg,var(--leaf),#0d5a2c)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', fontSize:19 }}>📋</div>
        <div>
          <h2 style={{ fontSize:19, fontWeight:800, color:'var(--soil)' }}>Crop Details</h2>
          <p style={{ fontSize:12.5, color:'var(--muted)', marginTop:2 }}>फसल की जानकारी दर्ज करें</p>
        </div>
      </div>

      {err && (
        <div style={{ background:'#fee2e2', border:'1.5px solid #fca5a5', borderRadius:11, padding:'11px 16px', marginBottom:18, color:'#991b1b', fontSize:13.5, display:'flex', gap:8 }}>
          ⚠️ {err}
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
        {/* Crop */}
        <div>
          <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:'var(--bark)', marginBottom:6 }}>Crop / फसल *</label>
          <div style={{ position:'relative' }}>
            <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', fontSize:15, zIndex:1 }}>🌿</span>
            <select className="inp" style={{ paddingLeft:38 }} value={form.commodity} onChange={e=>setForm({...form,commodity:e.target.value})}>
              <option value="">Select Crop</option>
              {commodities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        {/* State */}
        <div>
          <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:'var(--bark)', marginBottom:6 }}>State / राज्य</label>
          <div style={{ position:'relative' }}>
            <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', fontSize:15, zIndex:1 }}>🗺️</span>
            <select className="inp" style={{ paddingLeft:38 }} value={form.state} onChange={e=>setForm({...form,state:e.target.value})}>
              <option value="">Select State</option>
              {states.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {/* District */}
        <div>
          <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:'var(--bark)', marginBottom:6 }}>District / जिला *</label>
          <div style={{ position:'relative' }}>
            <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', fontSize:15, zIndex:1 }}>📍</span>
            <input className="inp" style={{ paddingLeft:38 }} placeholder="Your district" value={form.district} onChange={e=>setForm({...form,district:e.target.value})} />
          </div>
        </div>
        {/* Quantity */}
        <div>
          <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:'var(--bark)', marginBottom:6 }}>Quantity (Quintals) *</label>
          <div style={{ position:'relative' }}>
            <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', fontSize:15, zIndex:1 }}>⚖️</span>
            <input className="inp" style={{ paddingLeft:38 }} type="number" placeholder="e.g., 10" min="1" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})} />
          </div>
        </div>
        {/* Input cost */}
        <div>
          <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:'var(--bark)', marginBottom:6 }}>Input Cost / Quintal (₹) *</label>
          <div style={{ position:'relative' }}>
            <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', fontSize:15, zIndex:1 }}>💵</span>
            <input className="inp" style={{ paddingLeft:38 }} type="number" placeholder="e.g., 1500" min="0" value={form.input_cost} onChange={e=>setForm({...form,input_cost:e.target.value})} />
          </div>
        </div>
        {/* Language */}
        <div>
          <label style={{ display:'block', fontSize:12.5, fontWeight:600, color:'var(--bark)', marginBottom:6 }}>Message Language 🗣️</label>
          <select className="inp" value={form.language} onChange={e=>setForm({...form,language:e.target.value})}>
            <option value="both">Hindi + English</option>
            <option value="hindi">हिंदी Hindi</option>
            <option value="english">English</option>
          </select>
        </div>
      </div>

      {/* Cold storage */}
      <div style={{ marginTop:18, display:'flex', alignItems:'center', gap:14, background:'#eff8ff', borderRadius:13, padding:'14px 18px', border:'1.5px solid #bae6fd' }}>
        <button
          className="toggle-track"
          onClick={() => setForm({...form,cold_storage:!form.cold_storage})}
          style={{ background: form.cold_storage ? '#0ea5e9' : '#cbd5e1', flexShrink:0 }}>
          <div className="toggle-thumb" style={{ transform: form.cold_storage ? 'translateX(23px)' : 'translateX(0)' }} />
        </button>
        <div style={{ flex:1 }}>
          <p style={{ fontWeight:600, fontSize:14, color:'#075985' }}>🧊 Cold Storage Available</p>
          <p style={{ fontSize:12, color:'#38bdf8', marginTop:2 }}>Enables cold storage profit calculator</p>
        </div>
        {form.cold_storage && <span className="tag tag-b">✓ Enabled</span>}
      </div>

      <button className="btn btn-harvest" style={{ marginTop:24, width:'100%', fontSize:16, padding:'17px 0', borderRadius:13 }} onClick={go}>
        ✨ Get Smart Prediction &amp; Market Analysis
      </button>
    </div>
  );
}

/* ─── SUMMARY BANNER ──────────────────────────────────────────────────────── */
function SummaryBanner({ result }) {
  const { summary:s } = result;
  const isSell = s.decision === 'SELL_NOW';
  return (
    <div style={{ background:'linear-gradient(135deg,#0a2e15,#143d22,#0a2240)', borderRadius:20, padding:'22px 32px', marginBottom:20, position:'relative', overflow:'hidden' }}>
      <div style={{ position:'absolute', top:-50, right:-50, width:200, height:200, borderRadius:'50%', background:'rgba(232,160,32,.08)', pointerEvents:'none' }} />
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, position:'relative' }}>
        {[
          { icon:'🌿', label:'Crop',         value:s.commodity },
          { icon:'💰', label:"Today's Price", value:`₹${fmt(Math.round(s.today_price))}/qtl` },
          { icon:'🏪', label:'Best Market',   value:s.best_market },
          { icon:isSell?'💵':'⏳', label:'Decision', value:isSell?'SELL NOW':'WAIT' },
        ].map(item => (
          <div key={item.label} style={{ textAlign:'center', padding:'4px 0' }}>
            <p style={{ fontSize:22, marginBottom:6 }}>{item.icon}</p>
            <p style={{ fontFamily:"'Syne',sans-serif", fontSize:15, fontWeight:800, color:'#fff', lineHeight:1.2 }}>{item.value}</p>
            <p style={{ fontSize:11, color:'rgba(255,255,255,.42)', marginTop:4 }}>{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── PRICE CARD ──────────────────────────────────────────────────────────── */
function PriceCard({ result }) {
  const { price_prediction:pp, oversupply, breakeven } = result;
  const up = pp.day7 >= pp.today;
  const trendPct = (((pp.day7 - pp.today) / pp.today) * 100).toFixed(1);

  const areaData = [
    { day:'Today', price:pp.today },
    { day:'3 Days', price:pp.day3 },
    { day:'7 Days', price:pp.day7 },
  ];

  return (
    <div className="card fu" style={{ padding:'26px 28px', marginBottom:18 }}>
      {/* header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:38, height:38, background:'linear-gradient(135deg,var(--harvest),var(--harvest2))', borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>📈</div>
          <div>
            <h3 style={{ fontSize:17, fontWeight:800, color:'var(--soil)' }}>Price Forecast</h3>
            <p style={{ fontSize:11.5, color:'var(--muted)' }}>मूल्य पूर्वानुमान</p>
          </div>
        </div>
        <span className={`tag ${up?'tag-g':'tag-r'}`}>{up?`📈 +${trendPct}%`:`📉 ${trendPct}%`} in 7 days</span>
      </div>

      {/* oversupply */}
      {oversupply.detected && (
        <div style={{ background:'linear-gradient(135deg,#fff7ed,#ffedd5)', border:'2px solid #fed7aa', borderRadius:13, padding:'14px 18px', marginBottom:18, display:'flex', gap:12 }}>
          <span style={{ fontSize:26, flexShrink:0 }}>⚠️</span>
          <div>
            <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:'#9a3412', fontSize:14.5 }}>Oversupply Alert! / अधिक आपूर्ति!</p>
            <p style={{ color:'#c2410c', fontSize:13, marginTop:3, lineHeight:1.6 }}>{oversupply.alert}</p>
            <p style={{ fontSize:11.5, color:'#ea580c', marginTop:5 }}>Z-Score: <strong>{oversupply.z_score}</strong> (threshold: 1.5)</p>
          </div>
        </div>
      )}

      {/* 3 price boxes */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:20 }}>
        {[
          { label:'Today / आज', price:pp.today, bg:'linear-gradient(135deg,var(--leaf),#0d5a2c)', sh:'0 4px 16px rgba(26,122,63,.30)' },
          { label:'3 Days / 3 दिन', price:pp.day3, bg:'linear-gradient(135deg,#0f4c75,#0a3258)', sh:'0 4px 16px rgba(15,76,117,.28)' },
          { label:'7 Days / 7 दिन', price:pp.day7, bg:'linear-gradient(135deg,#6d28d9,#4c1d95)', sh:'0 4px 16px rgba(109,40,217,.28)' },
        ].map(d => (
          <div key={d.label} style={{ background:d.bg, borderRadius:13, padding:'18px 14px', textAlign:'center', color:'#fff', boxShadow:d.sh }}>
            <p style={{ fontSize:10.5, opacity:.7, marginBottom:5, textTransform:'uppercase', letterSpacing:.5 }}>{d.label}</p>
            <p style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, lineHeight:1 }}>₹{fmt(Math.round(d.price))}</p>
            <p style={{ fontSize:11, opacity:.55, marginTop:4 }}>per quintal</p>
          </div>
        ))}
      </div>

      {/* Area chart */}
      <ResponsiveContainer width="100%" height={150}>
        <AreaChart data={areaData} margin={{ top:5, right:8, bottom:0, left:8 }}>
          <defs>
            <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={up?'#16a34a':'#ef4444'} stopOpacity={.22}/>
              <stop offset="95%" stopColor={up?'#16a34a':'#ef4444'} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0e4d6" />
          <XAxis dataKey="day" tick={{ fontSize:11.5, fill:'var(--muted)', fontFamily:"'DM Sans',sans-serif" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize:11, fill:'var(--muted)' }} axisLine={false} tickLine={false} tickFormatter={v=>`₹${(v/1000).toFixed(1)}k`} />
          <Tooltip contentStyle={{ fontFamily:"'DM Sans',sans-serif", border:'1px solid var(--border)', borderRadius:9, fontSize:13 }}
            formatter={v=>[`₹${fmt(Math.round(v))}/qtl`,'Price']} />
          <Area type="monotone" dataKey="price" stroke={up?'#16a34a':'#ef4444'} strokeWidth={2.5} fill="url(#pg)"
            dot={{ r:5, fill:up?'#16a34a':'#ef4444', strokeWidth:2, stroke:'#fff' }} />
        </AreaChart>
      </ResponsiveContainer>

      {/* mini stats */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginTop:16 }}>
        {[
          { l:'Price Range', v:`₹${fmt(pp.min_price)} – ₹${fmt(pp.max_price)}` },
          { l:'Risk Rate', v:`${pp.risk_rate}%`, c:pp.risk_rate>30?'#c0392b':'#16a34a' },
          { l:'Data Points', v:`${pp.sample_size} records` },
        ].map(s => (
          <div key={s.l} style={{ background:'#fdf8f4', borderRadius:10, padding:'12px 14px', border:'1.5px solid var(--border)' }}>
            <p style={{ fontSize:11, color:'var(--muted)', marginBottom:3 }}>{s.l}</p>
            <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:13.5, color:s.c||'var(--soil)' }}>{s.v}</p>
          </div>
        ))}
      </div>

      {/* break-even */}
      <div style={{ marginTop:16, background:breakeven.profitable?'linear-gradient(135deg,#f0fdf4,#dcfce7)':'linear-gradient(135deg,#fff1f2,#fee2e2)',
        border:`2px solid ${breakeven.profitable?'#86efac':'#fca5a5'}`, borderRadius:13, padding:'16px 18px',
        display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:15, color:breakeven.profitable?'#166534':'#991b1b' }}>
            {breakeven.profitable?'✅ PROFIT':'🔴 LOSS'} — Break-even Check
          </p>
          <p style={{ fontSize:12.5, color:'#6b7280', marginTop:4 }}>
            Sell ₹{fmt(breakeven.predicted_price)} vs input cost ₹{fmt(breakeven.input_cost)}/qtl
          </p>
        </div>
        <div style={{ textAlign:'right' }}>
          <p style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:breakeven.profitable?'#16a34a':'#c0392b' }}>
            {breakeven.profitable?'+':''}{fmtRs(breakeven.margin)}
          </p>
          <p style={{ fontSize:11, color:'var(--muted)' }}>per quintal</p>
        </div>
      </div>
    </div>
  );
}

/* ─── SELL ADVISOR ────────────────────────────────────────────────────────── */
function SellAdvisor({ advice, cold_storage }) {
  const isSell = advice.decision === 'SELL_NOW';
  return (
    <div className="fu1" style={{ marginBottom:18 }}>
      <div style={{ background:isSell?'linear-gradient(135deg,#1a7a3f,#0d5a2c)':'linear-gradient(135deg,#0f4c75,#0a3258)',
        borderRadius:20, padding:'26px 28px', color:'#fff', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:-40, right:-40, width:180, height:180, borderRadius:'50%', background:'rgba(255,255,255,.05)', pointerEvents:'none' }} />

        <div style={{ display:'flex', gap:18, alignItems:'flex-start' }}>
          <span style={{ fontSize:48, lineHeight:1, flexShrink:0 }} className="float">{isSell?'💰':'⏳'}</span>
          <div style={{ flex:1 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8, flexWrap:'wrap' }}>
              <h3 style={{ fontSize:26, fontWeight:800 }}>{isSell?'SELL NOW!':'WAIT!'}</h3>
              <span style={{ background:'rgba(255,255,255,.18)', padding:'3px 12px', borderRadius:99, fontSize:12, fontWeight:600 }}>{isSell?'अभी बेचें':'रुकें'}</span>
            </div>
            <p style={{ opacity:.9, fontSize:14.5, lineHeight:1.7 }}>{advice.reason}</p>
            {!isSell && advice.extra_rupees > 0 && (
              <div style={{ marginTop:14, display:'inline-flex', gap:10, alignItems:'center', background:'rgba(255,255,255,.14)', borderRadius:11, padding:'11px 18px' }}>
                <span style={{ fontSize:20 }}>💵</span>
                <div>
                  <p style={{ fontSize:11, opacity:.7 }}>Expected extra earnings</p>
                  <p style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800 }}>+₹{fmt(Math.round(advice.extra_rupees))}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginTop:22, borderTop:'1px solid rgba(255,255,255,.15)', paddingTop:18 }}>
          {[['🗓️','Hold Period',`${advice.holding_days} days`],['🧾','Storage Cost',`-${fmtRs(advice.storage_cost)}`],['📈','Expected Gain',`${advice.expected_gain>0?'+':''}${fmtRs(advice.expected_gain)}`]].map(([i,l,v])=>(
            <div key={l} style={{ textAlign:'center', background:'rgba(255,255,255,.09)', borderRadius:11, padding:'13px 8px' }}>
              <p style={{ fontSize:17, marginBottom:4 }}>{i}</p>
              <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:15 }}>{v}</p>
              <p style={{ fontSize:11, opacity:.58, marginTop:2 }}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {cold_storage && (
        <div style={{ background:'linear-gradient(135deg,#eff6ff,#dbeafe)', border:'2px solid #93c5fd', borderRadius:14, padding:'16px 22px', marginTop:12 }}>
          <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:12 }}>
            <span style={{ fontSize:22 }}>🧊</span>
            <h4 style={{ fontFamily:"'Syne',sans-serif", fontSize:15, fontWeight:800, color:'#1e40af' }}>Cold Storage Calculator</h4>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10 }}>
            {[['Optimal Days',`${cold_storage.recommended_days} days`,'#1d4ed8'],
              ['Price at Optimal',fmtRs(cold_storage.price_at_optimal),'#0369a1'],
              ['Net Extra Gain',`+${fmtRs(cold_storage.net_extra_gain)}`,'#065f46']].map(([l,v,c])=>(
              <div key={l} style={{ background:'rgba(255,255,255,.55)', borderRadius:10, padding:'11px 13px', textAlign:'center' }}>
                <p style={{ fontSize:11, color:'#3b82f6', marginBottom:4 }}>{l}</p>
                <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:14, color:c }}>{v}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── MARKET RANKER ───────────────────────────────────────────────────────── */
function MarketRanker({ markets }) {
  const medals = ['🥇','🥈','🥉'];
  const borders = ['#fde68a','#e5e7eb','#d6c3b0'];
  const bgs     = ['#fffbeb','#f9fafb','#fdf8f4'];

  return (
    <div className="card fu2" style={{ padding:'26px 28px', marginBottom:18 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:22 }}>
        <div style={{ width:38, height:38, background:'linear-gradient(135deg,#f59e0b,#d97706)', borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>🏪</div>
        <div>
          <h3 style={{ fontSize:17, fontWeight:800, color:'var(--soil)' }}>Top 3 Markets</h3>
          <p style={{ fontSize:11.5, color:'var(--muted)' }}>सर्वश्रेष्ठ मंडियां — by Net Profit</p>
        </div>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        {markets.map((m, i) => (
          <div key={i} style={{ borderRadius:14, border:`2px solid ${borders[i]}`, overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 18px', background:bgs[i] }}>
              <div style={{ display:'flex', alignItems:'center', gap:11 }}>
                <span style={{ fontSize:24, flexShrink:0 }}>{medals[i]}</span>
                <div>
                  <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:14.5, color:'var(--soil)' }}>{m.market}</p>
                  <p style={{ fontSize:12, color:'var(--muted)' }}>📍 {m.district}, {m.state}</p>
                  {m.oversupply_risk && <span className="tag tag-o" style={{ marginTop:4, display:'inline-flex' }}>⚠️ Oversupply Risk</span>}
                </div>
              </div>
              <div style={{ textAlign:'right' }}>
                <p style={{ fontSize:11, color:'var(--muted)' }}>Net Profit</p>
                <p style={{ fontFamily:"'Syne',sans-serif", fontSize:21, fontWeight:800, color:m.net_profit>0?'#16a34a':'#c0392b' }}>{fmtRs(m.net_profit)}</p>
              </div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', borderTop:`1.5px solid ${borders[i]}` }}>
              {[['Modal Price',fmtRs(m.modal_price),'#0f4c75'],['Transport',`-${fmtRs(m.transport_cost)}`,'#9a3412'],['Profit/Qtl',fmtRs(m.profit_per_quintal),'#16a34a']].map(([l,v,c])=>(
                <div key={l} style={{ padding:'11px 14px', textAlign:'center', borderRight:`1px solid ${borders[i]}` }}>
                  <p style={{ fontSize:11, color:'var(--muted)', marginBottom:2 }}>{l}</p>
                  <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:13.5, color:c }}>{v}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── PROFIT CALCULATOR ───────────────────────────────────────────────────── */
function ProfitCalculator({ result, form }) {
  const { price_prediction:pp, net_profit, transport_cost, profit_improvement } = result;
  const qty = parseFloat(form.quantity||1);
  const ic  = parseFloat(form.input_cost||0);
  const rev = pp.today * qty;
  const tic = ic * qty;

  const bars = [
    { name:'Revenue',   value:Math.round(rev),            color:'#16a34a' },
    { name:'Input Cost',value:Math.round(tic),            color:'#ef4444' },
    { name:'Transport', value:Math.round(transport_cost), color:'#f97316' },
    { name:'Net Profit',value:Math.round(net_profit),     color:'#3b82f6' },
  ];

  return (
    <div className="card fu3" style={{ padding:'26px 28px', marginBottom:18 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:22 }}>
        <div style={{ width:38, height:38, background:'linear-gradient(135deg,#3b82f6,#1d4ed8)', borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>💹</div>
        <div>
          <h3 style={{ fontSize:17, fontWeight:800, color:'var(--soil)' }}>Profit Calculator</h3>
          <p style={{ fontSize:11.5, color:'var(--muted)' }}>लाभ कैलकुलेटर</p>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:20 }}>
        {bars.map(b => (
          <div key={b.name} className="card-hover" style={{ background:'#fdf8f4', borderRadius:12, padding:'16px 18px', border:'1.5px solid var(--border)' }}>
            <p style={{ fontSize:12, color:'var(--muted)', marginBottom:5 }}>{b.name}</p>
            <p style={{ fontFamily:"'Syne',sans-serif", fontSize:21, fontWeight:800, color:b.color }}>{fmtRs(b.value)}</p>
            <div className="prog" style={{ marginTop:10 }}>
              <div className="prog-fill" style={{ width:`${Math.min(100,(Math.abs(b.value)/Math.max(rev,1))*100)}%`, background:b.color }} />
            </div>
          </div>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={bars} margin={{ top:5, right:8, bottom:0, left:8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0e4d6" />
          <XAxis dataKey="name" tick={{ fontSize:12, fill:'var(--muted)', fontFamily:"'DM Sans',sans-serif" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize:11, fill:'var(--muted)' }} axisLine={false} tickLine={false} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`} />
          <Tooltip contentStyle={{ fontFamily:"'DM Sans',sans-serif", borderRadius:10, fontSize:13, border:'1px solid var(--border)' }} formatter={v=>[fmtRs(v),'']} />
          <Bar dataKey="value" radius={[7,7,0,0]}>
            {bars.map((b,i) => <Cell key={i} fill={b.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div style={{ marginTop:18, background:'#fdf8f4', border:'1.5px solid var(--border)', borderRadius:12, padding:'13px 17px' }}>
        <p style={{ fontSize:11, fontFamily:"'Syne',sans-serif", textTransform:'uppercase', letterSpacing:.5, color:'var(--muted)', marginBottom:5 }}>Net Profit Formula</p>
        <p style={{ fontFamily:'monospace', fontSize:13, color:'var(--bark)', lineHeight:1.8 }}>
          Net Profit = Price × Qty − Transport − Input<br/>
          = {fmtRs(pp.today)} × {qty} − {fmtRs(transport_cost)} − {fmtRs(tic)} = <strong style={{color:'var(--leaf)'}}>{fmtRs(net_profit)}</strong>
        </p>
      </div>

      {profit_improvement > 0 && (
        <div style={{ marginTop:14, background:'linear-gradient(135deg,#f0fdf4,#dcfce7)', border:'2px solid #86efac', borderRadius:12, padding:'13px 18px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <p style={{ fontSize:14, color:'#166534' }}>📈 Profit improvement over local selling</p>
          <p style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:'#16a34a' }}>+{profit_improvement}%</p>
        </div>
      )}
    </div>
  );
}

/* ─── WHATSAPP SHARE ──────────────────────────────────────────────────────── */
function WhatsAppShare({ message }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(message).then(() => { setCopied(true); setTimeout(()=>setCopied(false),2200); });
  return (
    <div className="card fu" style={{ padding:'26px 28px', marginBottom:18 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:18 }}>
        <div style={{ width:38, height:38, background:'linear-gradient(135deg,#25D366,#128C7E)', borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>📱</div>
        <div>
          <h3 style={{ fontSize:17, fontWeight:800, color:'var(--soil)' }}>WhatsApp / SMS Share</h3>
          <p style={{ fontSize:11.5, color:'var(--muted)' }}>One-tap bilingual message</p>
        </div>
      </div>

      <div style={{ background:'#f0f4f0', borderRadius:13, padding:'16px 18px', fontFamily:'monospace', fontSize:13, whiteSpace:'pre-wrap', color:'#2d3748', lineHeight:1.75, border:'1.5px solid #d1e8d8', maxHeight:190, overflowY:'auto' }}>
        {message}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginTop:15 }}>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="btn btn-whatsapp"
          style={{ textDecoration:'none', padding:'14px', fontSize:14 }}>
          📱 Share on WhatsApp
        </a>
        <button className="btn btn-ink" style={{ padding:'14px', fontSize:14 }} onClick={copy}>
          {copied ? '✅ Copied!' : '📋 Copy Message'}
        </button>
      </div>
    </div>
  );
}

/* ─── MARKET COMPARISON ───────────────────────────────────────────────────── */
function MarketComparison({ commodity, state }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!commodity) return;
    setLoading(true);
    axios.post(`${API}/market_comparison`, { commodity, state })
      .then(r => setData(r.data.comparison))
      .catch(()=>{})
      .finally(()=>setLoading(false));
  }, [commodity, state]);

  if (!commodity) return (
    <div style={{ textAlign:'center', padding:'80px 20px', color:'var(--muted)' }}>
      <div style={{ fontSize:52, marginBottom:14 }}>📊</div>
      <p style={{ fontSize:16 }}>First run a prediction to compare markets</p>
    </div>
  );
  if (loading) return <Spinner />;

  return (
    <div className="card fu" style={{ padding:'26px 28px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:22 }}>
        <div style={{ width:38, height:38, background:'linear-gradient(135deg,#8b5cf6,#6d28d9)', borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>📊</div>
        <div>
          <h3 style={{ fontSize:17, fontWeight:800 }}>Market Comparison — {commodity}</h3>
          <p style={{ fontSize:11.5, color:'var(--muted)' }}>मंडी तुलना</p>
        </div>
      </div>
      <div style={{ overflowX:'auto', borderRadius:13, border:'1.5px solid var(--border)' }}>
        <table className="tbl">
          <thead><tr><th>#</th><th>Market</th><th>District</th><th>Min ₹</th><th>Max ₹</th><th>Modal ₹</th></tr></thead>
          <tbody>
            {data.slice(0,20).map((m,i) => (
              <tr key={i}>
                <td><span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:'var(--harvest)' }}>#{i+1}</span></td>
                <td style={{ fontWeight:600 }}>{m.market}</td>
                <td style={{ color:'var(--muted)', fontSize:13 }}>{m.district}</td>
                <td style={{ color:'#c0392b', fontWeight:600 }}>₹{fmt(m.min)}</td>
                <td style={{ color:'#2563eb', fontWeight:600 }}>₹{fmt(m.max)}</td>
                <td style={{ color:'#16a34a', fontWeight:800, fontFamily:"'Syne',sans-serif" }}>₹{fmt(m.modal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── VALIDATE ────────────────────────────────────────────────────────────── */
function ValidateData({ commodity }) {
  const [val, setVal]   = useState(null);
  const [busy, setBusy] = useState(false);

  const check = async () => {
    if (!commodity) return;
    setBusy(true);
    try { const r = await axios.post(`${API}/data_validation`, { commodity }); setVal(r.data); } catch{}
    setBusy(false);
  };

  return (
    <div className="card fu" style={{ padding:'26px 28px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:18 }}>
        <div style={{ width:38, height:38, background:'linear-gradient(135deg,#06b6d4,#0e7490)', borderRadius:11, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>🔬</div>
        <div>
          <h3 style={{ fontSize:17, fontWeight:800 }}>Data Validation</h3>
          <p style={{ fontSize:11.5, color:'var(--muted)' }}>Prediction accuracy check · डेटा सत्यापन</p>
        </div>
      </div>

      <p style={{ fontSize:14, color:'var(--muted)', marginBottom:20, lineHeight:1.7 }}>
        Validates our price prediction against actual mandi prices across all recorded markets.
        {!commodity && <strong style={{ color:'#c0392b' }}> Please run a prediction first.</strong>}
      </p>

      <button className="btn btn-leaf" onClick={check} disabled={busy||!commodity} style={{ borderRadius:12 }}>
        {busy?'⏳ Validating…':'🔍 Run Validation'}
      </button>

      {val && (
        <div style={{ marginTop:26 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:18 }}>
            <div style={{ borderRadius:16, padding:'22px', textAlign:'center',
              background:val.accuracy_pct>=80?'linear-gradient(135deg,#f0fdf4,#dcfce7)':'linear-gradient(135deg,#fefce8,#fef9c3)',
              border:`2px solid ${val.accuracy_pct>=80?'#86efac':'#fde68a'}` }}>
              <p style={{ fontSize:12, color:'var(--muted)', marginBottom:6, textTransform:'uppercase', letterSpacing:.5 }}>Prediction Accuracy</p>
              <p style={{ fontFamily:"'Syne',sans-serif", fontSize:46, fontWeight:800, color:val.accuracy_pct>=80?'#16a34a':'#b45309', lineHeight:1 }}>{val.accuracy_pct}%</p>
              <div className="prog" style={{ marginTop:12 }}>
                <div className="prog-fill" style={{ width:`${val.accuracy_pct}%`, background:val.accuracy_pct>=80?'#16a34a':'#f59e0b' }} />
              </div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
              {[['Sample Size',val.sample_size,'#0f4c75'],['Markets',val.markets_covered,'#6d28d9'],['MAE',`₹${fmt(Math.round(val.mae))}`,'#9a3412'],['MAPE',`${val.mape}%`,'#0369a1']].map(s=>(
                <div key={s[0]} className="card-hover" style={{ background:'#fdf8f4', borderRadius:12, padding:'13px', textAlign:'center', border:'1.5px solid var(--border)' }}>
                  <p style={{ fontSize:11, color:'var(--muted)', marginBottom:4 }}>{s[0]}</p>
                  <p style={{ fontFamily:"'Syne',sans-serif", fontSize:18, fontWeight:800, color:s[2] }}>{s[1]}</p>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background:'#fdf8f4', border:'1.5px solid var(--border)', borderRadius:13, padding:'16px 20px' }}>
            <p style={{ fontFamily:"'Syne',sans-serif", fontSize:12, fontWeight:700, color:'var(--bark)', marginBottom:10, textTransform:'uppercase', letterSpacing:.5 }}>Detailed Metrics</p>
            {[['Commodity',val.commodity],['Predicted (Median)',`₹${fmt(val.predicted_median)}`],['Actual Range',`₹${fmt(val.actual_min)} – ₹${fmt(val.actual_max)}`],['Mean Absolute Error',`₹${fmt(Math.round(val.mae))}`],['Mean Abs % Error',`${val.mape}%`]].map(([l,v])=>(
              <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'8px 0', borderBottom:'1px solid var(--border)', fontSize:14 }}>
                <span style={{ color:'var(--muted)' }}>{l}</span>
                <span style={{ fontWeight:600, color:'var(--soil)' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── DASHBOARD ───────────────────────────────────────────────────────────── */
function Dashboard({ farmer, onLogout }) {
  const [result, setResult]   = useState(null);
  const [form, setForm]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('predict');
  const resultsRef = useRef(null);

  const handleResult = (r, f) => {
    setResult(r); setForm(f);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior:'smooth', block:'start' }), 120);
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--cream)' }}>
      <StyleTag />
      <Header farmer={farmer} activeTab={activeTab} setActiveTab={setActiveTab} onLogout={onLogout} />

      <main style={{ maxWidth:1140, margin:'0 auto', padding:'32px 28px' }}>
        {activeTab === 'predict' && (
          <>
            <CropForm farmer={farmer} onResult={handleResult} onLoading={setLoading} />
            {loading && <Spinner />}
            {result && !loading && (
              <div ref={resultsRef}>
                <SummaryBanner result={result} />
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
                  <div>
                    <PriceCard result={result} />
                    <SellAdvisor advice={result.sell_advice} cold_storage={result.cold_storage} />
                  </div>
                  <div>
                    {result.top_markets?.length > 0 && <MarketRanker markets={result.top_markets} />}
                    <ProfitCalculator result={result} form={form} />
                  </div>
                </div>
                <WhatsAppShare message={result.whatsapp_message} />
              </div>
            )}
          </>
        )}
        {activeTab === 'compare'  && <MarketComparison commodity={form?.commodity||''} state={form?.state||''} />}
        {activeTab === 'validate' && <ValidateData commodity={form?.commodity||''} />}
      </main>

      <footer style={{ borderTop:'1px solid var(--border)', padding:'26px 28px', textAlign:'center' }}>
        <p style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:'var(--bark)', fontSize:14.5 }}>🌾 Mandi Price Gap — किसान का डिजिटल साथी</p>
        <p style={{ fontSize:12, color:'#b0907a', marginTop:5 }}>Data from Agmarknet · data.gov.in · {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}

/* ─── ROOT ────────────────────────────────────────────────────────────────── */
export default function App() {
  const [farmer, setFarmer] = useState(() => { try { return JSON.parse(sessionStorage.getItem('farmer')); } catch { return null; } });
  const login  = (f) => { sessionStorage.setItem('farmer', JSON.stringify(f)); setFarmer(f); };
  const logout = ()  => { sessionStorage.removeItem('farmer'); setFarmer(null); };
  if (!farmer) return <LoginPage onLogin={login} />;
  return <Dashboard farmer={farmer} onLogout={logout} />;
}
