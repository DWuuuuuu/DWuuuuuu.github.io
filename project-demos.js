const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

// Use the same Gaussian increments in both views. W(t) - t W(1) is a standard bridge.
function initSimulation() {
  const group = document.querySelector('#paths');
  const controls = document.querySelectorAll('[data-bridge]');
  const note = document.querySelector('#bridge-note');
  const steps = 192;
  let seed = 387;
  let mode = 1, count = 16;
  const levels = document.querySelector('.walk-levels');
  const method = document.querySelector('.walk-method');
  const choices = [...levels.querySelectorAll('[data-n]')];
  const runSteps = levels.querySelector('.run-steps');
  let interval;
  function stopSteps() {
    clearInterval(interval);
    interval = null;
    runSteps.textContent = 'Play';
    runSteps.setAttribute('aria-pressed','false');
  }
  runSteps.addEventListener('click', () => {
    if (interval) return stopSteps();
    let i=0;
    count=+choices[i].dataset.n;
    draw();
    runSteps.textContent='Pause';
    runSteps.setAttribute('aria-pressed','true');
    interval=setInterval(() => {
      count=+choices[++i].dataset.n;
      draw();
      if (i===choices.length-1) stopSteps();
    }, 1350);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSteps(); });
  let ladders, walkSpan;
  // The first exits from each coarser lattice are again fair, independent
  // signs. Continue tossing after step 4096 if a coarser clock needs it.
  function nestedWalks() {
    const sizes = choices.map(b => +b.dataset.n);
    ladders = Object.fromEntries(sizes.map(n => [n, []]));
    walkSpan = 1;
    for (let i=0; i<24; i++) {
      const paths = sizes.map(n => ({n, step:Math.sqrt(4096/n), y:0, points:[0]}));
      let y=0, active=paths.length;
      while (active) {
        y += random()<.5 ? -1 : 1;
        for (const p of paths) {
          if (p.points.length > p.n || Math.abs(y-p.y)<p.step) continue;
          p.points.push(y/64);
          walkSpan = Math.max(walkSpan, Math.abs(y/64));
          p.y=y;
          if (p.points.length===p.n+1) active--;
        }
      }
      for (const p of paths) ladders[p.n].push(p.points);
    }
  }
  let sample, bridges, span;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  }
  function simulate() {
    sample = Array.from({ length: 24 }, () => {
      const w = [0];
      for (let i = 0; i < steps; i++) {
        const z = Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
        w.push(w[i] + z / Math.sqrt(steps));
      }
      return w;
    });
    bridges = sample.map(w => w.map((v, i) => v - i / steps * w[steps]));
    // Keep the axes fixed when switching between the two views.
    span = Math.max(1.25, ...sample.flat().map(Math.abs), ...bridges.flat().map(Math.abs));
  }
  function add(tag, props) {
    const elem = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(props)) elem.setAttribute(key, val);
    group.append(elem);
    return elem;
  }
  function draw() {
    group.replaceChildren();
    const walk = mode===2;
    if (walk && !ladders) nestedWalks();
    const curves = walk ? ladders[count] : mode===1 ? bridges : sample;
    const steps = curves[0].length-1;
    levels.hidden=method.hidden=!walk;
    if (!walk) method.open=false;
    choices.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===count)));
    const x = i => +(12 + 496 * i / steps).toFixed(2);
    const y = v => +(150 - v * 135 / (walk ? walkSpan : span)).toFixed(2);
    for (let i = 0; i <= 8; i++) {
      add('path', { d: 'M' + x(steps*i/8) + ' 9v282', class: 'guide' });
    }
    add('path', { d: 'M4 150H516', class: 'zero' });
    curves.forEach((curve, index) => {
      const highlight = index === curves.length - 1;
      const line = add('polyline', {
        points: curve.map((v, i) => x(i) + ',' + y(v)).join(' '),
        class: highlight ? 'trace featured' : 'trace'
      });
      if (highlight && !motionPreference.matches) {
        const length = line.getTotalLength();
        line.animate([{strokeDasharray: length, strokeDashoffset: length},
                      {strokeDasharray: length, strokeDashoffset: 0}], {duration: walk ? 500 : 1850, easing:'ease-out'});
      }
    });
    for (const i of [0, steps]) {
      add('circle', { cx: x(i), cy: y(curves[curves.length - 1][i]), r: 4.2, class: 'endpoint' });
    }
    controls.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.bridge === mode)));
    note.textContent = walk ? '24 simple random walks, each with '+count.toLocaleString('en-US')+' steps of ±1/'+Math.sqrt(count)+'. As the steps get finer, their distribution approaches Brownian motion.' :
      mode===1 ? '24 Brownian bridges start and end at zero.' : 'The same 24 paths before conditioning. Each starts at zero and ends freely.';
    document.querySelector('#sim-title').textContent=walk?'Rescaled simple random walks':mode===1?'Brownian bridges':'Brownian motion';
    document.querySelector('#sim-desc').textContent=note.textContent;
  }
  controls.forEach(b => b.addEventListener('click', () => {
    stopSteps();
    mode = +b.dataset.bridge;
    draw();
  }));
  choices.forEach(b=>b.addEventListener('click',()=>{ stopSteps(); count=+b.dataset.n; draw(); }));
  document.querySelector('.resample').addEventListener('click', () => {
    stopSteps();
    if (mode===2) nestedWalks(); else simulate();
    draw();
  });
  motionPreference.addEventListener('change', () => { stopSteps(); draw(); });
  simulate();
  draw();
}
initSimulation();

const filters = document.querySelector('#filters');
const projects = document.querySelectorAll('[data-area]');
function selectArea(area) {
  for (const b of filters.children) b.setAttribute('aria-pressed', String(b.dataset.filter === area));
  for (const project of projects) project.hidden = area !== 'all' && project.dataset.area !== area;
  for (const group of document.querySelectorAll('.studies, .ai-row, .project-list')) {
    group.hidden = !group.querySelector('article:not([hidden])');
  }
}
filters.hidden = false;
for (const b of filters.children) b.addEventListener('click', () => selectArea(b.dataset.filter));

// Keep long-standing links from publications, résumés and other sites usable.
function followProject() {
  const old = { 'ai-llm':'gestaltmml', 'quant-finance':'green-alpha', 'archived-quant-harness':'backtesting' };
  const id = location.hash.slice(1);
  if (id==='walk-limit') {
    document.querySelector('[data-bridge="2"]').click();
    return;
  }
  if (id==='random-tables') {
    location.replace('publications.html#table-enumeration');
    return;
  }
  const target = document.getElementById(old[id] || id);
  if (!target) return;
  const article = target.closest('[data-area]');
  if (!article) return;
  if (article.hidden) selectArea('all');
  target.scrollIntoView();
}
// A repeated jump to the same fragment must reveal a filtered-out project too.
document.querySelector('.intro a[href="#quantum-surface"]').addEventListener('click', () => {
  if (document.querySelector('#random-geometry').hidden) selectArea('all');
});
window.addEventListener('hashchange', followProject);
followProject();

const walk = document.querySelector('.walk-print');
const motionButton = walk.querySelector('.motion-switch');
const paths = Array.from(walk.querySelectorAll('img[data-animation]'));
const stills = paths.map(image => image.getAttribute('src'));
let animate = !motionPreference.matches;

function renderWalk() {
  const selected = walk.querySelector('#many-walks').checked ? 0 : 1;
  paths.forEach((image, index) => {
    const source = animate && index === selected ? image.dataset.animation : stills[index];
    if (image.getAttribute('src') !== source) image.src = source;
  });
  motionButton.textContent = animate ? 'Show still' : 'Animate paths';
}

motionButton.hidden = false;
motionButton.addEventListener('click', () => {
  animate = !animate;
  renderWalk();
});
walk.addEventListener('change', renderWalk);
motionPreference.addEventListener('change', () => {
  animate = !motionPreference.matches;
  renderWalk();
});
renderWalk();

const video = document.querySelector('.epigram-demos video');
const demoLinks = document.querySelectorAll('.demo-picker a');
let videoVisible = false;
let resumeOnReturn = true;

for (const link of demoLinks) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (video.src !== link.href) {
      for (const item of demoLinks) item.removeAttribute('aria-current');
      link.setAttribute('aria-current', 'true');
      video.poster = link.href.replace(/\.mp4$/, '.webp');
      video.src = link.href;
      video.setAttribute('aria-label', 'Epigram walkthrough: ' + link.textContent);
    }
    video.play().catch(() => {}); // Native controls remain available when autoplay is blocked.
  });
}
function startPreview() {
  if (!motionPreference.matches && resumeOnReturn) video.play().catch(() => {});
}

motionPreference.addEventListener('change', () => {
  if (motionPreference.matches) {
    video.pause();
  } else if (videoVisible) {
    startPreview();
  }
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    const visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
    if (visible === videoVisible) return;
    videoVisible = visible;
    if (visible) {
      startPreview();
    } else {
      resumeOnReturn = !video.paused;
      video.pause();
    }
  }, { threshold: [0, 0.25] }).observe(video);
} else {
  startPreview();
}

const tourDialog = document.querySelector('.tour-dialog');
if (tourDialog && typeof tourDialog.showModal === 'function') {
  const tourImage = tourDialog.querySelector('img');
  const tourTitle = tourDialog.querySelector('h2');
  const original = tourDialog.querySelector('.original-media');
  const mediaLinks = document.querySelectorAll('a[data-tour], #work figure a[href$=".webp"]');
  for (const link of mediaLinks) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const preview = link.closest('figure')?.querySelector('img');
      const projectTitle = link.closest('article')?.querySelector('h3')?.textContent;
      tourTitle.textContent = link.dataset.tour || projectTitle || 'Project figure';
      original.href = link.href;
      tourImage.src = link.href;
      tourImage.alt = link.dataset.tour || preview?.alt || tourTitle.textContent;
      tourDialog.showModal();
    });
  }
  tourDialog.addEventListener('close', () => { tourImage.removeAttribute('src'); });
}
