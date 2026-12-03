let signedInUser = null;
const originalShow = show;
show = function(name) {
  originalShow(name);
  if (!signedInUser) return;
  if (name === 'Overview') {
    const accountCard = document.querySelector('.grid .card:last-child');
    accountCard.querySelector('.metric').textContent = signedInUser.name;
    accountCard.querySelector('p').textContent = 'Connected with Discord';
    const step = document.querySelector('.wide .card .row');
    step.querySelector('p').textContent = 'Connected with Discord';
    step.querySelector('.pill').textContent = 'Connected';
  }
  if (name === 'Account') {
    const rows = document.querySelectorAll('#content .card:first-child .row span');
    [signedInUser.name, 'Not requested', 'Signed in', 'Discord'].forEach((value,i) => rows[i].textContent = value);
    document.querySelector('#content .card.rows p').textContent = 'Your Discord profile is connected. Sign out to end this browser session.';
    document.querySelector('[data-login]').textContent = 'Sign out';
  }
};
$('loginForm').onsubmit = event => { event.preventDefault(); location.assign(DISCORD_LOGIN_URL); };
$('logout').onclick = async () => {
  if (signedInUser) {
    try {
      const response = await fetch('/api/auth?action=logout', {method:'POST'});
      if (!response.ok) throw new Error();
    } catch {
      $('toast').hidden=false;
      $('toast').textContent='Could not sign out. Please try again.';
      return;
    }
  }
  location.assign('/');
};

(async () => {
  const errors = {setup:'Discord sign-in needs application setup.',failed:'Discord sign-in failed. Please try again.',cancelled:'Discord sign-in was cancelled.'};
  const status = new URLSearchParams(location.search).get('login');
  if (status) {
    $('loginNotice').textContent=errors[status] || '';
    history.replaceState(null,'','/');
  }
  try {
    const response=await fetch('/api/auth?action=session');
    if (!response.ok) return;
    const data=await response.json();
    if (!data.user) return;
    signedInUser=data.user;
    document.querySelector('.avatar').textContent=data.user.name.slice(0,1).toUpperCase();
    const identity=document.querySelector('.aside-bottom > div');
    identity.textContent=data.user.name;
    const label=document.createElement('small');
    label.textContent='DISCORD CONNECTED';
    identity.append(label);
    document.querySelector('.top > .pill').textContent='Signed in';
    document.querySelector('.main-footer span').textContent='Member dashboard';
    preview();
  } catch { $('loginNotice').textContent='Could not check your session. Please try again.'; }
})();
