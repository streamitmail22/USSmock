// The public site and crop tool share source coordinates (percent of the original image).
const photoFraming = (() => {
  const phone = window.matchMedia('(max-width: 575px)');
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  function read(img, mobile = false) {
    const input = (mobile && img.dataset.phoneCrop || img.dataset.crop || '').trim();
    let trim = input.split(/[ ,]+/).map(Number);
    if (trim.length !== 4 || trim.some(n => !Number.isFinite(n) || n < 0) ||
        trim[0]+trim[2] > 95.00001 || trim[1]+trim[3] > 95.00001) trim = [0,0,0,0];
    const [left, top, right, bottom] = trim;
    const value = key => parseFloat(img.style.getPropertyValue((mobile ? '--phone-' : '--') + key));
    return { left, top, right, bottom, x:value('x'), y:value('y'), zoom:Math.round(value('zoom')*100) };
  }

  // Find the largest rectangle inside the crop with the actual frame's proportions.
  // Keep the subject centred until an edge would expose space outside the crop.
  function visible(sourceRatio, frameRatio, s) {
    const ratio = frameRatio / sourceRatio;
    const width = 100-s.left-s.right, height = 100-s.top-s.bottom;
    const h = Math.min(height, width/ratio)*100/s.zoom;
    const w = h*ratio;
    return {
      w, h,
      left:clamp(s.x-w/2, s.left, 100-s.right-w),
      top:clamp(s.y-h/2, s.top, 100-s.bottom-h),
      scale:100/Math.max(w,h)
    };
  }

  function apply(img) {
    if (!img.naturalWidth || !img.clientHeight || !img.clientWidth) return;
    const area = visible(img.naturalWidth/img.naturalHeight, img.clientWidth/img.clientHeight, read(img,phone.matches));
    // CSS cover crops first. Scaling around the same point preserves the requested offset.
    const position = (start, size) => (size >= 99.99999 ? 50 : clamp(100*start/(100-size),0,100)) + '%';
    img.style.setProperty('--focus', position(area.left, area.w)+' '+position(area.top, area.h));
    img.style.scale = area.scale;
  }

  const images = document.querySelectorAll('img[data-frame]');
  const observer = new ResizeObserver(entries => entries.forEach(entry => apply(entry.target)));
  images.forEach(img => {
    img.addEventListener('load', () => apply(img));
    observer.observe(img);
    apply(img);
  });
  phone.addEventListener('change', () => images.forEach(apply));
  return { read, visible, clamp };
})();
