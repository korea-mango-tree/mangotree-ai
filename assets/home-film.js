(()=>{
const video=document.getElementById('mainFilm'),button=document.getElementById('filmSound');
if(!video||!button)return;
function sync(){const on=!video.muted;button.textContent=on?'사운드 ON':'사운드 OFF';button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'사운드 끄기':'사운드 켜기');}
button.addEventListener('click',()=>{video.muted=!video.muted;if(video.paused)video.play().catch(()=>{});sync();});
video.addEventListener('volumechange',sync);
video.muted=true;video.play().catch(()=>{});sync();
})();
