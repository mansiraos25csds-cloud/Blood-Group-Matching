const COMPATIBILITY_RULES = {
    "O-":  ["O-"],
    "O+":  ["O-", "O+"],
    "A-":  ["O-", "A-"],
    "A+":  ["O-", "O+", "A-", "A+"],
    "B-":  ["O-", "B-"],
    "B+":  ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]
};

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.className = 'toast';
    }, 3500);
}

// 1. Search Compatible & Eligible Donors
document.getElementById('searchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await searchDonors();
});

async function searchDonors() {
    const bloodGroup = document.getElementById('searchBloodGroup').value;
    const city = document.getElementById('searchCity').value.trim();
    const tbody = document.getElementById('donorsBody');
    const infoBanner = document.getElementById('compatibilityInfo');

    const compatibleGroups = COMPATIBILITY_RULES[bloodGroup] || [bloodGroup];
    infoBanner.innerHTML = `<strong>Medical Match:</strong> A patient with <strong>${bloodGroup}</strong> can receive blood from eligible donors with: <strong>${compatibleGroups.join(', ')}</strong>`;

    tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">Searching eligible donors...</td></tr>`;

    try {
        const params = new URLSearchParams({ bloodGroup });
        if (city) params.append('city', city);

        const res = await fetch(`/api/donors/match?${params.toString()}`);
        if (!res.ok) throw new Error('Failed to fetch donors');
        const donors = await res.json();

        if (donors.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">No eligible matching donors found${city ? ' in ' + escapeHtml(city) : ''}.</td></tr>`;
            return;
        }

        tbody.innerHTML = donors.map(d => `
            <tr>
                <td><strong>${escapeHtml(d.name)}</strong></td>
                <td><span class="blood-tag">${escapeHtml(d.bloodGroup)}</span></td>
                <td>${escapeHtml(d.city)}</td>
                <td>${d.age ? d.age + ' yrs' : '—'} / ${d.weight ? d.weight + ' kg' : '—'}</td>
                <td><span class="status-available">● Eligible</span></td>
                <td>
                    <a class="call-link" href="tel:${escapeHtml(d.phone)}">📞 ${escapeHtml(d.phone)}</a>
                    <button type="button" class="call-link" style="border:none; margin-left:6px; cursor:pointer;" onclick="markDonated(${d.id})">✅ Donated</button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">Error connecting to server. Is Spring Boot running?</td></tr>`;
    }
}

// 2. Log a Donation (Triggers 90-Day Cooldown)
async function markDonated(id) {
    try {
        const res = await fetch(`/api/donors/${id}/donate`, { method: 'PUT' });
        if (!res.ok) throw new Error('Could not log donation');
        showToast('Donation logged! Donor is now in 90-day cooldown.', 'success');
        await searchDonors();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// 3. Register New Donor
document.getElementById('donorForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        name: document.getElementById('dName').value.trim(),
        bloodGroup: document.getElementById('dGroup').value,
        city: document.getElementById('dCity').value.trim(),
        phone: document.getElementById('dPhone').value.trim(),
        age: parseInt(document.getElementById('dAge').value, 10),
        weight: parseFloat(document.getElementById('dWeight').value),
        lastDonationDate: document.getElementById('dLastDonation').value || null
    };

    try {
        const res = await fetch('/api/donors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            const errMsg = await res.text();
            throw new Error(errMsg || 'Failed to register donor');
        }

        e.target.reset();
        showToast('Thank you! You are now registered as a blood donor.', 'success');
        searchDonors();
    } catch (err) {
        showToast(err.message, 'error');
    }
});

// 4. Post Urgent Blood Request (Matches BloodRequest.java contactNumber)
document.getElementById('requestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        patientName: document.getElementById('rPatient').value.trim(),
        requiredBloodGroup: document.getElementById('rGroup').value,
        city: document.getElementById('rCity').value.trim(),
        hospitalName: document.getElementById('rHospital').value.trim(),
        contactNumber: document.getElementById('rContact').value.trim()
    };

    try {
        const res = await fetch('/api/requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Failed to post request');

        e.target.reset();
        showToast('Urgent blood request broadcasted!', 'success');
        loadRequests();
    } catch (err) {
        showToast('Error posting request. Check console.', 'error');
    }
});

// 5. Load Live Emergency Requests
async function loadRequests() {
    const feed = document.getElementById('requestsFeed');
    try {
        const res = await fetch('/api/requests');
        if (!res.ok) throw new Error('Failed to load requests');
        const requests = await res.json();

        if (requests.length === 0) {
            feed.innerHTML = `<tr><td colspan="5" class="empty-msg">No active emergency requests right now.</td></tr>`;
            return;
        }

        feed.innerHTML = requests.slice().reverse().map(r => `
            <tr>
                <td><strong>${escapeHtml(r.patientName)}</strong></td>
                <td><span class="blood-tag">${escapeHtml(r.requiredBloodGroup)}</span></td>
                <td>🏥 ${escapeHtml(r.hospitalName)}</td>
                <td>📍 ${escapeHtml(r.city)}</td>
                <td><a class="call-link" href="tel:${escapeHtml(r.contactNumber)}">📞 ${escapeHtml(r.contactNumber)}</a></td>
            </tr>
        `).join('');
    } catch (err) {
        feed.innerHTML = `<tr><td colspan="5" class="empty-msg">Unable to load requests. Ensure backend is running.</td></tr>`;
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

document.getElementById('refreshRequestsBtn').addEventListener('click', loadRequests);

document.addEventListener('DOMContentLoaded', () => {
    searchDonors();
    loadRequests();
});