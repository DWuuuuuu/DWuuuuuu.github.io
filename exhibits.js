(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function near(el,fn,margin='0px'){
    if (!('IntersectionObserver' in window)) return fn(true);
    const observer=new IntersectionObserver(entries=>fn(entries[0].isIntersecting),{rootMargin:margin});
    observer.observe(el);
  }
  function pressed(el,on){el.setAttribute('aria-pressed',String(on));}
  function mountSurface(){
    const section=document.querySelector('.surface-panel');
    const canvas=section.querySelector('canvas');
    const rotate=section.querySelector('.rotate-map');
    const sizes=section.querySelectorAll('[data-size]');
    const notice=section.querySelector('[role="status"]');
    const traceColors=['.ex-left','.ex-right'];
    let seed=19, n=1024, model, frame, spin=!reduced.matches, visible=false, last=0;
    let pointer=null, serial=1;
    function draw(){
      if(model) SurfaceDemo.paint(canvas,model);
    }
    function repeat(t){
      if(t-last>=48){
        model.angle+=(Math.min(70,t-last))*.00019;
        last=t;
        draw();
      }
      frame=requestAnimationFrame(repeat);
    }
    function motion(){
      cancelAnimationFrame(frame);
      rotate.textContent=spin?'Pause':'Rotate';
      pressed(rotate,spin);
      if(spin && model && visible && !document.hidden){
        last=performance.now();
        frame=requestAnimationFrame(repeat);
      }
    }
    function reset(){
      model=SurfaceDemo.build(seed,n);
      const far=Math.max(...model.distance);
      section.querySelector('#map-distance').textContent=far+' edges from root';
      const paths=[model.left,model.right].map(o=>o.value);
      const upper=Math.max(...paths[0],...paths[1]);
      paths.forEach((a,j)=>{
        let d='M0 48 ';
        for(let i=0;i<a.length;i++){
          const x=(i*560/(a.length-1)).toFixed(2);
          d+='L'+x+' '+(48+(j?1:-1)*a[i]*44/upper).toFixed(2);
        }
        section.querySelector(traceColors[j]).setAttribute('d',d+'Z');
      });
      notice.textContent='Sample '+serial+', '+n+' cells. Maximum distance from root '+far+' edges.';
      sizes.forEach(b=>pressed(b,Number(b.dataset.size)===n));
      draw(); motion();
    }
    near(section,shown=>{if(shown&&!model)reset();},'680px');
    near(canvas,shown=>{ visible=shown; motion(); });
    document.addEventListener('visibilitychange',motion);
    reduced.addEventListener('change',()=>{spin=!reduced.matches;motion();});
    rotate.addEventListener('click',()=>{spin=!spin;motion();});
    section.querySelector('.new-map').addEventListener('click',()=>{
      seed=crypto.getRandomValues(new Uint32Array(1))[0];serial++;reset();
    });
    sizes.forEach(b=>b.addEventListener('click',()=>{n=Number(b.dataset.size);reset();}));
    canvas.addEventListener('pointerdown',e=>{
      if (!model) return;
      pointer={x:e.clientX,y:e.clientY,a:model.angle,p:model.pitch,id:e.pointerId};
      canvas.setPointerCapture(e.pointerId);
      spin=false;motion();
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pointer || pointer.id!==e.pointerId) return;
      model.angle=pointer.a+(e.clientX-pointer.x)*.013;
      model.pitch=pointer.p-(e.clientY-pointer.y)*.013;
      draw();
    });
    canvas.addEventListener('lostpointercapture',()=>{pointer=null;});
    canvas.addEventListener('keydown',e=>{
      if(!model || !['Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();spin=false;motion();
      if(e.key==='Home'){model.angle=.18;model.pitch=-.35;}
      if(e.key==='ArrowLeft')model.angle-=.18;
      if(e.key==='ArrowRight')model.angle+=.18;
      if(e.key==='ArrowUp')model.pitch+=.18;
      if(e.key==='ArrowDown')model.pitch-=.18;
      draw();
    });
  }

  // The original report plates stay intact, including the author’s own legends.
  function mountAtlas(){
    const frames={
      ca:['california-leed','California LEED','green-buildings-fl-ca.pdf#page=5',[['Bay Area',.27,.465,4.4],['Los Angeles',.636,.79,4.6],['San Diego',.723,.915,5]]],
      fl:['florida-leed','Florida LEED','green-buildings-fl-ca.pdf#page=4',[['Tampa Bay',.713,.493,4.3],['Orlando',.785,.397,5],['South Florida',.955,.71,4.2]]],
      es:['florida-energy-star','Florida Energy Star','mina-primer-july-2025.pdf#page=7',[['Tampa Bay',.69,.50,4.3],['Orlando',.78,.39,5],['South Florida',.936,.704,4.2]]]
    };
    const atlas=document.querySelector('.atlas'), box=atlas.querySelector('.atlas-box');
    const map=box.querySelector('img'), options=atlas.querySelectorAll('[data-region]');
    const focuses=atlas.querySelector('.focus-links'), status=atlas.querySelector('[role="status"]');
    let region='ca',zoom=1,x=0,y=0,drag=null,preset=0;
    function apply(){
      if(!map.naturalWidth||!box.clientWidth) return;
      const w=box.clientWidth,h=box.clientHeight;
      const factor=Math.min(w/map.naturalWidth,h/map.naturalHeight);
      const iw=factor*map.naturalWidth,ih=factor*map.naturalHeight;
      function bound(val,range){const k=Math.max(0,range/2);return Math.max(-k,Math.min(k,val));}
      x=bound(x,iw*zoom-w); y=bound(y,ih*zoom-h);
      map.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
      box.classList.toggle('zoomed',zoom>1);
      box.querySelector('[data-zoom="1"]').disabled=zoom>=8;
      box.querySelector('[data-zoom="-1"]').disabled=zoom<=1;
      [...focuses.children].forEach((b,i)=>pressed(b,i===preset));
    }
    function focus(i){
      const [name,cx,cy,s]=[['Full state',.5,.5,1],...frames[region][3]][i];
      preset=i;zoom=s;
      const factor=map.naturalWidth?Math.min(box.clientWidth/map.naturalWidth,box.clientHeight/map.naturalHeight):1;
      x=(.5-cx)*map.naturalWidth*factor*s;
      y=(.5-cy)*map.naturalHeight*factor*s;
      status.textContent=frames[region][1]+', '+name;
      apply();
    }
    function select(key){
      region=key;
      const [file,title,source,list]=frames[key];
      options.forEach(b=>pressed(b,b.dataset.region===region));
      box.classList.add('changing');
      map.alt=title+' premium by ZIP code, with higher estimates in darker blue.';
      const src='assets/mina/'+file+'.webp';
      map.src=src;
      atlas.querySelector('.map-report').href='assets/mina/'+source;
      const open=atlas.querySelector('.map-open');
      open.href=src;open.dataset.tour=title+' by ZIP code';
      focuses.replaceChildren();
      ['Full state',...list.map(t=>t[0])].forEach((label,i)=>{
        const b=document.createElement('button'); b.type='button';b.textContent=label;
        b.addEventListener('click',()=>focus(i));focuses.append(b);
      });
      focus(0);
      requestAnimationFrame(()=>requestAnimationFrame(()=>box.classList.remove('changing')));
    }
    function adjust(by){
      const old=zoom;zoom=Math.min(8,Math.max(1,zoom*(by>0?1.6:1/1.6)));
      x*=zoom/old;y*=zoom/old;preset=zoom===1?0:-1;
      apply();status.textContent='Zoom '+zoom.toFixed(1)+'×';
    }
    map.addEventListener('load',()=>preset>=0 ? focus(preset) : apply());
    options.forEach(b=>b.addEventListener('click',()=>select(b.dataset.region)));
    box.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>adjust(+b.dataset.zoom)));
    box.addEventListener('pointerdown',e=>{
      if(zoom===1 || e.target.closest('button'))return;
      drag=[e.clientX-x,e.clientY-y]; box.setPointerCapture(e.pointerId);box.classList.add('moving');
    });
    box.addEventListener('pointermove',e=>{
      if(!drag)return;
      x=e.clientX-drag[0];y=e.clientY-drag[1];preset=-1;apply();
    });
    box.addEventListener('lostpointercapture',()=>{drag=null;box.classList.remove('moving');});
    box.addEventListener('keydown',e=>{
      if(e.target!==box)return;
      const d={ArrowLeft:[36,0],ArrowRight:[-36,0],ArrowDown:[0,-36],ArrowUp:[0,36]}[e.key];
      if(d){x+=d[0];y+=d[1];preset=-1;apply();}
      else if(e.key==='Home') focus(0);
      else if(['+','=','-'].includes(e.key))adjust(e.key==='-'?-1:1);
      else return;
      e.preventDefault();
    });
    select(region);
    if('ResizeObserver' in window) new ResizeObserver(()=>preset>=0?focus(preset):apply()).observe(box);
  }

  function fieldTour(){
    const tour=document.querySelector('.fa-demo');
    const steps=[...tour.querySelectorAll('[data-slide]')];
    const captions=['The original website and campaign brief','Three different openings tied to the same source','Editing the campaign headline and preview','A final review of the creative and success metric'];
    const cover=tour.querySelector('img'), play=tour.querySelector('.play-field');
    const enlarge=tour.querySelector('.fa-frame');
    let index=0, running=!reduced.matches, visible=false, timer=0;
    function show(i){
      index=i;
      steps.forEach((b,j)=>pressed(b,i===j));
      cover.src='assets/fieldangle/fa-'+steps[i].dataset.slide+'.png';
      enlarge.href=cover.src;
      enlarge.dataset.tour='Fieldangle · '+steps[i].textContent;
      cover.alt='Fieldangle’s Ridge Journal demo. '+captions[i]+'.';
      if(!reduced.matches)cover.animate([{opacity:.2},{opacity:1}],{duration:330});
    }
    function schedule(){
      clearInterval(timer);
      pressed(play,running);play.textContent=running?'Pause tour':'Play tour';
      if(visible&&running&&!document.hidden)timer=setInterval(()=>show((index+1)%steps.length),4200);
    }
    near(tour,v=>{visible=v;schedule();});
    document.addEventListener('visibilitychange',schedule);
    reduced.addEventListener('change',()=>{running=!reduced.matches;schedule();});
    enlarge.addEventListener('click',()=>{running=false;schedule();});
    play.addEventListener('click',()=>{running=!running;schedule();});
    steps.forEach((b,i)=>b.addEventListener('click',()=>{running=false;show(i);schedule();}));
  }
  mountAtlas();
  fieldTour();
  mountSurface();
  for(const el of document.querySelectorAll('.research-art,.welding')) {
    near(el,visible=>el.classList.toggle('in-view',visible));
  }
})();
