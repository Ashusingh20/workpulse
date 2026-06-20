
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email    = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errEl    = document.getElementById('loginError');

    try {
      const res  = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();

      if (!res.ok) {
        errEl.textContent = data.error;
        errEl.classList.remove('hidden');
        return;
      }

      localStorage.setItem('wp_token', data.token);
      localStorage.setItem('wp_user', JSON.stringify(data.user));
      window.location.href = '/dashboard.html';
    } catch {
      errEl.textContent = 'Connection error. Please try again.';
      errEl.classList.remove('hidden');
    }
  });
}

function togglePassword() {
  const input = document.getElementById('loginPassword');
  input.type  = input.type === 'password' ? 'text' : 'password';
}
