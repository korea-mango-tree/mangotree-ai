(()=>{
const video=document.getElementById('mainFilm'),button=document.getElementById('filmSound');
if(!video||!button)return;
const films=[
  {src:video.querySelector('source').getAttribute('src'),label:'MANGOTREE AI+ 소개 영상'},
  {src:'assets/video/mangotree-ai-animation.mp4',label:'MANGOTREE AI+ 브랜드 애니메이션'}
];
let current=0;
video.loop=false;
video.defaultPlaybackRate=1.5;
video.playbackRate=1.5;
video.addEventListener('loadedmetadata',()=>{video.playbackRate=1.5;});
video.addEventListener('ended',()=>{
  current=(current+1)%films.length;
  video.src=films[current].src;
  video.setAttribute('aria-label',films[current].label);
  video.load();
  video.play().catch(()=>{});
});
function sync(){const on=!video.muted;button.textContent=on?'사운드 ON':'사운드 OFF';button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'사운드 끄기':'사운드 켜기');}
button.addEventListener('click',()=>{video.muted=!video.muted;if(video.paused)video.play().catch(()=>{});sync();});
video.addEventListener('volumechange',sync);
video.muted=true;video.play().catch(()=>{});sync();
})();
