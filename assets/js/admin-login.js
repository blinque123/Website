(()=>{
  const form=document.querySelector('#login-form');
  const message=document.querySelector('#message');
  const submit=form.querySelector('button[type="submit"]');

  fetch('/api/auth/session',{cache:'no-store'}).then(response=>{
    if(response.ok)location.replace('/dashboard/');
  }).catch(error=>console.error('Unable to check admin session:',error));

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    message.textContent='';
    submit.disabled=true;
    try{
      const response=await fetch('/api/auth/login',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          username:form.elements.username.value,
          password:form.elements.password.value
        })
      });
      const contentType=response.headers.get('content-type')||'';
      if(!contentType.toLowerCase().includes('application/json')){
        throw new Error(
          `Login service returned an unexpected response (HTTP ${response.status}). `+
          'Check that Pages Functions are deployed for this site.'
        );
      }
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Sign-in failed.');
      location.replace('/dashboard/');
    }catch(error){
      message.textContent=error.message||'Unable to sign in. Please try again.';
    }finally{
      submit.disabled=false;
    }
  });
})();
