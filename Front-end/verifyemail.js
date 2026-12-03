const API_BASE_URL = 'https://ticketfaso-production-762dcd87.up.railway.app';

    async function verifyAccount() {
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');

      const statusText = document.getElementById('status-text');
      const spinner = document.getElementById('loading-spinner');
      const message = document.getElementById('verify-message');
      const actionBtn = document.getElementById('action-btn');

      if (!token) {
        spinner.style.display = 'none';
        statusText.textContent = 'Erreur d\'activation';
        message.textContent = 'Jeton d\'activation manquant dans l\'adresse de la page.';
        message.classList.add('error');
        message.style.display = 'block';
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/verify-email?token=${encodeURIComponent(token)}`);
        const data = await response.json();
        spinner.style.display = 'none';

        if (data.success) {
          statusText.textContent = 'Compte activé !';
          message.textContent = data.message || 'Votre compte a été activé avec succès. Vous pouvez maintenant vous connecter.';
          message.classList.remove('error');
          message.style.display = 'block';
          actionBtn.style.display = 'block';
        } else {
          statusText.textContent = 'Activation impossible';
          message.textContent = data.error || 'Le lien d\'activation est invalide ou a expiré.';
          message.classList.add('error');
          message.style.display = 'block';
        }
      } catch (error) {
        spinner.style.display = 'none';
        statusText.textContent = 'Erreur de connexion';
        message.textContent = 'Impossible de contacter le serveur d\'activation. Assurez-vous que le serveur backend est en marche.';
        message.classList.add('error');
        message.style.display = 'block';
      }
    }

    document.addEventListener('DOMContentLoaded', verifyAccount);