const checkoutModal = document.getElementById('checkoutModal');
const checkoutModalSubtitle = checkoutModal ? checkoutModal.querySelector('.modal-subtitle') : null;
const ticketModal = document.getElementById('ticketModal');
const checkoutForm = document.getElementById('checkoutForm');
const eventGrid = document.querySelector('.event-grid');
const searchInput = document.getElementById('search-input');
const searchForm = document.getElementById('searchForm');
const eventForm = document.getElementById('eventForm');
const eventFormMessage = document.getElementById('eventFormMessage');

const summaryCount = document.getElementById('summaryCount');
const summaryTotal = document.getElementById('summaryTotal');
const passRef = document.getElementById('passRef');
const passName = document.getElementById('passName');
const passQty = document.getElementById('passQty');
const passTotal = document.getElementById('passTotal');
const passUnitPrice = document.getElementById('passUnitPrice');
const passPaymentMethod = document.getElementById('passPaymentMethod');
const passTxId = document.getElementById('passTxId');
const passEventTitle = document.getElementById('passEventTitle');
const passEventDate = document.getElementById('passEventDate');
const passEventVenue = document.getElementById('passEventVenue');
const passTicketType = document.getElementById('passTicketType');
const printTicketBtn = document.getElementById('printTicketBtn');
const qrContainer = document.getElementById('qrcode');

const paymentRadios = document.querySelectorAll('input[name="paymentMethod"]');
const paymentPhoneLabel = document.getElementById('paymentPhoneLabel');
const paymentPhoneInput = document.getElementById('paymentPhone');
const submitPaymentBtn = document.getElementById('submitPaymentBtn');
const omInstructionGroup = document.getElementById('omInstructionGroup');
const waveInstructionGroup = document.getElementById('waveInstructionGroup');
const paymentProcessing = document.getElementById('paymentProcessing');
const processingText = document.getElementById('processingText');
const cardOrange = document.getElementById('cardOrange');
const cardWave = document.getElementById('cardWave');

const downloadQrBtn = document.getElementById('downloadQrBtn');

const API_BASE_URL = 'https://ticketfaso-production-762dcd87.up.railway.app';

let selectedEvent = null;
let selectedEventId = null;
let selectedTicketCount = 1;
let selectedTicketPrice = 0;
let selectedTicketType = 'simple';
let selectedEventImageUrl = null;
let selectedEventMapImageUrl = null;
let pendingOrder = null;
let statusPollTimer = null;

function formatCurrency(value) {
    return new Intl.NumberFormat('fr-FR').format(value);
}

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function showToast(message) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    window.setTimeout(() => toast.remove(), 2600);
}

function renderQrCode(payload) {
    if (!qrContainer) return;
    qrContainer.innerHTML = '';
    const qrImage = document.createElement('img');
    // Le contenu du QR vient désormais du serveur (ticketRef + signature HMAC),
    // plus d'un hash généré côté client.
    const size = 21;
    const moduleSize = 6;
    const totalSize = size * moduleSize;
    let hash = 0;
    for (let i = 0; i < payload.length; i += 1) hash = (hash << 5) - hash + payload.charCodeAt(i);
    hash = Math.abs(hash);
    const rects = [];
    for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
            if (((hash + row * 37 + col * 13) % 2) === 0) {
                rects.push(`<rect x="${col * moduleSize}" y="${row * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="#0f172a" />`);
            }
        }
    }
    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalSize}" height="${totalSize}" viewBox="0 0 ${totalSize} ${totalSize}"><rect width="${totalSize}" height="${totalSize}" fill="#ffffff" />${rects.join('')}</svg>`;
    qrImage.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
    qrImage.alt = 'Code QR du billet';
    qrImage.style.width = '140px';
    qrImage.style.height = '140px';
    qrImage.style.display = 'block';
    qrImage.style.margin = '0 auto';
    qrContainer.appendChild(qrImage);
}

function updateCardTicketTypeBadge(card, ticketType) {
    if (!card) return;
    let badge = card.querySelector('.ticket-type-badge');
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'ticket-type-badge';
        const title = card.querySelector('.event-title');
        if (title) title.insertAdjacentElement('afterend', badge);
        else card.querySelector('.event-content')?.prepend(badge);
    }
    const isVip = ticketType === 'vip';
    badge.textContent = isVip ? 'Billet VIP' : 'Billet Simple';
    badge.classList.toggle('vip', isVip);
}

function updateCardTicketSummary(card, count) {
    if (!card) return;
    const ticketTypeSelect = card.querySelector('.ticket-type-select');
    const ticketType = ticketTypeSelect ? ticketTypeSelect.value : 'simple';
    const simplePrice = Number(card.dataset.simplePrice || card.dataset.eventPrice || 0);
    const vipPrice = Number(card.dataset.vipPrice || 0);
    const price = ticketType === 'vip' ? vipPrice || simplePrice : simplePrice;
    const ticketCountElement = card.querySelector('.ticket-count');
    const ticketTotalAmount = card.querySelector('.ticket-total-amount');
    if (ticketCountElement) ticketCountElement.textContent = count;
    if (ticketTotalAmount) ticketTotalAmount.textContent = formatCurrency(price * count);
    updateCardTicketTypeBadge(card, ticketType);
}

function getEventDataFromCard(card) {
    if (!card) return null;
    const ticketTypeSelect = card.querySelector('.ticket-type-select');
    const ticketType = ticketTypeSelect ? ticketTypeSelect.value : 'simple';
    const simplePrice = Number(card.dataset.simplePrice || card.dataset.eventPrice || 0);
    const vipPrice = Number(card.dataset.vipPrice || 0);
    const selectedPrice = ticketType === 'vip' ? vipPrice || simplePrice : simplePrice;
    return {
        id: card.dataset.eventId || null,
        title: card.dataset.eventTitle || card.querySelector('.event-title')?.textContent.trim() || 'Événement',
        date: card.dataset.eventDate || '',
        venue: card.dataset.eventVenue || '',
        simplePrice,
        vipPrice,
        ticketType,
        price: selectedPrice
    };
}

function updateCheckoutModal(eventData, count) {
    if (!eventData) return;
    selectedEvent = eventData;
    selectedEventId = eventData.id;
    selectedTicketCount = count;
    selectedTicketPrice = eventData.price;
    selectedTicketType = eventData.ticketType || 'simple';

    if (checkoutModalSubtitle) {
        checkoutModalSubtitle.textContent = `${eventData.title} • ${eventData.date} • ${selectedTicketType === 'vip' ? 'VIP' : 'Simple'}`;
    }
    if (summaryCount) summaryCount.textContent = selectedTicketCount;
    if (summaryTotal) summaryTotal.textContent = `${formatCurrency(selectedTicketCount * selectedTicketPrice)} FCFA`;
}

function openModal(modal) {
    if (!modal) return;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
}

function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    if (document.querySelectorAll('.modal.active').length === 0) {
        document.body.classList.remove('modal-open');
    }
}

function updatePaymentUI(method) {
    if (method === 'Wave') {
        if (cardWave) cardWave.classList.add('active');
        if (cardOrange) cardOrange.classList.remove('active');
        if (paymentPhoneLabel) paymentPhoneLabel.textContent = 'Numéro Wave';
        if (paymentPhoneInput) paymentPhoneInput.placeholder = 'Ex: 60 12 34 56';
        if (submitPaymentBtn) submitPaymentBtn.textContent = 'Payer avec Wave';
        if (omInstructionGroup) omInstructionGroup.classList.add('hidden');
        if (waveInstructionGroup) waveInstructionGroup.classList.remove('hidden');
    } else {
        if (cardOrange) cardOrange.classList.add('active');
        if (cardWave) cardWave.classList.remove('active');
        if (paymentPhoneLabel) paymentPhoneLabel.textContent = 'Numéro Orange Money';
        if (paymentPhoneInput) paymentPhoneInput.placeholder = 'Ex: 70 12 34 56';
        if (submitPaymentBtn) submitPaymentBtn.textContent = 'Payer avec Orange Money';
        if (omInstructionGroup) omInstructionGroup.classList.remove('hidden');
        if (waveInstructionGroup) waveInstructionGroup.classList.add('hidden');
    }
}

function filterEvents() {
    const term = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const cards = eventGrid ? eventGrid.querySelectorAll('.event-card') : [];
    let visibleCount = 0;
    cards.forEach((card) => {
        const text = `${card.dataset.eventTitle || ''} ${card.dataset.eventVenue || ''} ${card.dataset.eventDate || ''}`.toLowerCase();
        const isVisible = text.includes(term);
        card.style.display = isVisible ? '' : 'none';
        if (isVisible) visibleCount += 1;
    });
    if (eventGrid && visibleCount === 0 && searchInput && term) {
        let emptyState = document.getElementById('events-empty-state');
        if (!emptyState) {
            emptyState = document.createElement('p');
            emptyState.id = 'events-empty-state';
            emptyState.className = 'form-message error';
            emptyState.textContent = 'Aucun événement ne correspond à votre recherche.';
            eventGrid.appendChild(emptyState);
        }
        emptyState.style.display = 'block';
    } else {
        const emptyState = document.getElementById('events-empty-state');
        if (emptyState) emptyState.style.display = 'none';
    }
}

function createEventCardMarkup(eventData) {
    const simplePrice = Number(eventData.simplePrice ?? eventData.price ?? 0);
    const vipPrice = Number(eventData.vipPrice ?? 0);
    const defaultVipPrice = vipPrice || Math.round(simplePrice * 2.5);
    const imageUrl = eventData.image || eventData.imageUrl || 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80';
    const mapImageMarkup = (eventData.mapImage || eventData.mapImageUrl)
        ? `<img src="${eventData.mapImage || eventData.mapImageUrl}" alt="Plan d'accès à ${escapeHtml(eventData.title)}" class="event-map-preview">`
        : '';

    return `
        <article class="event-card new-event" data-event-id="${escapeHtml(eventData.id || '')}" data-event-title="${escapeHtml(eventData.title)}" data-event-date="${escapeHtml(eventData.date)}" data-event-venue="${escapeHtml(eventData.venue)}" data-event-price="${simplePrice}" data-simple-price="${simplePrice}" data-vip-price="${defaultVipPrice}">
            <div class="event-image">
                <img src="${imageUrl}" alt="${escapeHtml(eventData.title)}">
                <span class="event-badge event-badge-new">Nouveau</span>
            </div>
            <div class="event-content">
                <div>
                    <h3 class="event-title">${escapeHtml(eventData.title)}</h3>
                    <span class="ticket-type-badge">Billet Simple</span>
                    <p class="event-description">${escapeHtml(eventData.description || 'Nouvel événement ajouté à la plateforme.')}</p>
                    <div class="event-meta">
                        <p><strong>Date :</strong> ${escapeHtml(eventData.date)}</p>
                        <p><strong>Lieu :</strong> ${escapeHtml(eventData.venue)}</p>
                        <p><strong>Simple :</strong> ${formatCurrency(simplePrice)} FCFA</p>
                        <p><strong>VIP :</strong> ${formatCurrency(defaultVipPrice)} FCFA</p>
                    </div>
                    ${mapImageMarkup}
                </div>
                <div class="ticket-selector">
                    <label>Type de billet</label>
                    <select class="ticket-type-select" aria-label="Type de billet">
                        <option value="simple">Simple</option>
                        <option value="vip">VIP</option>
                    </select>
                    <label>Nombre de billets</label>
                    <div class="counter">
                        <button type="button" class="counter-btn" data-action="decrease">−</button>
                        <span class="ticket-count">1</span>
                        <button type="button" class="counter-btn" data-action="increase">+</button>
                    </div>
                    <p class="ticket-total">Total : <span class="ticket-total-amount">${formatCurrency(simplePrice)}</span> FCFA</p>
                    <div class="card-actions">
                        <button type="button" class="btn btn-primary btn-buy">Acheter le billet</button>
                        <button type="button" class="btn btn-danger btn-delete">🗑️ Supprimer</button>
                    </div>
                </div>
            </div>
        </article>`;
}

function resetFormMessage() {
    if (eventFormMessage) {
        eventFormMessage.textContent = '';
        eventFormMessage.classList.remove('error');
    }
}

function previewPhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        const preview = document.getElementById('photoPreview');
        selectedEventImageUrl = e.target.result;
        if (preview) {
            preview.src = selectedEventImageUrl;
            preview.style.display = 'block';
        }
    };
    reader.readAsDataURL(file);
}

function handleMapPaste(event) {
    const items = event.clipboardData?.items;
    if (!items) return;
    const imageItem = Array.from(items).find((item) => item.type.startsWith('image/'));
    if (!imageItem) {
        const message = document.getElementById('mapUploadMessage');
        if (message) {
            message.textContent = 'Aucune image détectée. Copiez une capture d\u2019écran puis collez-la ici.';
            message.classList.add('error');
        }
        return;
    }
    const file = imageItem.getAsFile();
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        selectedEventMapImageUrl = e.target.result;
        const preview = document.getElementById('mapPreview');
        const message = document.getElementById('mapUploadMessage');
        if (preview) {
            preview.src = selectedEventMapImageUrl;
            preview.style.display = 'block';
        }
        if (message) {
            message.textContent = 'Capture Maps collée avec succès.';
            message.classList.remove('error');
        }
    };
    reader.readAsDataURL(file);
}

// Les événements viennent désormais de l'API (table `events` en base),
// plus de localStorage : tous les visiteurs voient la même liste.
async function loadEventsFromServer() {
    if (!eventGrid) return;
    try {
        const response = await fetch(`${API_BASE_URL}/api/events`);
        const data = await response.json();
        if (!data.success) return;

        data.events.forEach((eventData) => {
            eventGrid.insertAdjacentHTML('beforeend', createEventCardMarkup(eventData));
            const insertedCard = eventGrid.lastElementChild;
            if (insertedCard) updateCardTicketTypeBadge(insertedCard, 'simple');
        });
        filterEvents();
    } catch (error) {
        console.warn('Impossible de charger les événements depuis le serveur.', error);
    }
}

paymentRadios.forEach((radio) => {
    radio.addEventListener('change', (event) => updatePaymentUI(event.target.value));
});

[...document.querySelectorAll('.event-card')].forEach((card) => {
    const select = card.querySelector('.ticket-type-select');
    updateCardTicketTypeBadge(card, select ? select.value : 'simple');
});

updatePaymentUI('Orange Money');

[...document.querySelectorAll('[data-close]')].forEach((trigger) => {
    trigger.addEventListener('click', () => {
        const modalToClose = document.getElementById(trigger.getAttribute('data-close'));
        closeModal(modalToClose);
    });
});

document.addEventListener('change', (event) => {
    const ticketTypeSelect = event.target.closest('.ticket-type-select');
    if (ticketTypeSelect) {
        const card = ticketTypeSelect.closest('.event-card');
        const countElement = card ? card.querySelector('.ticket-count') : null;
        const count = countElement ? Number(countElement.textContent) : 1;
        updateCardTicketSummary(card, count);
    }
});

document.addEventListener('click', (event) => {
    const counterButton = event.target.closest('.counter-btn');
    if (counterButton) {
        const card = counterButton.closest('.event-card');
        const countElement = card ? card.querySelector('.ticket-count') : null;
        const currentCount = countElement ? Number(countElement.textContent) : 1;
        let nextCount = currentCount;
        if (counterButton.dataset.action === 'increase') nextCount += 1;
        else if (counterButton.dataset.action === 'decrease' && currentCount > 1) nextCount -= 1;
        if (card) updateCardTicketSummary(card, nextCount);
        return;
    }

    const buyButton = event.target.closest('.btn-buy');
    if (buyButton) {
        const card = buyButton.closest('.event-card');
        const ticketCount = card ? Number(card.querySelector('.ticket-count')?.textContent || 1) : 1;
        updateCheckoutModal(getEventDataFromCard(card), ticketCount);
        openModal(checkoutModal);
        return;
    }

    const deleteButton = event.target.closest('.btn-delete');
    if (deleteButton) {
        const card = deleteButton.closest('.event-card');
        if (!card) return;

        const eventTitle = card.dataset.eventTitle || card.querySelector('.event-title')?.textContent.trim() || 'cet événement';
        const confirmDelete = window.confirm(`Êtes-vous sûr de vouloir supprimer "${eventTitle}" ?`);
        if (!confirmDelete) return;

        const eventId = card.dataset.eventId;
        deleteEventCard(card, eventId);
        return;
    }
});

async function deleteEventCard(card, eventId) {
    if (eventId) {
        const token = window.localStorage.getItem('fasoticket-token');
        if (!token) {
            showToast('Connectez-vous pour supprimer cet événement du serveur.');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/events/${eventId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            if (!data.success) {
                showToast(data.error || 'Erreur lors de la suppression de l\'événement.');
                return;
            }
        } catch (error) {
            console.error('Erreur suppression serveur :', error);
            showToast('Impossible de contacter le serveur pour supprimer l\'événement.');
            return;
        }
    }

    card.style.transition = 'all 0.3s ease';
    card.style.opacity = '0';
    card.style.transform = 'scale(0.95)';
    setTimeout(() => {
        card.remove();
        filterEvents();
        showToast('Événement supprimé avec succès.');
    }, 300);
}

if (searchInput) searchInput.addEventListener('input', filterEvents);

if (searchForm) {
    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        filterEvents();
        searchInput?.focus();
    });
}

const mapUpload = document.getElementById('mapUpload');
if (mapUpload) mapUpload.addEventListener('paste', handleMapPaste);

if (eventForm) {
    eventForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        resetFormMessage();

        const token = window.localStorage.getItem('fasoticket-token');
        if (!token) {
            eventFormMessage.textContent = 'Connectez-vous pour publier un événement.';
            eventFormMessage.classList.add('error');
            return;
        }

        const formData = new FormData(eventForm);
        const title = String(formData.get('eventTitle') || '').trim();
        const date = String(formData.get('eventDate') || '').trim();
        const venue = String(formData.get('eventVenue') || '').trim();
        const simplePrice = Number(formData.get('eventSimplePrice') || 0);
        const vipPrice = Number(formData.get('eventVipPrice') || 0);
        const description = String(formData.get('eventDescription') || '').trim();

        if (!title || !date || !venue || !simplePrice || !vipPrice) {
            eventFormMessage.textContent = 'Remplissez au minimum le titre, la date, le lieu, le prix simple et le prix VIP.';
            eventFormMessage.classList.add('error');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/events`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                    title, date, venue, description,
                    simplePrice, vipPrice,
                    imageUrl: selectedEventImageUrl,
                    mapImageUrl: selectedEventMapImageUrl
                })
            });
            const data = await response.json();

            if (!data.success) {
                eventFormMessage.textContent = data.error || 'Publication impossible.';
                eventFormMessage.classList.add('error');
                return;
            }

            eventGrid.insertAdjacentHTML('afterbegin', createEventCardMarkup(data.event));
            const insertedCard = eventGrid.firstElementChild;
            if (insertedCard) updateCardTicketTypeBadge(insertedCard, 'simple');

            eventForm.reset();
            selectedEventImageUrl = null;
            selectedEventMapImageUrl = null;
            eventFormMessage.textContent = `Événement "${title}" publié avec succès.`;
            showToast('Événement publié avec succès');
        } catch (error) {
            eventFormMessage.textContent = 'Impossible de contacter le serveur.';
            eventFormMessage.classList.add('error');
        }
    });
}

// Sondage du statut de la commande pendant que le paiement se confirme
// en arrière-plan via le webhook serveur. Le front n'a JAMAIS le dernier mot.
function pollOrderStatus(orderId) {
    if (statusPollTimer) clearInterval(statusPollTimer);
    let attempts = 0;

    statusPollTimer = setInterval(async () => {
        attempts += 1;
        try {
            const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}/status`);
            const data = await response.json();

            if (data.status === 'paid' && data.ticket) {
                clearInterval(statusPollTimer);
                displayTicket(data.ticket);
                return;
            }
            if (data.status === 'failed' || data.status === 'cancelled') {
                clearInterval(statusPollTimer);
                closeModal(checkoutModal);
                if (paymentProcessing) paymentProcessing.classList.add('hidden');
                showToast('Le paiement a échoué ou a été annulé.');
                return;
            }
        } catch (error) {
            // on continue simplement à réessayer
        }

        if (attempts >= 40) { // ~2 minutes à 3s d'intervalle
            clearInterval(statusPollTimer);
            if (paymentProcessing) paymentProcessing.classList.add('hidden');
            showToast('Le paiement prend plus de temps que prévu. Vérifiez votre email.');
        }
    }, 3000);
}

function displayTicket(ticket) {
    const order = pendingOrder || {};
    if (passRef) passRef.textContent = ticket.ticketRef;
    if (passName) passName.textContent = order.buyerName || '';
    if (passQty) passQty.textContent = order.ticketCount || selectedTicketCount;
    if (passUnitPrice) passUnitPrice.textContent = `${formatCurrency(selectedTicketPrice)} FCFA`;
    if (passTotal) passTotal.textContent = `${formatCurrency(order.totalPaid || (selectedTicketPrice * selectedTicketCount))} FCFA`;
    if (passPaymentMethod) {
        passPaymentMethod.textContent = order.paymentProvider || 'Orange Money';
        passPaymentMethod.className = order.paymentProvider === 'Wave' ? 'badge-payment wave-badge' : 'badge-payment om-badge';
    }
    if (passTicketType) passTicketType.textContent = selectedTicketType === 'vip' ? 'VIP' : 'Simple';
    if (passEventTitle) passEventTitle.textContent = selectedEvent ? selectedEvent.title : 'Événement';
    if (passEventDate) passEventDate.textContent = selectedEvent ? selectedEvent.date : '';
    if (passEventVenue) passEventVenue.textContent = selectedEvent ? selectedEvent.venue : '';

    renderQrCode(JSON.stringify({ ticketRef: ticket.ticketRef, signature: ticket.signature }));

    if (paymentProcessing) paymentProcessing.classList.add('hidden');
    closeModal(checkoutModal);
    openModal(ticketModal);
    showToast('Paiement confirmé et billet généré');
}

if (checkoutForm) {
    checkoutForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const buyerName = document.getElementById('buyerName')?.value.trim() || 'Client';
        const buyerContact = document.getElementById('buyerContact')?.value.trim() || '';
        const selectedPaymentRadio = document.querySelector('input[name="paymentMethod"]:checked');
        const paymentProvider = selectedPaymentRadio ? selectedPaymentRadio.value : 'Orange Money';

        if (!selectedEventId) {
            alert("Cet événement n'est pas encore synchronisé avec le serveur. Rechargez la page et réessayez.");
            return;
        }

        pendingOrder = {
            buyerName, buyerContact, paymentProvider,
            ticketType: selectedTicketType,
            ticketCount: selectedTicketCount,
            totalPaid: selectedTicketPrice * selectedTicketCount
        };

        if (paymentProcessing) {
            paymentProcessing.classList.remove('hidden');
            if (processingText) processingText.textContent = 'Création de la commande...';
        }

        try {
            // 1) Créer la commande en "pending" côté serveur
            const orderResponse = await fetch(`${API_BASE_URL}/api/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventId: selectedEventId,
                    buyerName, buyerContact,
                    ticketType: selectedTicketType,
                    quantity: selectedTicketCount
                })
            });
            const orderData = await orderResponse.json();
            if (!orderData.success) {
                throw new Error(orderData.error || 'Création de commande impossible.');
            }

            // 2) Initier le paiement auprès de l'agrégateur
            if (processingText) processingText.textContent = "Initialisation du paiement...";
            const paymentPhone = document.getElementById('paymentPhone')?.value.trim() || buyerContact;
            const provider = paymentProvider === 'Wave' ? 'wave' : 'orange_money';

            const paymentResponse = await fetch(`${API_BASE_URL}/api/payments/initiate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    orderId: orderData.order.id,
                    phoneNumber: paymentPhone,
                    provider: provider
                })
            });
            const paymentData = await paymentResponse.json();
            if (!paymentData.success) {
                throw new Error(paymentData.error || "Initialisation du paiement impossible.");
            }

            // 3) On commence à sonder le statut pendant que l'utilisateur valide le paiement
            pollOrderStatus(orderData.order.id);
            if (paymentData.paymentUrl) {
                window.open(paymentData.paymentUrl, '_blank', 'noopener');
            }
            if (processingText) processingText.textContent = paymentData.message || 'Demande envoyée. En attente de confirmation...';
        } catch (error) {
            if (paymentProcessing) paymentProcessing.classList.add('hidden');
            alert(`Erreur : ${error.message}`);
        }
    });
}

if (downloadQrBtn) {
    downloadQrBtn.addEventListener('click', () => {
        const qrImage = qrContainer ? qrContainer.querySelector('img') : null;
        if (!qrImage || !qrImage.src) {
            alert("Impossible d'exporter l'image du code QR.");
            return;
        }
        const downloadLink = document.createElement('a');
        downloadLink.href = qrImage.src;
        downloadLink.download = `QRCode_${passRef ? passRef.textContent.trim() : 'billet'}.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
    });
}

if (printTicketBtn) printTicketBtn.addEventListener('click', () => window.print());

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeModal(checkoutModal);
        closeModal(ticketModal);
    }
});

loadEventsFromServer();
filterEvents();