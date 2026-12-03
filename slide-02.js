(() => {
  const slide = document.querySelector('#slide-2');
  const control = slide.querySelector('.s2-control');
  let timeout;
  function finish() {
    clearTimeout(timeout);
    slide.classList.remove('running');
    control.textContent = 'Replay';
  }
  function play() {
    finish();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    slide.getBoundingClientRect();
    slide.classList.add('running');
    control.textContent = 'Skip animation';
    timeout = setTimeout(finish, 12000);
  }
  const observer = new MutationObserver(records => {
    if (records.some(r => r.oldValue.split(' ').includes('active') !== slide.classList.contains('active'))) {
      if (slide.classList.contains('active')) play();
      else finish();
    }
  });
  observer.observe(slide, {attributes:true, attributeFilter:['class'], attributeOldValue:true});
  control.addEventListener('click', () => slide.classList.contains('running') ? finish() : play());
  if (slide.classList.contains('active')) play();
})();
