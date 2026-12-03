(()=>{
  const textTargets=[...document.querySelectorAll('[data-cms-text]')];
  const imageTargets=[...document.querySelectorAll('[data-cms-image]')];
  const linkTargets=[...document.querySelectorAll('[data-cms-href]')];
  const setLogoFallback=(image,show)=>{
    image.style.display=show?'none':'';
    const fallback=image.nextElementSibling;
    if(fallback?.classList.contains('logo-fb')){
      fallback.classList.toggle('logo-fallback-hidden',!show);
    }
  };
  textTargets.forEach(el=>{
    el.dataset.cmsDefaultText=el.tagName==='META'?el.content:el.textContent;
  });
  imageTargets.forEach(el=>{el.dataset.cmsDefaultUrl=el.getAttribute(el.tagName==='LINK'?'href':'src')||''});
  linkTargets.forEach(el=>{el.dataset.cmsDefaultHref=el.getAttribute('href')||''});
  imageTargets.filter(el=>el.dataset.cmsImage==='logo').forEach(image=>{
    image.addEventListener('load',()=>setLogoFallback(image,false));
    image.addEventListener('error',()=>setLogoFallback(image,true));
    if(image.complete&&!image.naturalWidth)setLogoFallback(image,true);
  });

  async function loadContent(){
    try{
      const response=await fetch('/api/content',{cache:'no-store'});
      if(!response.ok)throw new Error(`Content request failed (${response.status})`);
      const content=await response.json();
      textTargets.forEach(el=>{
        const value=content.text?.[el.dataset.cmsText];
        if(typeof value!=='string')return;
        if(el.tagName==='META')el.content=value;
        else if(el.tagName==='TITLE')document.title=value;
        else el.textContent=value;
      });
      imageTargets.forEach(el=>{
        const value=content.images?.[el.dataset.cmsImage];
        if(!value||typeof value.url!=='string')return;
        if(el.tagName==='LINK')el.setAttribute('href',value.url);
        else{
          if(el.dataset.cmsImage==='logo')setLogoFallback(el,false);
          el.setAttribute('src',value.url);
          el.style.display='';
          if(typeof value.alt==='string')el.alt=value.alt;
        }
      });
      linkTargets.forEach(el=>{
        const value=content.links?.[el.dataset.cmsHref];
        if(typeof value==='string')el.setAttribute('href',value);
      });
    }catch(error){
      console.error('Unable to load saved site content:',error);
    }
  }

  window.__cmsReady=loadContent();
})();
