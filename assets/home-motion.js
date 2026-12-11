(() => {
  const gallery=document.getElementById('mb-project-motions');
  if(!gallery)return;
  const video=gallery.querySelector('video');
  const buttons=[...gallery.querySelectorAll('[data-clip]')];
  const caption=gallery.querySelector('figcaption');
  for(const button of buttons)button.addEventListener('click',()=>{
    if(button.getAttribute('aria-pressed')==='true'){
      if(video.paused)video.play()?.catch(()=>{});
      return;
    }
    video.pause();
    video.src=button.dataset.clip;
    video.poster=button.dataset.poster;
    video.setAttribute('aria-label',button.dataset.title);
    caption.textContent=button.dataset.title+' · '+button.dataset.duration+' ثانیه';
    for(const choice of buttons)choice.setAttribute('aria-pressed',String(choice===button));
    video.load();
  });
})();
