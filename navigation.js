const header = document.querySelector('.uss-header');
const menu = header.querySelector('.uss-menu');
const team = header.querySelector('.uss-team-menu');
const mobile = window.matchMedia('(max-width: 1120px)');

function closeMenus() {
  if (team) team.open = false;
  menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('click', () => {
  if (menu.getAttribute('aria-expanded') === 'true') closeMenus();
  else menu.setAttribute('aria-expanded', 'true');
});
header.classList.add('interactive');
mobile.addEventListener('change', closeMenus);
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) closeMenus();
  else if (team && !team.contains(event.target)) team.open = false;
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) closeMenus();
  else if (team && !team.contains(event.target)) team.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (team?.open) {
    team.open = false;
    team.querySelector('summary').focus();
  } else if (menu.getAttribute('aria-expanded') === 'true') {
    closeMenus();
    menu.focus();
  }
});
window.addEventListener('pageshow', closeMenus);

const current = location.pathname.replace(/index[.]html$/, '');
for (const link of header.querySelectorAll('nav a')) {
  if (link.pathname === current) link.setAttribute('aria-current', 'page');
}
