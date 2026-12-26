import React, { useEffect, useRef, useState, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

type W = number[]; // base, height, phase, speed
const wave = (x: number, t: number, [b, a, p, v]: W) => b + a * Math.sin(x * 0.008 + t * v + p) + a * 0.35 * Math.sin(x * 0.019 - t * v * 1.7 + p * 3);
const ridge = (w: W, t = 0) => 'M0 900' + Array.from({ length: 81 }, (_, i) => `L${i * 20} ${wave(i * 20, t, w).toFixed(1)}`).join('') + 'L1600 900Z';
// floats on the water, then settles tilted on the sand as the sea drops
const SAND = 815;
const ride = (w: W, t = 0, d = 0) => {
  const y = wave(690, t, w) + d * 300, k = Math.min(1, Math.max(0, (y - SAND + 40) / 40));
  const a = Math.atan2(wave(760, t, w) - wave(620, t, w), 140) * 75 + Math.sin(t * 1.3) * 2;
  return `translate(690 ${Math.min(y, SAND).toFixed(1)}) rotate(${(a + (24 - a) * k).toFixed(2)})`;
};
const dry: Record<string, number> = { hero: 0, tide: 0 }; // 0 = full sea
let ac: AudioContext | null = null;
function tone(f: number, secs: number, v: number, type: OscillatorType = 'sine', bend = 1) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.linearRampToValueAtTime(f * bend, n + secs);
  g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.001, n + secs);
  o.connect(g).connect(ac.destination); o.start(n); o.stop(n + secs);
}
const bell = () => [523, 1046, 1568, 2200].forEach((f, i) => tone(f, 3 - i * 0.5, 0.15 / (i + 1)));

function Sound() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on || !ac) return;
    const c = ac, buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    buf.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
    const src = c.createBufferSource(), low = c.createBiquadFilter(), surf = c.createGain();
    src.buffer = buf; src.loop = true; low.frequency.value = 500; surf.gain.value = 0;
    src.connect(low).connect(surf).connect(c.destination); src.start();
    const swell = () => {
      const wet = 1 - (document.querySelector('.tide')!.getBoundingClientRect().top < innerHeight ? dry.tide : dry.hero);
      surf.gain.value = wet * (0.12 + 0.08 * Math.sin(c.currentTime * 0.9));
    };
    gsap.ticker.add(swell);
    const creak = setInterval(() => tone(60 + Math.random() * 40, 0.5, 0.04, 'sawtooth', 1.5), 5500);
    return () => { gsap.ticker.remove(swell); clearInterval(creak); c.close(); ac = null; };
  }, [on]);
  return <button className="sound" aria-pressed={on} onClick={() => { if (!on) ac = new AudioContext(); setOn(!on); }}>Sound {on ? 'on' : 'off'}</button>;
}
const Sea = ({ w, fill }: { w: W; fill: string }) => <path data-wave={w.join()} d={ridge(w)} fill={fill} stroke="#E8E9EB" strokeOpacity=".45" strokeWidth="3" />;

const Art = ({ children }: { children: ReactNode }) => (
  <svg className="art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{children}</svg>
);

const Lighthouse = () => (
  <g transform="translate(930 740) scale(1.35) translate(-930 -740)" stroke="#313638" strokeWidth="3">
    <path d="M896 740L914 468H946L964 740Z" fill="#E8E9EB" />
    <path d="M909 540H951L954 585H906ZM901 655H959L962 700H898Z" fill="#F06543" />
    <rect x="912" y="438" width="36" height="30" fill="#F09D51" />
    <path d="M904 440L930 410L956 440ZM902 466H958V474H902Z" fill="#313638" />
  </g>
);

const Ship = ({ w }: { w: W }) => (
  <g data-float={w.join()} transform={ride(w)}>
    <g className="hull" strokeLinecap="round" fill="none">
      <defs>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8a5440" /><stop offset="1" stopColor="#2a2a2b" /></linearGradient>
        <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#7c3427" /><stop offset=".65" stopColor="#c9513a" /><stop offset="1" stopColor="#8f3b2b" /></linearGradient>
      </defs>
      <path d="M0 -238L112 -44M0 -238L-100 -30M0 -170L48 -22M0 -170L-48 -24" stroke="#313638" strokeWidth="1.5" />
      <path d="M0 -20V-240" stroke="#4a2f27" strokeWidth="6" />
      <g className="sail" fill="url(#cloth)" stroke="#313638" strokeWidth="2">
        <path d="M-5 -228C-42 -185 -96 -120 -84 -54Q-45 -70 -5 -55Z" />
        <path d="M6 -214C58 -170 88 -105 106 -50Q62 -68 9 -48Z" />
        <path d="M-35 -188Q-22 -178 -5 -180M-66 -138Q-38 -124 -5 -130M-83 -92Q-48 -80 -5 -88M36 -176Q24 -166 7 -168M71 -122Q45 -108 8 -116" fill="none" strokeOpacity=".5" />
      </g>
      <path d="M0 -52L-86 -50" stroke="#4a2f27" strokeWidth="5" />
      <path className="flag" d="M2 -242Q18 -250 34 -240Q18 -237 2 -229Z" fill="#F09D51" />
      <path d="M-76 -26V-48Q-58 -56 -40 -48V-24Z" fill="#6d4233" stroke="#313638" strokeWidth="2" />
      <path d="M-66 -41h8v9h-8zM-54 -41h8v9h-8z" fill="#F09D51" />
      <path d="M-100 -32C-60 -18 60 -18 114 -46C104 -10 78 18 44 24H-56C-82 18 -96 -6 -100 -32Z" fill="url(#wood)" />
      <path d="M-100 -32C-60 -18 60 -18 114 -46" stroke="#E0DFD5" strokeWidth="5" />
      <path d="M-93 -15C-50 -1 52 -1 104 -27" stroke="#F06543" strokeWidth="5" />
      <path d="M-84 -1C-40 11 45 11 91 -10M-70 12C-30 19 35 19 72 8M-30 -18v12M25 -19v12M-5 -3v12M50 -4v11" stroke="#241c1a" strokeWidth="1.5" />
    </g>
  </g>
);

const tale = 'In a single night the sea stood up and walked away. It left forty boats lying on their sides, and a lighthouse with nothing left to warn. The town packed its carts. Ilse Maren, who kept the lamp, trimmed the wick and lit it at dusk, because that was the rule. She lit it for forty-one more years.';

const ledger = [
  [1, 'The water is gone. I lit the lamp anyway.', 'Ilse Maren'],
  [19, 'A man asked who it is for. I told him: whoever is late.', 'Ilse Maren'],
  [57, 'Sold Mother’s ring for oil. She would have sold it sooner.', 'Tobin Maren'],
  [140, 'Nobody here has seen a wave. The children draw them as hills.', 'Sefa Odo'],
  [233, 'Found a shell on the step. It was wet.', 'Brann Ilo'],
  [300, 'I can hear it.', 'Noor Vale'],
] as const;

const hand: Record<string, [string, string]> = {
  'Ilse Maren': ['Caveat', 'M20 52V26h20v26zM16 26l14-14 14 14M30 12V4'],
  'Tobin Maren': ['Reenie Beanie', 'M30 22a15 15 0 1 0 .1 0M24 22l6-12 6 12z'],
  'Sefa Odo': ['Shadows Into Light', 'M4 45Q18 12 32 45Q44 22 58 45'],
  'Brann Ilo': ['Homemade Apple', 'M30 50C0 40 5 10 30 10s30 30 0 40L18 14M30 50V10M30 50l12-36'],
  'Noor Vale': ['Kalam', 'M4 22q7-10 14 0t14 0 14 0 14 0M4 40q7-10 14 0t14 0 14 0 14 0'],
};

function poster(c: HTMLCanvasElement, name: string, num: number, line: string) {
  const g = c.getContext('2d')!, bg = g.createLinearGradient(0, 0, 0, 1350);
  bg.addColorStop(0, '#1d2433'); bg.addColorStop(0.55, '#8a5a63'); bg.addColorStop(1, '#F09D51');
  g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
  const draw = (d: string, col: string) => { g.fillStyle = col; g.fill(new Path2D(d)); };
  draw('M540 510L0 340V620ZM540 510L1080 340V620Z', '#f6e7b855');
  draw('M470 940L510 540H570L610 940Z', '#E8E9EB');
  draw('M497 660H583L589 720H491ZM484 800H596L602 860H478Z', '#F06543');
  draw('M505 480H575V540H505Z', '#F6C177');
  draw('M490 484L540 430L590 484ZM490 535H590V552H490Z', '#313638');
  draw('M0 940Q300 890 540 930T1080 920V1350H0Z', '#313638');
  g.textAlign = 'center'; g.fillStyle = '#E8E9EB';
  const text = (t: string, y: number, font: string) => { g.font = font; g.fillText(t, 540, y, 960); };
  text('The Dry Light', 140, '72px Gloock, serif');
  text(name, 1060, '80px Gloock, serif');
  text(`Keeper No. ${num}, year 301`, 1130, '36px Karla, sans-serif');
  text(line, 1240, '56px Caveat, cursive');
}

function Watch() {
  const [name, setName] = useState('');
  const [keeper, setKeeper] = useState(() => { try { return localStorage.getItem('keeper') ?? ''; } catch { return ''; } });
  const [line, setLine] = useState(() => { try { return localStorage.getItem('line') ?? 'I kept it lit.'; } catch { return 'I kept it lit.'; } });
  const [num, setNum] = useState(() => { try { return Number(localStorage.getItem('num')) || 6; } catch { return 6; } });
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    try { localStorage.setItem('line', line); } catch { /* storage blocked */ }
    // load each face first, or a returning keeper gets a poster in fallback fonts
    Promise.all(['80px Gloock', '56px Caveat', '36px Karla'].map(f => document.fonts.load(f))).finally(() => canvas.current && poster(canvas.current, keeper, num, line));
  }, [keeper, num, line]);
  const save = () => { const a = document.createElement('a'); a.download = 'dry-light-keeper.png'; a.href = canvas.current!.toDataURL(); a.click(); };
  const handOn = () => {
    setKeeper(''); setName(''); setNum(num + 1);
    try { localStorage.removeItem('keeper'); localStorage.setItem('num', String(num + 1)); } catch { /* storage blocked */ }
  };
  const light = () => {
    const n = name.trim();
    if (!n) return;
    setKeeper(n);
    bell();
    try { localStorage.setItem('keeper', n); } catch { /* private mode: the lamp still lights */ }
  };
  return (
    <section className={'watch' + (keeper ? ' lit' : '')}>
      <div className="lamp" aria-hidden="true" />
      <h2>{keeper ? 'The lamp is lit.' : 'The next line is blank.'}</h2>
      <div aria-live="polite">
        {keeper ? (
          <>
            <p className="signed">{keeper}</p>
            <p>Keeper No. {num} of the Dry Light. Year 301.</p>
            <label htmlFor="l">Your one line</label>
            <input id="l" value={line} onChange={e => setLine(e.target.value)} maxLength={70} />
            <canvas ref={canvas} width={1080} height={1350} role="img" aria-label={`Poster: ${keeper}, keeper number ${num}. ${line}`} />
            <button onClick={save}>Save poster</button>
            <button onClick={handOn}>Hand on the watch</button>
          </>
        ) : (
          <div className="sign">{/* not a <form>: sandboxed previews block submission */}
            <label htmlFor="n">Your name, for the ledger</label>
            <input id="n" value={name} onChange={e => setName(e.target.value)} maxLength={60} autoComplete="off" onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) light(); }} />
            <button type="button" onClick={light}>Light the lamp</button>
          </div>
        )}
      </div>
    </section>
  );
}

function App() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis();
      const raf = (t: number) => lenis.raf(t * 1000);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      const sea = () => root.current!.querySelectorAll<HTMLElement>('[data-scene]').forEach(scene => {
        const r = scene.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const t = gsap.ticker.time, d = dry[scene.dataset.scene!];
        scene.querySelectorAll<SVGElement>('[data-wave]').forEach(e => e.setAttribute('d', ridge(e.dataset.wave!.split(',').map(Number), t)));
        scene.querySelectorAll('[data-water]').forEach(e => e.setAttribute('transform', `translate(0 ${d * 300})`));
        scene.querySelectorAll<SVGElement>('[data-float]').forEach(e => e.setAttribute('transform', ride(e.dataset.float!.split(',').map(Number), t, d)));
      });
      gsap.ticker.add(sea);

      gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=140%', pin: true, scrub: 0.6 } })
        .fromTo(dry, { hero: 0 }, { hero: 1, ease: 'none' }, 0)
        .to('.sun', { y: 260, ease: 'none' }, 0);

      gsap.fromTo('.tale span', { opacity: 0.14 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.tale p', start: 'top 80%', end: 'bottom 50%', scrub: true } });

      const track = root.current!.querySelector<HTMLElement>('.track')!;
      const dist = () => track.scrollWidth - innerWidth;
      gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.ledger', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true, onUpdate: st => gsap.set('.bar', { scaleX: st.progress }) } });

      gsap.timeline({ scrollTrigger: { trigger: '.tide', start: 'top top', end: '+=260%', pin: true, scrub: 0.8 } })
        .fromTo(dry, { tide: 1 }, { tide: 0, duration: 3, ease: 'power1.inOut' }, 0)
        .from('.tide li', { opacity: 0, y: 30, stagger: 0.9, duration: 0.5 }, 0.2);

      gsap.fromTo('.climax h2', { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', ease: 'none', scrollTrigger: { trigger: '.climax', start: 'top top', end: '+=120%', pin: true, scrub: 0.6 } });

      return () => { dry.hero = dry.tide = 0; gsap.ticker.remove(raf); gsap.ticker.remove(sea); lenis.destroy(); };
    });
    const clamp = gsap.utils.clamp(0, 1), el = root.current!;
    const year = ScrollTrigger.create({ start: 0, endTrigger: '.tide', end: 'top top', refreshPriority: -1, onUpdate: st => { el.querySelector('.year b')!.textContent = String(Math.round(st.progress * 300)); } });
    const sky = ScrollTrigger.create({ start: 0, end: 'max', refreshPriority: -1, onUpdate: ({ progress: p }) => { el.style.setProperty('--night', String(clamp(p * 4))); el.style.setProperty('--dawn', String(clamp((p - 0.7) * 4))); } });
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => { year.kill(); sky.kill(); mm.revert(); };
  }, []);

  return (
    <main ref={root}>
      <div className="sky" aria-hidden="true"><i /><i /></div>
      <div className="year">Year <b>0</b></div>
      <Sound />
      <header className="scene hero" data-scene="hero">
        <Art><defs><radialGradient id="sun"><stop offset=".3" stopColor="#fff1cf" /><stop offset=".55" stopColor="#F6B56B" stopOpacity=".7" /><stop offset="1" stopColor="#F09D51" stopOpacity="0" /></radialGradient></defs><circle className="sun" cx="800" cy="600" r="330" fill="url(#sun)" /></Art>
        <div className="title"><h1>The Dry Light</h1><p>The sea left three hundred years ago. The lighthouse never stopped.</p></div>
        <Art>
          <g data-water><Sea w={[650, 30, 1, 0.6]} fill="#3d6472" /><Sea w={[702, 26, 4, -0.8]} fill="#4a7a86" /></g>
          <path d={ridge([790, 10, 1, 0])} fill="#d9ad7c" />
          <Lighthouse /><path d="M835 812Q865 736 890 737H970Q998 736 1030 812Z" fill="#313638" />
          <g data-water><Sea w={[752, 20, 2.4, 1.1]} fill="#5b8f99" /></g>
          <Ship w={[752, 20, 2.4, 1.1]} />
          <g data-water><Sea w={[768, 20, 2.4, 1.1]} fill="#5b8f99" /><Sea w={[830, 24, 5, -1.4]} fill="#2f4c58" /></g>
        </Art>
        <div className="glow" />
      </header>
      <section className="tale"><p>{tale.split(' ').map((w, i) => <React.Fragment key={i}><span>{w}</span> </React.Fragment>)}</p></section>
      <section className="ledger" tabIndex={0} aria-labelledby="led">
        <div className="track">
          <div className="intro"><h2 id="led">Five keepers wrote in the ledger.</h2><p>The ledger runs sideways <span aria-hidden="true">→</span></p></div>
          {ledger.map(([year, line, who]) => (
            <article key={year} style={{ fontFamily: `'${hand[who][0]}', cursive` }}><h3>Year {year}</h3><p>{line}</p><svg viewBox="0 0 62 56" aria-hidden="true"><path d={hand[who][1]} /></svg><footer>{who}</footer></article>
          ))}
        </div>
        <div className="bar" aria-hidden="true" />
      </section>
      <section className="scene tide" data-scene="tide">
        <Art>
          <circle cx="690" cy="410" r="40" fill="#E0DFD5" />
          <path d={ridge([745, 18, 4, 0])} fill="#d9ad7c" />
          <Lighthouse />
          <g data-water><Sea w={[724, 16, 0, 1]} fill="#3d6472" /></g>
          <Ship w={[724, 16, 0, 1]} />
          <g data-water><Sea w={[740, 16, 0, 1]} fill="#4a7a86" /><Sea w={[784, 18, 3, -1.2]} fill="#5b8f99" /><Sea w={[838, 20, 1, 1.4]} fill="#2f4c58" /></g>
        </Art>
        <div className="glow" />
        <ol>
          <li>On the last night of year 300, the sand turned dark.</li>
          <li>Then the dark began to move.</li>
          <li>Boats that had waited for centuries stood upright.</li>
        </ol>
      </section>
      <section className="scene climax"><div className="glow" /><h2>Someone had kept the light on.</h2></section>
      <Watch />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
