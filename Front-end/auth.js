const API_BASE_URL = 'https://ticketfaso-production-762dcd87.up.railway.app';

function getOrCreateMessageElement(form) {
    let message = form.querySelector('.form-message');
    if (!message) {
        message = document.createElement('p');
        message.className = 'form-message';
        message.setAttribute('role', 'status');
        message.setAttribute('aria-live', 'polite');
        form.appendChild(message);
    }
    return message;
}

function showFormMessage(form, text, isError) {
    const message = getOrCreateMessageElement(form);
    message.textContent = text;
    message.classList.toggle('error', Boolean(isError));
}

// --- Inscription ---
const signupForm = document.querySelector('.form-group');
if (signupForm && signupForm.querySelector('#signup-email')) {
    signupForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-pwd').value;
        const submitBtn = signupForm.querySelector('button[type="submit"]');

        if (password.length < 8) {
            showFormMessage(signupForm, 'Le mot de passe doit contenir au moins 8 caractères.', true);
            return;
        }

        submitBtn.disabled = true;
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();

            if (data.success) {
                showFormMessage(signupForm, 'Compte créé ! Vérifiez votre email pour l\'activer.', false);
                signupForm.reset();
            } else {
                showFormMessage(signupForm, data.error || 'Une erreur est survenue.', true);
            }
        } catch (error) {
            showFormMessage(signupForm, 'Impossible de contacter le serveur. Réessayez plus tard.', true);
        } finally {
            submitBtn.disabled = false;
        }
    });
}

// --- Connexion ---
const loginForm = document.querySelector('.form-login');
if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-pwd').value;
        const submitBtn = loginForm.querySelector('button[type="submit"]');

        submitBtn.disabled = true;
        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();

            if (data.success) {
                // Le token est stocké côté client pour les appels API authentifiés
                // (ex. publier un événement). Ne jamais stocker le mot de passe.
                window.localStorage.setItem('fasoticket-token', data.token);
                window.location.href = './index.html';
            } else {
                showFormMessage(loginForm, data.error || 'Connexion impossible.', true);
            }
        } catch (error) {
            showFormMessage(loginForm, 'Impossible de contacter le serveur. Réessayez plus tard.', true);
        } finally {
            submitBtn.disabled = false;
        }
    });
}