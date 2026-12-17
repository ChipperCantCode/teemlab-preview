/* Living Night sky: the moving background for Dr. Tamsin's preview sites.
   Shared by teemlab-preview and borrego-institute-preview (assets/sky.js).

   What it does
   - A painted, slowly drifting nebula behind the whole page (WebGL).
   - Twinkling stars, a few four-point sparkles and the odd shooting star.
   - On the home page "stage": a warm horizon glow, glowing motes drifting
     upward, and parallax layers that move at different speeds as you
     scroll or move the mouse.
   - Swaps in painted hero art when the image file exists (see assets/img/).
   - Fades sections in as they scroll into view.

   Settings come from the <body> tag:
     data-sky="dusk"   sunset sky with a sun pillar (TEEMLab)
     data-sky="night"  dark-sky night with the Milky Way (the BILD)
     data-sun="0.73"   where the sun sits across the hero, 0 to 1
   People who ask their device for reduced motion get a still sky. */
(function(){
  "use strict";
  var doc=document.documentElement, body=document.body;
  doc.classList.add("js");
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mode=body.getAttribute("data-sky")==="night"?1:0;
  var sunX=parseFloat(body.getAttribute("data-sun")||"0.7");
  var stage=document.querySelector(".stage");
  var W=innerWidth, H=innerHeight, scrollY=pageYOffset, t0=performance.now();
  var mouse={x:0,y:0,tx:0,ty:0};
  var PAR=reduce?0:0.5;           // how much slower the far sky moves than the page

  /* ---------- menu button ---------- */
  var menu=document.querySelector(".menu"), nav=document.querySelector("header.bar nav");
  if(menu&&nav){menu.addEventListener("click",function(){var o=nav.classList.toggle("open");menu.setAttribute("aria-expanded",o)});}

  /* ---------- reveal on scroll ---------- */
  var reveals=document.querySelectorAll(".reveal");
  if("IntersectionObserver" in window&&!reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -8% 0px"});
    reveals.forEach(function(el){io.observe(el)});
  } else reveals.forEach(function(el){el.classList.add("in")});

  /* ---------- hero art slot: use the painting if it exists ---------- */
  var art=stage&&stage.querySelector(".art[data-art]");
  if(art){
    var tall=art.getAttribute("data-art-tall"), wide=art.getAttribute("data-art");
    var tryLoad=function(src,fallback){
      var im=new Image();
      im.onload=function(){art.style.backgroundImage="url('"+src+"')";stage.classList.add("has-art")};
      im.onerror=function(){if(fallback)tryLoad(fallback,null)};
      im.src=src;
    };
    if(tall&&H>W)tryLoad(tall,wide);else tryLoad(wide,null);
  }

  /* ---------- canvases ---------- */
  function mk(cls,parent){var c=document.createElement("canvas");c.className=cls;c.setAttribute("aria-hidden","true");(parent||body).insertBefore(c,(parent||body).firstChild);return c}
  var skyC=mk("sky"), starC=mk("stars");
  var moteC=stage?mk("motes",stage):null;

  /* nebula shader */
  var gl=null, prog, uni={}, SKYSCALE=0.5;
  try{gl=skyC.getContext("webgl",{antialias:false,alpha:false,premultipliedAlpha:false,preserveDrawingBuffer:false})}catch(e){}
  var FRAG=[
"precision mediump float;",
"uniform vec2 uRes;uniform float uTime,uScroll,uHorizon,uMode,uDim,uSun,uGlow;",
"float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
"float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
" return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
"float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}",
"void main(){",
" vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);",
" float s=max(uRes.x,uRes.y*1.1);",
" vec2 p=px/s*2.4; p.y+=uScroll/s*2.4;",
" float t=uTime*.018;",
" vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-t*.7));",
" vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*.5),fbm(p+3.*q+vec2(8.3,2.8)-t*.35));",
" float n0=fbm(p+2.6*r); float n=smoothstep(.28,.78,n0);",
" vec3 col=vec3(.07,.03,.07);",
" col=mix(col,vec3(.3,.075,.27),n);",
" col=mix(col,vec3(.78,.2,.44),smoothstep(.45,.95,n)*clamp(length(r)-.25,0.,1.)*1.1);",
" col+=vec3(1.,.5,.28)*pow(n,3.)*smoothstep(.35,.8,r.y)*.9;",
" col+=vec3(.42,.3,.78)*pow(q.x,3.)*.45;",
" float lane=smoothstep(.5,.78,fbm(p*3.2+r*1.6+7.));",
" col*=1.-lane*.6;",
" vec2 sp=floor(px+vec2(0.,uScroll));",
" col+=vec3(1.,.92,.85)*pow(hash(sp),160.)*(.25+n*1.2);",
" if(uMode>.5){",
"  vec2 c=vec2(.55,.3)*uRes/s*2.4; vec2 d=normalize(vec2(1.,.62));",
"  float dist=dot(p-c,vec2(-d.y,d.x));",
"  float band=exp(-dist*dist*7.);",
"  float clump=fbm(p*3.+r*1.2);",
"  col+=vec3(.95,.8,.9)*band*pow(clump,1.6)*.55;",
"  col+=vec3(.5,.32,.62)*band*.16;",
"  col*=1.-band*smoothstep(.48,.72,fbm(p*6.+q*2.5+3.))*.7;",
" }",
" float above=(uHorizon-px.y)/uRes.y;",
" float g=exp(-max(above,0.)*3.)*smoothstep(-.35,0.,-max(-above,0.))*uGlow;",
" if(uMode<.5){",
"  col=mix(col,vec3(.85,.32,.36),g*.55);",
"  col=mix(col,vec3(1.,.62,.34),pow(g,2.5)*.8);",
"  col+=vec3(1.,.85,.55)*pow(g,7.)*.6;",
"  float pil=exp(-abs(px.x-uSun*uRes.x)/(uRes.x*.018+8.))*exp(-max(above,0.)*1.6)*step(0.,above);",
"  col+=vec3(1.,.75,.5)*pil*.32*(.85+.15*sin(uTime*.7));",
" } else {",
"  col+=vec3(.32,.14,.3)*g*.6;",
"  col+=vec3(.9,.5,.35)*pow(g,6.)*.25;",
" }",
" vec2 uv=gl_FragCoord.xy/uRes; col*=.82+.18*smoothstep(1.1,.3,length(uv-.5));",
" col*=uDim; col+=(hash(px+fract(uTime))-.5)/180.;",
" gl_FragColor=vec4(col,1.);",
"}"].join("\n");
  if(gl){
    var sh=function(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(s));return null}return s};
    var vs=sh(gl.VERTEX_SHADER,"attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"), fs=sh(gl.FRAGMENT_SHADER,FRAG);
    if(vs&&fs){
      prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);gl.useProgram(prog);
      var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      var loc=gl.getAttribLocation(prog,"a");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      ["uRes","uTime","uScroll","uHorizon","uMode","uDim","uSun","uGlow"].forEach(function(n){uni[n]=gl.getUniformLocation(prog,n)});
    } else gl=null;
  }
  if(!gl)skyC.style.display="none"; // CSS gradient on <body> shows instead

  /* stars */
  var sctx=starC.getContext("2d"), stars=[], sparkles=[], shooting=null, nextShoot=3000;
  function rnd(a,b){return a+Math.random()*(b-a)}
  function seedStars(){
    stars=[];sparkles=[];
    var n=Math.round(W*H/3800);
    for(var i=0;i<n;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.pow(Math.random(),4)*1.9+.5,a:rnd(.35,1),f:rnd(.4,2.2),p:rnd(0,6.28),z:rnd(.08,.22)});
    if(mode===1){ // extra dust along the Milky Way
      var cx=.55*W, cy=.3*H, dx=1, dy=.62, l=Math.hypot(dx,dy);dx/=l;dy/=l;
      for(var j=0;j<n*1.2;j++){var u=rnd(-1.2,1.2)*Math.max(W,H), v=(Math.random()+Math.random()+Math.random()-1.5)*.09*Math.max(W,H);
        stars.push({x:cx+dx*u-dy*v,y:cy+dy*u+dx*v,r:Math.random()*.9+.3,a:rnd(.15,.7),f:rnd(.4,2),p:rnd(0,6.28),z:.12});}
    }
    var ns=W<700?4:7;
    for(var k=0;k<ns;k++)sparkles.push({x:rnd(.05,.95)*W,y:rnd(.04,.55)*H,s:rnd(5,11),f:rnd(.3,.7),p:rnd(0,6.28),z:rnd(.1,.2)});
  }
  function sparkle(ctx,x,y,s,a){
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=a;
    var g=ctx.createRadialGradient(0,0,0,0,0,s*1.6);g.addColorStop(0,"rgba(255,236,200,.55)");g.addColorStop(1,"rgba(255,200,140,0)");
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,s*1.6,0,7);ctx.fill();
    ctx.fillStyle="#fff4de";ctx.beginPath();
    ctx.moveTo(0,-s);ctx.quadraticCurveTo(0,0,s,0);ctx.quadraticCurveTo(0,0,0,s);ctx.quadraticCurveTo(0,0,-s,0);ctx.quadraticCurveTo(0,0,0,-s);ctx.fill();
    ctx.restore();
  }
  function wrapY(y,z){var h=H+40;var v=(y-scrollY*z*(reduce?0:1))%h;if(v<-20)v+=h;return v}

  /* motes in the hero */
  var mctx=moteC&&moteC.getContext("2d"), motes=[], MW=0, MH=0, sprite=null;
  function seedMotes(){
    if(!moteC)return;
    MW=stage.clientWidth;MH=stage.clientHeight;
    var d=Math.min(devicePixelRatio||1,2);moteC.width=MW*d;moteC.height=MH*d;mctx.setTransform(d,0,0,d,0,0);
    motes=[];var n=Math.round(Math.min(70,MW*MH/16000));
    for(var i=0;i<n;i++)motes.push(newMote(true));
    sprite=document.createElement("canvas");sprite.width=sprite.height=64;
    var sc=sprite.getContext("2d"),g=sc.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,"rgba(255,240,200,1)");g.addColorStop(.18,"rgba(255,200,120,.8)");g.addColorStop(.5,"rgba(240,130,80,.18)");g.addColorStop(1,"rgba(240,120,80,0)");
    sc.fillStyle=g;sc.fillRect(0,0,64,64);
  }
  function newMote(any){return{x:Math.random()*MW,y:any?Math.random()*MH:MH+20,s:rnd(4,13),vy:rnd(6,20),sw:rnd(10,40),f:rnd(.2,.6),p:rnd(0,6.28),a:rnd(.25,.85)}}

  /* ---------- sizing ---------- */
  var stageTop=0, stageH=0, layers=[], copy=null;
  function measure(){
    W=innerWidth;H=innerHeight;
    var d=Math.min(devicePixelRatio||1,2);
    starC.width=W*d;starC.height=H*d;sctx.setTransform(d,0,0,d,0,0);
    skyC.width=Math.max(2,Math.round(W*SKYSCALE));skyC.height=Math.max(2,Math.round(H*SKYSCALE));
    if(gl)gl.viewport(0,0,skyC.width,skyC.height);
    if(stage){var r=stage.getBoundingClientRect();stageTop=r.top+pageYOffset;stageH=r.height;layers=[].slice.call(stage.querySelectorAll("[data-depth]"));copy=stage.querySelector(".copy");
      var sunEl=stage.querySelector("[data-sun]");if(sunEl){var sr=sunEl.getBoundingClientRect();if(sr.width)sunX=(sr.left+sr.width/2)/W}}
    seedStars();seedMotes();
  }

  /* ---------- draw one frame ---------- */
  function horizon(){ // where the warm horizon sits on screen, in CSS px
    if(!stage)return -9999;
    return stageTop+stageH*.78-scrollY*(1-PAR);
  }
  function frame(now){
    var t=(now-t0)/1000;
    if(reduce)t=40;
    var hz=horizon();
    var past=stage?Math.min(1,Math.max(0,scrollY/(stageH||1))):1;
    if(gl){
      gl.uniform2f(uni.uRes,skyC.width,skyC.height);gl.uniform1f(uni.uTime,t);
      gl.uniform1f(uni.uScroll,scrollY*.22*SKYSCALE*(reduce?0:1));gl.uniform1f(uni.uHorizon,hz*SKYSCALE);
      gl.uniform1f(uni.uMode,mode);gl.uniform1f(uni.uDim,1-.4*past);gl.uniform1f(uni.uSun,sunX);gl.uniform1f(uni.uGlow,stage?Math.max(0,1-scrollY/(stageH*.75)):0);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    /* stars */
    sctx.clearRect(0,0,W,H);
    var sb=stage?stageTop+stageH-scrollY:-1;
    var glow=stage?Math.max(0,1-scrollY/(stageH*.75)):0;
    var hzFade=function(y){var f=y>=sb?1:y>=hz?0:Math.max(0,Math.min(1,(hz-y)/(H*.3)));return 1-(1-f)*glow};
    sctx.fillStyle="#fff6e6";
    for(var i=0;i<stars.length;i++){var s=stars[i],y=wrapY(s.y,s.z),a=s.a*(.55+.45*Math.sin(t*s.f+s.p))*hzFade(y);
      if(a<.03)continue;sctx.globalAlpha=a;
      if(s.r<1.1){sctx.fillRect(s.x,y,Math.max(1,s.r*1.5),Math.max(1,s.r*1.5))}else{sctx.beginPath();sctx.arc(s.x,y,s.r,0,7);sctx.fill()}}
    sctx.globalAlpha=1;
    for(var k=0;k<sparkles.length;k++){var sp=sparkles[k],sy=wrapY(sp.y,sp.z),pulse=.5+.5*Math.sin(t*sp.f+sp.p);
      sparkle(sctx,sp.x,sy,sp.s*(.7+.5*pulse),(.35+.65*pulse)*hzFade(sy))}
    if(!reduce){
      if(!shooting&&now>nextShoot){shooting={x:rnd(.1,.8)*W,y:rnd(.03,.35)*H,vx:rnd(500,800)*(Math.random()<.5?-1:1),vy:rnd(160,300),life:0};nextShoot=now+rnd(7000,15000)}
      if(shooting){var sh=shooting;sh.life+=1/60;var x=sh.x+sh.vx*sh.life,y2=sh.y+sh.vy*sh.life,tail=.12,
        al=Math.sin(Math.min(1,sh.life/.9)*Math.PI);
        var g=sctx.createLinearGradient(x,y2,x-sh.vx*tail,y2-sh.vy*tail);g.addColorStop(0,"rgba(255,244,220,"+al+")");g.addColorStop(1,"rgba(255,200,150,0)");
        sctx.strokeStyle=g;sctx.lineWidth=1.6;sctx.beginPath();sctx.moveTo(x,y2);sctx.lineTo(x-sh.vx*tail,y2-sh.vy*tail);sctx.stroke();
        if(sh.life>.9)shooting=null}
    }
    /* hero: parallax + motes */
    if(stage){
      var inView=scrollY<stageTop+stageH;
      if(inView&&!reduce){
        mouse.x+=(mouse.tx-mouse.x)*.05;mouse.y+=(mouse.ty-mouse.y)*.05;
        var sc=Math.max(0,scrollY-stageTop+0);
        for(var L=0;L<layers.length;L++){var el=layers[L],dp=parseFloat(el.getAttribute("data-depth"));
          el.style.transform="translate3d("+(mouse.x*dp*-26).toFixed(2)+"px,"+(sc*dp+mouse.y*dp*-10).toFixed(2)+"px,0)"}
        if(copy){copy.style.transform="translate3d(0,"+(sc*.32).toFixed(1)+"px,0)";copy.style.opacity=Math.max(0,1-sc/(stageH*.75)).toFixed(3)}
      }
      if(mctx&&inView){
        mctx.clearRect(0,0,MW,MH);
        for(var m=0;m<motes.length;m++){var o=motes[m];
          if(!reduce){o.y-=o.vy/60;if(o.y<-20)motes[m]=o=newMote(false)}
          var mx=o.x+Math.sin(t*o.f+o.p)*o.sw+mouse.x*-18*o.s/13, fl=.6+.4*Math.sin(t*o.f*3+o.p);
          var edge=Math.min(1,(MH-o.y)/120,o.y/(MH*.5));
          mctx.globalAlpha=Math.max(0,o.a*fl*edge);mctx.drawImage(sprite,mx-o.s,o.y-o.s,o.s*2,o.s*2)}
        mctx.globalAlpha=1;
      }
    }
  }

  /* ---------- loop (about 30 frames a second, paused when hidden) ---------- */
  var last=0, running=false;
  function loop(now){
    if(!running)return;
    requestAnimationFrame(loop);
    if(now-last<32)return;last=now;
    frame(now);
  }
  function start(){if(reduce){frame(performance.now());return}if(!running){running=true;requestAnimationFrame(loop)}}
  document.addEventListener("visibilitychange",function(){if(document.hidden)running=false;else start()});
  addEventListener("scroll",function(){scrollY=pageYOffset;if(reduce)requestAnimationFrame(frame)},{passive:true});
  var rt;addEventListener("resize",function(){clearTimeout(rt);rt=setTimeout(function(){measure();if(reduce)frame(performance.now())},150)});
  if(!reduce)addEventListener("pointermove",function(e){if(e.pointerType!=="mouse")return;mouse.tx=e.clientX/W-.5;mouse.ty=e.clientY/H-.5},{passive:true});
  measure();start();
  addEventListener("load",function(){measure();if(reduce)frame(performance.now())});
})();
