/* Small touches for the main ("her look") pages:
   menu button, header shadow once you scroll, and sections that fade in.
   Shared by teemlab-preview and borrego-institute-preview (assets/polish.js). */
(function(){
  "use strict";
  document.documentElement.classList.add("js");
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var menu=document.querySelector(".menu"), nav=document.querySelector("header.bar nav");
  if(menu&&nav)menu.addEventListener("click",function(){var o=nav.classList.toggle("open");menu.setAttribute("aria-expanded",o)});
  var bar=document.querySelector("header.bar");
  function onScroll(){if(bar)bar.classList.toggle("scrolled",pageYOffset>8)}
  addEventListener("scroll",onScroll,{passive:true});onScroll();
  var els=document.querySelectorAll(".reveal");
  if("IntersectionObserver" in window&&!reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -6% 0px"});
    els.forEach(function(el){io.observe(el)});
  } else els.forEach(function(el){el.classList.add("in")});
})();
