import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, ArrowLeft, Terminal as TerminalIcon, Database, Newspaper, 
  Satellite, Brain, LineChart as LineChartIcon, Loader2, AlertTriangle, ShieldCheck
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

/* ─────────── Types ─────────── */
interface MLResponse {
  sentimentScore?: number;
  liveFeed?: { message: string; type: string; severity: string }[];
  geospatial?: { image_url?: string; annotated_image_url?: string; detections?: { active_machinery: number, activityScore: number } };
  predictions?: {
    priceTarget?: { direction: string; oneMonth: number; probability: number };
    earningsBeat?: { probability: number; confidence: string };
  };
  aiSummary?: { text: string; recommendation: string; confidence: number };
  intelligenceScore?: { score: number, label: string };
  entity?: { price: number, ticker: string, history?: {date: string, price: number}[] };
  status?: string;
  intent?: { entity_key: string };
}

/* ─────────── Mock Macro Strip ─────────── */
const MACRO = [
  { label: 'USD/INR Pressure', val: '83.74 ↑', fill: 'amber' },
  { label: '10Y Yield', val: '7.12%', fill: 'amber' },
  { label: 'Fear Index (VIX)', val: '14.3', fill: 'green' },
  { label: 'Crude ($/bbl)', val: '$86.4 ↑', fill: 'red' },
  { label: 'Regime confidence', val: '79%', fill: 'purple' },
];

/* ─────────── Landing Page ─────────── */
function LandingPage({ onSearch }: { onSearch: (q: string) => void }) {
  const [query, setQuery] = useState('');
  const [indices, setIndices] = useState<any[]>([]);

  useEffect(() => {
    fetch('http://localhost:8000/api/market/')
      .then(res => res.json())
      .then(data => {
        if(data.status === 'success') setIndices(data.indices);
      }).catch(e => console.error("Market API error:", e));
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
      className="min-h-screen flex flex-col items-center relative pb-20"
    >
      <div className="grid-background" />
      <div className="grid-glow" />

      {/* Top Header Row for Landing */}
      <header style={{ width: '100%', padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10, position: 'sticky', top: 0, background: 'rgba(10,10,10,0.5)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(168,75,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <TerminalIcon size={24} className="text-orange" />
          <span className="font-mono font-bold text-lg tracking-wide">OMNI<span className="text-orange">Terminal</span></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }} className="text-dim font-mono text-xs tracking-widest uppercase">
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'var(--accent-green)' }}/>
          System Online
        </div>
      </header>

      {/* Flush Live News Ticker */}
      <div style={{ width: '100%', overflow: 'hidden', background: 'rgba(18,18,18,0.4)', borderBottom: '1px solid rgba(168,75,0,0.2)', padding: '0.75rem 2rem', display: 'flex', alignItems: 'center' }}>
        <div style={{ paddingRight: '1.5rem', borderRight: '1px solid var(--border-dim)', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center' }} className="font-mono text-dim text-xs">
           <Newspaper size={14} style={{ marginRight: '0.5rem', color: 'var(--accent-orange)' }}/>
           MARKET NEWS
        </div>
        <div style={{ flex: 1, overflow: 'hidden', whiteSpace: 'nowrap', display: 'flex', position: 'relative' }}>
           <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '40px', background: 'linear-gradient(to right, rgba(10,10,10,0.8) 0%, transparent 100%)', zIndex: 10 }}></div>
          <motion.div
            animate={{ x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, ease: "linear", duration: 30 }}
            style={{ display: 'flex', gap: '4rem', paddingLeft: '2rem' }}
          >
            {[
              { time: '10:02 AM', headline: "RBI keeps repo rate unchanged at 6.5%, maintains 'withdrawal of accommodation'", tag: 'MACRO' },
              { time: '09:45 AM', headline: "FIIs net buyers of ₹2,100 Cr in Indian equities, fueling Nifty breakout", tag: 'EQUITIES' },
              { time: '08:30 AM', headline: "Brent crude stabilizes at $86/bbl amid Middle East tensions", tag: 'COMMODITIES' },
              { time: '07:15 AM', headline: "IT stocks show resilience ahead of major Q3 earnings announcements", tag: 'TECH' },
              { time: '06:00 AM', headline: "HDFC Bank signals strong credit growth in latest provisional numbers", tag: 'BANKING' },
              { time: '10:02 AM', headline: "RBI keeps repo rate unchanged at 6.5%, maintains 'withdrawal of accommodation'", tag: 'MACRO' },
              { time: '09:45 AM', headline: "FIIs net buyers of ₹2,100 Cr in Indian equities, fueling Nifty breakout", tag: 'EQUITIES' },
              { time: '08:30 AM', headline: "Brent crude stabilizes at $86/bbl amid Middle East tensions", tag: 'COMMODITIES' },
              { time: '07:15 AM', headline: "IT stocks show resilience ahead of major Q3 earnings announcements", tag: 'TECH' },
              { time: '06:00 AM', headline: "HDFC Bank signals strong credit growth in latest provisional numbers", tag: 'BANKING' },
            ].map((news, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className="text-dim font-mono" style={{ fontSize: '0.65rem' }}>{news.time}</span>
                <span style={{ color: '#e5e5e5', fontSize: '0.875rem' }}>{news.headline}</span>
                <span className="font-mono" style={{ fontSize: '0.65rem', letterSpacing: '0.05em', padding: '0.125rem 0.375rem', background: 'rgba(255,122,0,0.1)', color: 'var(--accent-orange)', borderRadius: '0.25rem' }}>{news.tag}</span>
              </div>
            ))}
          </motion.div>
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '40px', background: 'linear-gradient(to left, rgba(10,10,10,0.8) 0%, transparent 100%)', zIndex: 10 }}></div>
        </div>
      </div>

      <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '4rem', maxWidth: '1200px' }}>
        
        {/* Search Hero Area */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', marginBottom: '5rem' }}>
          <h1 style={{ fontSize: '4rem', fontWeight: 700, letterSpacing: '-0.05em', marginBottom: '1rem', textAlign: 'center', color: '#fff' }}>
            OMNI<span className="text-orange">Terminal</span><span style={{color: 'var(--accent-orange)'}}>.</span>
          </h1>
          
          <p className="text-dim mb-10 text-center" style={{ fontSize: '1.125rem', maxWidth: '500px', lineHeight: 1.6 }}>
            Enter a ticker to deploy the FinBERT and XGBoost analysis pipeline.
          </p>

          <div className="omni-search-wrapper mb-6" style={{ width: '100%', maxWidth: '800px' }}>
            <Search className="omni-search-icon" size={20} />
            <input
              className="omni-search-input"
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && query && onSearch(query)}
              placeholder='Search e.g. "RELIANCE" · "TCS" · "JSW"'
              style={{ padding: '1.25rem 1.25rem 1.25rem 3.5rem', fontSize: '1rem' }}
            />
          </div>

          <div className="flex items-center justify-center gap-4 text-dim font-mono" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
            <span style={{ opacity: 0.5 }}>POPULAR:</span>
            {['RELIANCE', 'TCS', 'INFY', 'HDFCBANK'].map(t => (
              <span key={t} style={{ color: 'var(--accent-orange)', cursor: 'pointer', opacity: 0.8 }} onClick={() => onSearch(t)} className="hover:opacity-100 transition-opacity">{t}</span>
            ))}
          </div>
        </div>

        {/* Live Market Indices Widget */}
        <div style={{ width: '100%', marginBottom: '4rem' }}>
          <div className="flex items-center gap-2 mb-6 font-mono text-dim text-xs uppercase tracking-widest">
            <LineChartIcon size={14} /> LIVE NSE DATA
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem', width: '100%' }}>
            {(indices.length > 0 ? indices.slice(0,4) : [
                { name: 'NIFTY 50', price: 22514.65, change: 124.50, percent: 0.55 },
                { name: 'SENSEX', price: 74221.05, change: 384.20, percent: 0.52 },
                { name: 'BANKNIFTY', price: 48159.00, change: -120.40, percent: -0.25 },
                { name: 'INDIA VIX', price: 14.32, change: -0.45, percent: -3.05 }
            ]).map((idx, i) => (
              <motion.div key={idx.name || i} initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} transition={{delay: 0.1 * i}} className="panel" style={{ padding: '1.25rem', background: 'rgba(18,18,18,0.3)' }}>
                <div className="text-dim font-mono mb-2" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{idx.name}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 600, fontFamily: 'var(--font-mono)', marginBottom: 4, color: '#fff', display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                  {!idx.name.includes('VIX') && <span style={{ fontFamily: 'var(--font-sans)', fontSize: '1.25rem', opacity: 0.8 }}>₹</span>}
                  <span>{idx.price.toLocaleString('en-IN')}</span>
                </div>
                <div className="font-mono" style={{ fontSize: '0.875rem', color: idx.percent >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                  {idx.percent >= 0 ? '▲' : '▼'} {Math.abs(idx.percent).toFixed(2)}%
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Sector Performance Heatmap */}
        <div style={{ width: '100%', marginBottom: '4rem' }}>
          <div className="flex items-center gap-2 mb-6 font-mono text-dim text-xs uppercase tracking-widest">
            <Database size={14} /> SECTOR PERFORMANCE HUD
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridAutoRows: '80px', gap: '0.75rem', width: '100%' }}>
            {[
              { name: 'BANKING', change: 1.25 },
              { name: 'IT SERVICES', change: -0.84 },
              { name: 'ENERGY', change: 2.10 },
              { name: 'PHARMA', change: 0.45 },
              { name: 'FMCG', change: -0.12 },
              { name: 'METALS', change: 1.55 },
              { name: 'AUTO', change: -1.30 },
              { name: 'REAL ESTATE', change: 0.92 },
            ].map((sector, i) => {
              const isPos = sector.change >= 0;
              const opacity = Math.min(0.1 + Math.abs(sector.change) * 0.2, 0.6);
              const color = isPos ? `rgba(0, 255, 102, ${opacity})` : `rgba(255, 23, 68, ${opacity})`;
              
              return (
                <motion.div 
                  key={sector.name}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.05 * i }}
                  whileHover={{ scale: 1.02, backgroundColor: isPos ? 'rgba(0, 255, 102, 0.4)' : 'rgba(255, 23, 68, 0.4)' }}
                  style={{ 
                    padding: '1rem', 
                    background: color, 
                    border: `1px solid ${isPos ? 'rgba(0, 255, 102, 0.2)' : 'rgba(255, 23, 68, 0.2)'}`,
                    borderRadius: '0.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    cursor: 'default',
                    transition: 'background-color 0.2s ease'
                  }}
                >
                  <div className="font-mono font-bold text-white mb-1" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>{sector.name}</div>
                  <div className="font-mono" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#fff' }}>
                    {isPos ? '+' : ''}{sector.change}%
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

      </div>
    </motion.div>
  );
}

/* ─────────── Pipeline Loader ─────────── */
const PIPELINE_STEPS = [
  { step: 1, name: "Market Data Ingestion", icon: Database },
  { step: 2, name: "News & Semantic Parsing", icon: Newspaper },
  { step: 3, name: "Geospatial Alignment", icon: Satellite },
  { step: 4, name: "FinBERT Orchestration", icon: Brain },
  { step: 5, name: "XGBoost Price Models", icon: LineChartIcon },
];

const SWARM_PARTICLES = Array.from({ length: 250 }).map(() => {
  const angle = Math.random() * Math.PI * 2;
  const distance = 400 + Math.random() * 800; // spawn from far corners
  return {
    startX: Math.cos(angle) * distance,
    startY: Math.sin(angle) * distance,
    color: Math.random() > 0.25 ? 'var(--accent-orange)' : 'var(--accent-green)',
    duration: 1.5 + Math.random() * 3,
    delay: Math.random() * 4
  };
});

function PipelineLoader({ symbol, onComplete }: { symbol: string; onComplete: () => void }) {
  const [current, setCurrent] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const stepDuration = 900;
    const updateInterval = 50;
    const progressIncr = 100 / ((stepDuration / updateInterval) * PIPELINE_STEPS.length);

    const int1 = setInterval(() => {
      setProgress(p => {
        if (p + progressIncr >= 100) { clearInterval(int1); return 100; }
        return p + progressIncr;
      });
    }, updateInterval);

    const int2 = setInterval(() => {
      setCurrent(prev => {
        if (prev >= PIPELINE_STEPS.length - 1) {
          clearInterval(int2);
          setTimeout(onComplete, 600);
          return prev;
        }
        return prev + 1;
      });
    }, stepDuration);

    return () => { clearInterval(int1); clearInterval(int2); };
  }, [onComplete]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-[#050505]">
      <div className="grid-background opacity-30" />

      <div className="container" style={{ maxWidth: 800, position: 'relative', zIndex: 10 }}>
        
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1.75rem', border: '1px solid rgba(168,75,0,0.4)', borderRadius: '1rem', background: 'rgba(10,10,10,0.8)', marginBottom: '1.5rem', boxShadow: '0 0 30px rgba(168,75,0,0.15)' }}>
            <Loader2 className="animate-spin text-orange" size={20} />
            <span className="font-mono text-orange" style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '0.05em' }}>{symbol.toUpperCase()}</span>
          </div>
          <h2 style={{ fontSize: '2.5rem', fontWeight: 700, marginBottom: '0.5rem', letterSpacing: '-0.02em', color: '#fff' }}>Executing Intelligence Pipeline</h2>
          <p className="text-dim font-mono" style={{ fontSize: '0.875rem', letterSpacing: '0.05em' }}>SYNTHESIZING MULTI-LAYER NEURAL MODELS</p>
        </div>

          {/* Combined Environment: Data Swarm + Orbital Particles */}
          <div style={{ position: 'relative', width: '500px', height: '400px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            
            {/* Swarm Core Nucleus Flare */}
            <motion.div 
               animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.5, 0.2] }}
               transition={{ duration: 2, ease: "easeInOut", repeat: Infinity }}
               style={{ position: 'absolute', width: '250px', height: '250px', background: 'radial-gradient(circle, rgba(255,122,0,0.4) 0%, transparent 70%)', borderRadius: '50%', filter: 'blur(20px)', zIndex: 0 }}
            />

            {/* Aggregating Swarm Particles (From Edges) */}
            <div style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}>
              {SWARM_PARTICLES.map((particle, i) => (
                 <motion.div
                   key={`swarm-${i}`}
                   style={{ 
                     position: 'absolute', 
                     top: '50%', left: '50%', 
                     width: '3px', height: '3px', 
                     borderRadius: '50%', 
                     background: particle.color, 
                     boxShadow: `0 0 10px ${particle.color}`
                   }}
                   initial={{ x: particle.startX, y: particle.startY, opacity: 0, scale: 0 }}
                   animate={{ 
                      x: [particle.startX, 0], 
                      y: [particle.startY, 0], 
                      opacity: [0, 1, 0],
                      scale: [0, 1.5, 0]
                   }}
                   transition={{
                      duration: particle.duration,
                      repeat: Infinity,
                      delay: particle.delay,
                      ease: "easeIn" 
                   }}
                 />
              ))}
            </div>

            {/* Orbital Particle Rings (Data Atomic Reactor) */}
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 5, pointerEvents: 'none' }}>
               
               {/* Outer Orange Orbit (Clockwise) */}
               <motion.div 
                 animate={{ rotate: 360 }}
                 transition={{ duration: 3, ease: "linear", repeat: Infinity }}
                 style={{ position: 'absolute', width: '320px', height: '320px', borderRadius: '50%', border: '1px dashed rgba(255,122,0,0.15)' }}
               >
                  <div style={{ position: 'absolute', top: '-6px', left: '50%', transform: 'translateX(-50%)', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-orange)', boxShadow: '0 0 20px var(--accent-orange), 0 0 40px var(--accent-orange)' }}></div>
               </motion.div>

               {/* Inner Green Orbit (Counter-Clockwise) */}
               <motion.div 
                 animate={{ rotate: -360 }}
                 transition={{ duration: 2, ease: "linear", repeat: Infinity }}
                 style={{ position: 'absolute', width: '250px', height: '250px', borderRadius: '50%', border: '1px solid rgba(0,255,102,0.1)' }}
               >
                  <div style={{ position: 'absolute', bottom: '-4px', left: '50%', transform: 'translateX(-50%)', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-green)', boxShadow: '0 0 15px var(--accent-green), 0 0 30px var(--accent-green)' }}></div>
               </motion.div>
               
               {/* Tertiary Fast Orange Orbit (Clockwise) */}
               <motion.div 
                 animate={{ rotate: 360 }}
                 transition={{ duration: 1.2, ease: "linear", repeat: Infinity }}
                 style={{ position: 'absolute', width: '200px', height: '200px', borderRadius: '50%' }}
               >
                  <div style={{ position: 'absolute', left: '-3px', top: '50%', transform: 'translateY(-50%)', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-orange)', opacity: 0.8, boxShadow: '0 0 15px var(--accent-orange)' }}></div>
               </motion.div>

            </div>

            {/* Faint Wireframe Globe Layering */}
            <motion.div 
               animate={{ rotateZ: 360, rotateX: 180 }}
               transition={{ duration: 30, ease: "linear", repeat: Infinity }}
               style={{ position: 'absolute', width: '380px', height: '380px', borderRadius: '50%', transformStyle: 'preserve-3d', opacity: 0.2 }}
             >
                <div style={{ position: 'absolute', inset: 0, border: '1px solid rgba(255,122,0,0.2)', borderRadius: '50%', transform: 'rotateX(90deg)' }}></div>
                <div style={{ position: 'absolute', inset: 0, border: '1px solid rgba(255,122,0,0.2)', borderRadius: '50%', transform: 'rotateY(90deg)' }}></div>
            </motion.div>

            {/* Floating Data Readout */}
            <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '300px', height: '180px' }}>
              
              <motion.span 
                 key={current}
                 initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                 style={{ fontFamily: 'var(--font-mono)', color: '#fff', fontSize: '0.875rem', marginBottom: '0.5rem', letterSpacing: '0.1em', textAlign: 'center', maxWidth: '250px' }}
              >
                {PIPELINE_STEPS[current]?.name || 'FINALIZING'}
              </motion.span>
              
              <span style={{ fontSize: '5rem', fontWeight: 800, color: '#fff', fontFamily: 'var(--font-mono)', letterSpacing: '-0.03em', lineHeight: 1, textShadow: '0 0 30px rgba(255,122,0,0.8)' }}>
                 {Math.round(progress)}%
              </span>
              
              <div className="flex items-center gap-2 mt-4 text-[0.65rem] font-mono tracking-widest text-orange transition-opacity" style={{ opacity: progress % 2 === 0 ? 0.7 : 1 }}>
                <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--accent-orange)', boxShadow: '0 0 10px var(--accent-orange)' }}></div>
                DATA_AGGREGATION_ACTIVE
              </div>

            </div>
          </div>

      </div>
    </motion.div>
  );
}

/* ─────────── Dashboard ─────────── */
function DashboardView({ entity, goBack }: { entity: string, goBack: () => void }) {
  const [ml, setMl] = useState<MLResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`http://localhost:8000/api/query/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: entity })
    })
      .then(res => res.json())
      .then(data => {
        setMl(data);
        setLoading(false);
      })
      .catch(e => {
        console.error("API error", e);
        setLoading(false);
      });
  }, [entity]);

  const resolvedEntity = ml?.intent?.entity_key || entity;
  const priceTarget = ml?.predictions?.priceTarget?.oneMonth;
  const currentPrice = ml?.entity?.price || 0;
  
  const rec = ml?.aiSummary?.recommendation || ml?.intelligenceScore?.label || 'ANALYZING...';
  const recColor = rec.includes('BUY') ? 'green' : rec.includes('SELL') ? 'red' : 'amber';

  const feed = ml?.liveFeed || [
    { message: 'Terminal uplink established...', severity: 'neutral', type: 'system' },
    { message: 'Awaiting telemetric data...', severity: 'neutral', type: 'system' }
  ];

  const companyProfiles: Record<string, any> = {
    'RELIANCE': { name: 'Reliance Industries', sector: 'ENERGY & CONGLOMERATE', desc: 'A multinational conglomerate holding company. It is the largest publicly traded company in India by market capitalization.', mktCap: '₹20.1T', pe: '28.4', beta: '1.02', div: '0.35%' },
    'TCS': { name: 'Tata Consultancy Services', sector: 'INFORMATION TECHNOLOGY', desc: 'A global leader in IT services, consulting & business solutions with a large network of innovation & delivery centers.', mktCap: '₹14.5T', pe: '32.1', beta: '0.85', div: '1.8%' },
    'HDFCBANK': { name: 'HDFC Bank', sector: 'FINANCIAL SERVICES', desc: 'India\'s largest private sector bank by assets and market capitalization, providing comprehensive corporate and retail banking.', mktCap: '₹11.2T', pe: '18.9', beta: '1.14', div: '1.1%' },
    'INFY': { name: 'Infosys', sector: 'INFORMATION TECHNOLOGY', desc: 'A global leader in next-generation digital services and consulting, enabling clients across 50+ countries.', mktCap: '₹6.8T', pe: '26.7', beta: '0.90', div: '2.4%' },
    'TATAMOTORS': { name: 'Tata Motors', sector: 'AUTOMOTIVE', desc: 'A leading global automobile manufacturer of cars, utility vehicles, pick-ups, trucks and buses.', mktCap: '₹3.4T', pe: '16.5', beta: '1.45', div: '0.5%' },
    'ITC': { name: 'ITC Limited', sector: 'FMCG & CONGLOMERATE', desc: 'One of India\'s foremost private sector companies with a diversified presence in FMCG, Hotels, Packaging, Paperboards and Agri-Business.', mktCap: '₹5.5T', pe: '28.1', beta: '0.75', div: '3.1%' },
  };

  const profile = companyProfiles[resolvedEntity] || {
    name: resolvedEntity,
    sector: 'EQUITY MARKET ASSET',
    desc: 'Algorithmic structural synthesis completed. Awaiting deep-dive fundamental metadata for comprehensive enterprise profiling.',
    mktCap: '--',
    pe: '--',
    beta: '--',
    div: '--'
  };

  if (loading && !ml) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4 text-orange font-mono">
        <Loader2 className="animate-spin" size={32} />
        <div>DECRYPTING NEURAL RESPONSES...</div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen pb-20 relative">
       {/* Background ambient lighting */}
      <div className="grid-background opacity-20" />
      <div style={{ position: 'absolute', top: 0, right: '10%', width: '40vw', height: '40vw', background: 'radial-gradient(circle, rgba(255,122,0,0.05) 0%, transparent 70%)', filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0 }} />

      {/* Header */}
      <header className="sticky-header" style={{ marginBottom: '2rem', borderBottom: '1px solid rgba(255,122,0,0.2)', background: 'rgba(5,5,5,0.85)' }}>
        <div className="container flex justify-between items-center px-6 mx-auto w-full max-w-7xl">
          <div className="flex items-center gap-6">
            <button className="btn btn-ghost" onClick={goBack} style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '0.4rem 0.8rem', borderRadius: '4px' }}>
              <ArrowLeft size={16} /> <span style={{ marginLeft: '6px' }}>Return</span>
            </button>
            <div style={{ width: 1, height: 24, background: 'var(--border-dim)' }} />
            <div className="flex items-center gap-2">
              <TerminalIcon size={24} className="text-orange" />
              <span className="font-mono font-bold" style={{ fontSize: '1.25rem', letterSpacing: '0.05em' }}>OMNI<span className="text-orange">Terminal</span></span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div style={{ padding: '0.4rem 1rem', border: '1px solid var(--accent-orange-dim)', borderRadius: '4px', background: 'rgba(255,122,0,0.05)', boxShadow: 'inset 0 0 10px rgba(255,122,0,0.1)' }}>
              <span className="font-mono pt-1 text-white text-sm" style={{ letterSpacing: '0.1em' }}>{resolvedEntity} <span className="text-orange mx-2">|</span> ₹{currentPrice.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--accent-green)', boxShadow: '0 0 8px var(--accent-green)' }} className="animate-pulse" />
              <span className="text-green font-mono uppercase" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>Link Secured</span>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 max-w-7xl relative z-10" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {/* Macro Strip */}
        <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '0.5rem', scrollbarWidth: 'none' }}>
          {MACRO.map(m => (
            <div key={m.label} style={{ background: 'rgba(15,15,15,0.6)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '6px', padding: '0.75rem 1.25rem', flexShrink: 0, display: 'flex', gap: '1.5rem', alignItems: 'center', backdropFilter: 'blur(10px)' }}>
              <span className="text-dim font-mono" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{m.label}</span>
              <span className={`font-mono text-${m.fill}`} style={{ fontWeight: 700, textShadow: `0 0 10px var(--accent-${m.fill})` }}>{m.val}</span>
            </div>
          ))}
        </div>

        {/* Top Split: Intelligence Core + Geospatial */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: '2rem' }}>
          
          {/* Company Profile Panel */}
          <div className="panel" style={{ background: 'linear-gradient(145deg, rgba(20,20,20,0.9) 0%, rgba(10,10,10,0.9) 100%)', border: '1px solid rgba(255,122,0,0.2)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column' }}>
            <div className="panel-header" style={{ borderBottom: '1px solid rgba(255,122,0,0.1)', background: 'transparent' }}>
              <span style={{ color: 'var(--accent-orange)', letterSpacing: '0.05em' }}>ENTERPRISE INTELLIGENCE PROFILE</span>
              <Database size={16} className="text-dim" />
            </div>
            
            <div className="panel-body" style={{ flex: 1, padding: '2.5rem', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
              
              {/* Dynamic Faded Background Watermark */}
              <div style={{ position: 'absolute', right: '-5%', bottom: '-10%', fontSize: '16rem', fontWeight: 900, color: 'rgba(255,255,255,0.015)', pointerEvents: 'none', letterSpacing: '-0.05em', lineHeight: 1, zIndex: 0 }}>
                {resolvedEntity.substring(0,4)}
              </div>

              {/* Header: Name, Ticker, Sector */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 10 }}>
                <div style={{ flex: 1, paddingRight: '2rem' }}>
                  <div style={{ fontSize: '2.75rem', fontWeight: 800, color: '#FFF', letterSpacing: '-0.03em', lineHeight: 1.1, textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>{profile.name}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1rem' }}>
                    <span className="font-mono text-orange" style={{ padding: '0.2rem 0.6rem', background: 'rgba(255,122,0,0.1)', border: '1px solid rgba(255,122,0,0.3)', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em' }}>
                      {resolvedEntity}.NS
                    </span>
                    <span className="font-mono text-dim" style={{ fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase' }}>{profile.sector}</span>
                  </div>
                </div>
                
                {/* Compact Score Box */}
                <div style={{ background: `var(--accent-${recColor}-dim)`, border: `1px solid var(--accent-${recColor})`, padding: '1rem 1.5rem', borderRadius: '8px', textAlign: 'right', boxShadow: `0 0 30px rgba(${recColor === 'green' ? '34,197,94' : recColor === 'red' ? '239,68,68' : '245,158,11'}, 0.15)`, minWidth: '160px', flexShrink: 0 }}>
                  <div className={`text-${recColor} font-mono`} style={{ fontSize: '0.65rem', marginBottom: '0.3rem', letterSpacing: '0.2em', fontWeight: 800 }}>{rec}</div>
                  <div style={{ fontSize: '2.25rem', fontWeight: 900, color: `var(--accent-${recColor})`, lineHeight: 1, display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: '4px' }}>
                    {ml?.intelligenceScore?.score || '--'} 
                    <span className="font-mono text-dim" style={{ fontSize: '0.85rem' }}>/100</span>
                  </div>
                </div>
              </div>

              {/* Bio (Centered Vertically to eliminate empty space) */}
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', position: 'relative', zIndex: 10, padding: '2rem 0' }}>
                <div style={{ borderLeft: '2px solid rgba(255,122,0,0.5)', paddingLeft: '1.5rem' }}>
                  <p style={{ color: '#E5E5E5', fontSize: '1.15rem', lineHeight: 1.7, fontWeight: 300, maxWidth: '95%' }}>
                    "{profile.desc}"
                  </p>
                </div>
              </div>

              {/* Key Metrics Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1.5rem', position: 'relative', zIndex: 10 }}>
                <div>
                  <div className="font-mono text-dim mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Market Cap</div>
                  <div className="font-mono" style={{ fontSize: '1.25rem', color: '#FFF', fontWeight: 600 }}>{profile.mktCap}</div>
                </div>
                <div>
                  <div className="font-mono text-dim mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase' }}>P/E Ratio</div>
                  <div className="font-mono" style={{ fontSize: '1.25rem', color: '#FFF', fontWeight: 600 }}>{profile.pe}</div>
                </div>
                <div>
                  <div className="font-mono text-dim mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Beta</div>
                  <div className="font-mono" style={{ fontSize: '1.25rem', color: '#FFF', fontWeight: 600 }}>{profile.beta}</div>
                </div>
                <div>
                  <div className="font-mono text-dim mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Dividend %</div>
                  <div className="font-mono" style={{ fontSize: '1.25rem', color: '#FFF', fontWeight: 600 }}>{profile.div}</div>
                </div>
              </div>

            </div>
          </div>

          {/* Live Telemetry (Moved to Top Right) */}
          <div className="panel" style={{ background: 'rgba(18,18,18,0.7)', border: '1px solid rgba(255,122,0,0.2)', display: 'flex', flexDirection: 'column' }}>
            <div className="panel-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'transparent' }}>
              <span className="text-dim tracking-wider" style={{ color: 'var(--accent-orange)' }}>LIVE MARKET TELEMETRY</span>
              <TerminalIcon size={16} className="text-dim" />
            </div>
            <div className="panel-body" style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', maxHeight: '400px' }}>
              {feed.map((f, i) => (
                <div key={i} style={{ borderLeft: `3px solid var(--accent-${f.severity === 'positive' ? 'green' : f.severity === 'negative' ? 'red' : 'orange'})`, paddingLeft: '1.25rem', position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-4.5px', top: '4px', width: '6px', height: '6px', borderRadius: '50%', background: `var(--accent-${f.severity === 'positive' ? 'green' : f.severity === 'negative' ? 'red' : 'orange'})` }} />
                  <div className="font-mono" style={{ fontSize: '0.65rem', color: 'var(--text-dim)', marginBottom: 6, letterSpacing: '0.1em' }}>{f.type.toUpperCase()} / {new Date().toLocaleTimeString()}</div>
                  <div style={{ fontSize: '0.9rem', color: '#CCC', lineHeight: 1.5 }}>{f.message}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Split: Chart, Analysis, Telemetry */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: '2rem' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Chart */}
            <div className="panel" style={{ height: '380px', display: 'flex', flexDirection: 'column', background: 'rgba(18,18,18,0.7)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'transparent' }}>
                <span className="text-dim tracking-wider">PROJECTED PRICE TRAJECTORY (XGBOOST)</span>
                <LineChartIcon size={16} className="text-dim" />
              </div>
              <div className="panel-body" style={{ flex: 1, padding: '1rem 1rem 1rem 0' }}>
                {ml?.entity?.history && ml.entity.history.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={[...ml.entity.history, { date: '1M Fwd', price: priceTarget }]}>
                      <defs>
                        <linearGradient id="colorO" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent-orange)" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="var(--accent-orange)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="var(--border-dim)" tick={{ fill: 'var(--text-dim)', fontSize: 10, fontFamily: 'monospace' }} tickLine={false} axisLine={false} minTickGap={30} />
                      <YAxis domain={['auto', 'auto']} stroke="var(--border-dim)" tick={{ fill: 'var(--text-dim)', fontSize: 10, fontFamily: 'monospace' }} tickLine={false} axisLine={false} width={65} tickFormatter={(val) => `₹${val}`} />
                      <Tooltip contentStyle={{ background: 'rgba(10,10,10,0.9)', borderColor: 'var(--accent-orange)', borderRadius: 4, color: '#FFF', fontFamily: 'monospace' }} itemStyle={{ color: 'var(--accent-orange)' }}/>
                      <Area type="monotone" dataKey="price" stroke="var(--accent-orange)" strokeWidth={2.5} fill="url(#colorO)" />
                      {priceTarget && <ReferenceLine y={priceTarget} stroke="var(--accent-green)" strokeDasharray="4 4" strokeWidth={2} label={{ position: 'top', value: 'TARGET', fill: 'var(--accent-green)', fontSize: 10, fontFamily: 'monospace' }} />}
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-dim font-mono tracking-widest text-sm opacity-50">NO HISTORICAL TRAJECTORY AVAILABLE</div>
                )}
              </div>
            </div>

            {/* FinBERT Analysis */}
            <div className="panel" style={{ background: 'rgba(18,18,18,0.7)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'transparent' }}>
                <span className="text-dim tracking-wider">FINBERT SEMANTIC SYNTHESIS</span>
                <Newspaper size={16} className="text-dim" />
              </div>
              <div className="panel-body">
                <p style={{ fontSize: '1.05rem', lineHeight: 1.7, color: '#E5E5E5', fontWeight: 300 }}>
                  {ml?.aiSummary?.text || "Synthesizing deep semantic insights from market noise..."}
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Sentinel Vision (Moved to Bottom Right) */}
            <div className="panel" style={{ flex: 1, border: '1px solid rgba(255,255,255,0.1)', overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: '300px' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'transparent' }}>
                <span className="text-dim" style={{ letterSpacing: '0.05em' }}>SENTINEL GEOSPATIAL VISION</span>
                <Satellite size={16} className="text-dim" />
              </div>
              <div className="panel-body" style={{ padding: 0, position: 'relative', height: '100%', flex: 1, background: '#000' }}>
                {(() => {
                  const imgUrl = ml?.geospatial?.annotated_image_url || ml?.geospatial?.image_url;
                  const finalSrc = imgUrl ? (imgUrl.startsWith('http') ? imgUrl : `http://localhost:8000${imgUrl}`) : 'https://via.placeholder.com/600x400/0A0A0A/FF7A00?text=Acquiring+Satellite+Uplink...';
                  return (
                    <img 
                      src={finalSrc} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }}
                      alt="Satellite"
                    />
                  );
                })()}
                <div style={{ position: 'absolute', bottom: '1.5rem', left: '1.5rem', right: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                   <div style={{ background: 'rgba(10,10,10,0.85)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,122,0,0.3)', padding: '0.75rem 1rem', borderRadius: '6px' }}>
                     <div className="font-mono text-orange" style={{ fontSize: '0.65rem', marginBottom: '4px', letterSpacing: '0.1em' }}>DETECTED INFRASTRUCTURE</div>
                     <div style={{ fontWeight: 600, fontSize: '1.1rem', color: '#FFF' }}>{ml?.geospatial?.detections?.active_machinery || 0} Assets</div>
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(10,10,10,0.85)', padding: '0.5rem', borderRadius: '4px' }}>
                      <div className="w-2 h-2 rounded-full animate-pulse bg-red-500" style={{ background: 'var(--accent-red)', boxShadow: '0 0 8px var(--accent-red)' }} />
                      <span className="font-mono text-dim" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>LIVE FEED</span>
                   </div>
                </div>
              </div>
            </div>

            {/* Risk Monitor */}
            <div className="panel" style={{ background: 'rgba(18,18,18,0.7)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="panel-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'transparent' }}>
                <span className="text-dim tracking-wider">RISK & EXPOSURE</span>
                <ShieldCheck size={16} className="text-dim" />
              </div>
              <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px' }}>
                  <div className="text-dim font-mono tracking-wide" style={{ fontSize: '0.75rem' }}>Volatility Risk</div>
                  <div className="text-orange font-mono" style={{ fontWeight: 600, fontSize: '0.85rem' }}>HIGH</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px' }}>
                  <div className="text-dim font-mono tracking-wide" style={{ fontSize: '0.75rem' }}>Beta vs Nifty</div>
                  <div className="font-mono" style={{ fontWeight: 600, color: '#FFF', fontSize: '0.85rem' }}>1.24 <AlertTriangle size={14} style={{ display: 'inline', color: 'var(--accent-amber)', marginLeft: 6, verticalAlign: 'text-top' }}/></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '6px' }}>
                  <div className="text-dim font-mono tracking-wide" style={{ fontSize: '0.75rem' }}>Liquidity Status</div>
                  <div className="text-green font-mono" style={{ fontWeight: 600, fontSize: '0.85rem' }}>OPTIMAL <ShieldCheck size={14} style={{ display: 'inline', marginLeft: 6, verticalAlign: 'text-top' }}/></div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </main>
    </motion.div>
  );
}

/* ─────────── App Router ─────────── */
export default function App() {
  const [state, setState] = useState<'landing'|'loading'|'dashboard'>('landing');
  const [activeEntity, setActiveEntity] = useState('');

  const launchSearch = (q: string) => {
    setActiveEntity(q);
    setState('loading');
  };

  return (
    <AnimatePresence mode="wait">
      {state === 'landing' && <LandingPage key="landing" onSearch={launchSearch} />}
      {state === 'loading' && <PipelineLoader key="loading" symbol={activeEntity} onComplete={() => setState('dashboard')} />}
      {state === 'dashboard' && <DashboardView key="dashboard" entity={activeEntity} goBack={() => setState('landing')} />}
    </AnimatePresence>
  );
}
