(()=>{
  const fields=document.querySelector('#fields');
  const status=document.querySelector('#status');
  const saveButton=document.querySelector('#save');
  const frame=document.querySelector('#preview');
  const content={text:{},images:{},links:{}};

  function setStatus(message,kind=''){
    status.textContent=message;
    status.className=`status ${kind}`.trim();
  }

  async function checkSession(){
    const response=await fetch('/api/auth/session',{cache:'no-store'});
    if(!response.ok){location.replace('/dashboard/');return false}
    return true;
  }

  function group(title,description){
    const section=document.createElement('section');
    section.className='field-group';
    const heading=document.createElement('h2');
    heading.textContent=title;
    section.append(heading);
    if(description){
      const hint=document.createElement('p');
      hint.textContent=description;
      section.append(hint);
    }
    fields.append(section);
    return section;
  }

  function labelFor(target,key,kind){
    return target.dataset[`${kind}Label`]||target.dataset.cmsLabel||key.replaceAll('_',' ');
  }

  function renderEditor(doc,stored){
    const textGroup=group('Page text','Edit the visible copy without changing the page layout.');
    const textTargets=[...doc.querySelectorAll('[data-cms-text]')];
    for(const target of textTargets){
      const key=target.dataset.cmsText;
      if(!(key in content.text)){
        content.text[key]=stored.text?.[key]??target.dataset.cmsDefaultText??target.textContent;
        const label=document.createElement('label');
        label.className='field';
        const caption=document.createElement('span');
        caption.textContent=labelFor(target,key,'cmsText');
        const input=document.createElement('textarea');
        input.rows=2;
        input.value=content.text[key];
        input.addEventListener('input',()=>{
          content.text[key]=input.value;
          doc.querySelectorAll('[data-cms-text]').forEach(item=>{
            if(item.dataset.cmsText!==key)return;
            if(item.tagName==='META')item.content=input.value;
            else if(item.tagName==='TITLE')doc.title=input.value;
            else item.textContent=input.value;
          });
        });
        label.append(caption,input);
        textGroup.append(label);
      }
    }

    const imageGroup=group(
      'Images, logo & favicon',
      'Paste an HTTPS image URL or a path on this site. Cloudflare image-resizing URLs work here too.',
    );
    const imageTargets=[...doc.querySelectorAll('[data-cms-image]')];
    for(const target of imageTargets){
      const key=target.dataset.cmsImage;
      if(key in content.images)continue;
      const url=stored.images?.[key]?.url??target.dataset.cmsDefaultUrl??'';
      const alt=stored.images?.[key]?.alt??target.alt??'';
      content.images[key]={url,alt};

      const label=document.createElement('label');
      label.className='field image-field';
      const caption=document.createElement('span');
      caption.textContent=labelFor(target,key,'cms');
      const input=document.createElement('input');
      input.type='text';
      input.inputMode='url';
      input.placeholder='https://example.com/image.webp or /images/image.webp';
      input.value=url;
      const altInput=document.createElement('input');
      altInput.type='text';
      altInput.placeholder='Alternative text (optional)';
      altInput.value=alt;
      const preview=document.createElement('img');
      preview.className='image-preview';
      preview.alt='';
      preview.hidden=!url;
      preview.src=url;
      input.addEventListener('input',()=>{
        content.images[key].url=input.value.trim();
        preview.hidden=!input.value.trim();
        if(input.value.trim())preview.src=new URL(input.value.trim(),frame.contentWindow.location.href).href;
        doc.querySelectorAll('[data-cms-image]').forEach(item=>{
          if(item.dataset.cmsImage!==key)return;
          if(item.tagName==='LINK')item.href=input.value.trim();
          else{
            item.src=input.value.trim();
            item.alt=altInput.value;
            item.style.display='';
            if(item.nextElementSibling?.classList.contains('logo-fb'))item.nextElementSibling.classList.add('logo-fallback-hidden');
          }
        });
      });
      altInput.addEventListener('input',()=>{
        content.images[key].alt=altInput.value;
        doc.querySelectorAll('img[data-cms-image]').forEach(item=>{
          if(item.dataset.cmsImage===key)item.alt=altInput.value;
        });
      });
      label.append(caption,input,altInput,preview);
      imageGroup.append(label);
    }

    const linkGroup=group('Links','Update external profiles and contact links.');
    const linkTargets=[...doc.querySelectorAll('[data-cms-href]')];
    for(const target of linkTargets){
      const key=target.dataset.cmsHref;
      if(key in content.links)continue;
      content.links[key]=stored.links?.[key]??target.dataset.cmsDefaultHref??'';
      const label=document.createElement('label');
      label.className='field';
      const caption=document.createElement('span');
      caption.textContent=labelFor(target,key,'cms');
      const input=document.createElement('input');
      input.type='text';
      input.value=content.links[key];
      input.addEventListener('input',()=>{
        content.links[key]=input.value.trim();
        doc.querySelectorAll('[data-cms-href]').forEach(item=>{
          if(item.dataset.cmsHref===key)item.href=input.value.trim();
        });
      });
      label.append(caption,input);
      linkGroup.append(label);
    }
  }

  async function start(){
    if(!await checkSession())return;
    const response=await fetch('/api/content',{cache:'no-store'});
    if(!response.ok)throw new Error('Unable to load saved content.');
    const stored=await response.json();
    await new Promise((resolve,reject)=>{
      if(frame.contentDocument?.readyState==='complete'){resolve();return}
      frame.addEventListener('load',resolve,{once:true});
      frame.addEventListener('error',()=>reject(new Error('Unable to load website preview.')),{once:true});
    });
    await frame.contentWindow.__cmsReady;
    renderEditor(frame.contentDocument,stored);
    saveButton.disabled=false;
    setStatus('Editor ready. Update fields and save when finished.','success');
  }

  saveButton.addEventListener('click',async()=>{
    saveButton.disabled=true;
    setStatus('Saving changes…');
    try{
      const response=await fetch('/api/content',{
        method:'PUT',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(content)
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to save changes.');
      setStatus('Changes saved and published.','success');
    }catch(error){
      setStatus(error.message||'Unable to save changes.','error');
    }finally{
      saveButton.disabled=false;
    }
  });

  document.querySelector('#logout').addEventListener('click',async()=>{
    try{
      const response=await fetch('/api/auth/logout',{method:'POST'});
      if(!response.ok)throw new Error('Unable to sign out.');
      location.replace('/dashboard/');
    }catch(error){
      setStatus(error.message,'error');
    }
  });

  start().catch(error=>{
    console.error('Unable to initialize the website editor:',error);
    setStatus(error.message||'Unable to initialize the editor.','error');
  });
})();
