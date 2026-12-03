(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(pointer:fine)').matches;
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
document.getElementById('yr').textContent=new Date().getFullYear();

/* Split hero heading into animated words */
$$('.split').forEach(h=>{
  let d=0;
  const walk=n=>{[...n.childNodes].forEach(c=>{
    if(c.nodeType===3){
      const f=document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w=>{
        if(!w)return;
        if(/^\s+$/.test(w)){f.appendChild(document.createTextNode(w));return}
        const o=document.createElement('span');o.className='word';
        const i=document.createElement('span');i.textContent=w;i.style.transitionDelay=(.15+d++*.09)+'s';
        o.appendChild(i);f.appendChild(o);
      });
      c.replaceWith(f);
    }else if(c.nodeType===1&&c.tagName!=='BR')walk(c);
  })};
  walk(h);
});

/* Preloader */
const bar=$('#plb');let p=0;
const tick=setInterval(()=>{p=Math.min(p+Math.random()*18,92);bar.style.width=p+'%'},120);
const finish=()=>{clearInterval(tick);bar.style.width='100%';
  setTimeout(()=>{$('#pre').classList.add('done');document.body.classList.remove('loading');document.body.classList.add('ready');countUp()},350)};
if(document.readyState==='complete')setTimeout(finish,500);else addEventListener('load',()=>setTimeout(finish,300));
setTimeout(finish,3500);
let counted=false;
function countUp(){if(counted)return;counted=true;
  $$('.count').forEach(el=>{const to=+el.dataset.to,dur=RM?0:2000,t0=performance.now();
    const step=t=>{const k=Math.min((t-t0)/(dur||1),1),e=1-Math.pow(1-k,4);el.textContent=Math.round(to*e).toLocaleString();if(k<1)requestAnimationFrame(step)};
    requestAnimationFrame(step)})}

/* Nav, progress, back-to-top, active link */
const nb=$('#nb'),prog=$('#progress'),top=$('#top'),links=$$('.nk a');
const secs=links.map(a=>$(a.getAttribute('href'))).filter(Boolean);
const onScroll=()=>{const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  nb.classList.toggle('sc',y>30);prog.style.transform=`scaleX(${h>0?y/h:0})`;top.classList.toggle('show',y>700);
  let cur=secs[0];secs.forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)cur=s});
  links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+cur.id));
};
addEventListener('scroll',onScroll,{passive:true});onScroll();
top.onclick=()=>scrollTo({top:0,behavior:'smooth'});

/* Mobile menu */
const hm=$('#hm'),nk=$('#nk');
hm.onclick=()=>{hm.classList.toggle('x');nk.classList.toggle('open')};
links.forEach(a=>a.addEventListener('click',()=>{hm.classList.remove('x');nk.classList.remove('open')}));

/* Scroll reveal with stagger */
$$('.wg,.cg').forEach(g=>$$('.reveal',g).forEach((el,i)=>el.style.setProperty('--dl',i*.12+'s')));
$$('.sf').forEach(u=>$$('li',u).forEach((li,i)=>li.style.setProperty('--i',i)));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15,rootMargin:'0px 0px -60px 0px'});
$$('.reveal').forEach(el=>io.observe(el));

/* Service image crossfade slideshow */
$$('.si').forEach(si=>{
  const imgs=$$('img',si).filter(Boolean);
  imgs.forEach(im=>{
    im.addEventListener('error',()=>{
      if(im.dataset.cmsImage){im.classList.add('cms-image-error');build()}
      else{im.remove();build()}
    });
    im.addEventListener('load',()=>im.classList.remove('cms-image-error'));
  });
  let i=0,timer,dots;
  function build(){
    const list=$$('img',si);if(dots)dots.remove();
    if(!list.length)return;
    dots=document.createElement('div');dots.className='dots';
    list.forEach((_,k)=>{const b=document.createElement('b');dots.appendChild(b)});si.appendChild(dots);
    i=0;show();
  }
  function show(){const list=$$('img',si),bs=$$('.dots b',si);if(!list.length)return;
    i%=list.length;list.forEach((im,k)=>im.classList.toggle('act',k===i));
    bs.forEach((b,k)=>{b.classList.remove('act');void b.offsetWidth;if(k===i)b.classList.add('act')});}
  build();
  const vis=new IntersectionObserver(([e])=>{clearInterval(timer);if(e.isIntersecting&&!RM)timer=setInterval(()=>{i++;show()},4000)});
  vis.observe(si);
});

/* Pointer effects (desktop only) */
if(fine&&!RM){
  const glow=$('#glow');
  addEventListener('pointermove',e=>{glow.style.left=e.clientX+'px';glow.style.top=e.clientY+'px'},{passive:true});

  // Spotlight border + 3D tilt
  $$('.sc,.wc').forEach(c=>{
    c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      c.style.setProperty('--mx',x+'px');c.style.setProperty('--my',y+'px');
      if(c.classList.contains('tilt')&&c.classList.contains('in')){
        const rx=(y/r.height-.5)*-12,ry=(x/r.width-.5)*12;
        c.style.transform=`perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-6px)`;}
    });
    c.addEventListener('pointerleave',()=>{if(c.classList.contains('tilt'))c.style.transform=''});
  });

  // Magnetic buttons
  $$('.magnetic').forEach(b=>{
    b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();
      b.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.25}px,${(e.clientY-r.top-r.height/2)*.35}px)`});
    b.addEventListener('pointerleave',()=>b.style.transform='');
  });

  // Hero visual parallax
  const hv=$('#hv');
  addEventListener('pointermove',e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
    hv.style.transform=`rotateY(${x*18}deg) rotateX(${-y*18}deg)`},{passive:true});
}

/* Particle network canvas */
const cv=$('#fx'),ctx=cv.getContext('2d');
let W,H,pts=[],mouse={x:-9999,y:-9999},dpr=Math.min(devicePixelRatio||1,2);
function size(){W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';
  const n=Math.min(90,Math.floor(innerWidth*innerHeight/16000));
  pts=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35*dpr,vy:(Math.random()-.5)*.35*dpr,r:(Math.random()*1.6+.6)*dpr}));}
size();addEventListener('resize',size);
addEventListener('pointermove',e=>{mouse.x=e.clientX*dpr;mouse.y=e.clientY*dpr},{passive:true});
const L=130*dpr;
function draw(){
  ctx.clearRect(0,0,W,H);
  for(const p of pts){
    p.x+=p.vx;p.y+=p.vy;
    if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;
    const dx=p.x-mouse.x,dy=p.y-mouse.y,d=Math.hypot(dx,dy);
    if(d<150*dpr){p.x+=dx/d*1.2;p.y+=dy/d*1.2}
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fillStyle='rgba(120,190,255,.7)';ctx.fill();
  }
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
    const a=pts[i],b=pts[j],d=Math.hypot(a.x-b.x,a.y-b.y);
    if(d<L){ctx.strokeStyle=`rgba(80,170,255,${(1-d/L)*.22})`;ctx.lineWidth=dpr*.8;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  }
  if(!RM&&!document.hidden)requestAnimationFrame(draw);
}
draw();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!RM)requestAnimationFrame(draw)});
})();
