function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.className = 'toast';
    }, 4000);
}

// 1. Search Compatible Donors
async function searchDonors() {
    const group = encodeURIComponent(document.getElementById('searchGroup').value);
    const city = encodeURIComponent(document.getElementById('searchCity').value.trim());
    const tbody = document.getElementById('donorResults');

    try {
        const res = await fetch(`/api/donors/match?bloodGroup=${group}&city=${city}`);
        if (!res.ok) {
            const errText = await res.text();
            throw new Error(errText);
        }
        const donors = await res.json();

        if (donors.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-msg">No compatible donors found for this selection.</td></tr>`;
            return;
        }

        tbody.innerHTML = donors.map(d => `
            <tr>
                <td><strong>${d.name}</strong></td>
                <td><span class="blood-tag">${d.bloodGroup}</span></td>
                <td>${d.city}</td>
                <td><span class="status-available">● Available</span></td>
                <td><a class="call-link" href="tel:${d.phone}">📞 ${d.phone}</a></td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Search Error:', err);
        tbody.innerHTML = `<tr><td colspan="5" class="empty-msg" style="color:#dc2626;">Database error while loading donors. Check VS Code terminal.</td></tr>`;
    }
}

// 2. Register a New Donor
async function registerDonor(event) {
    event.preventDefault();

    const payload = {
        name: document.getElementById('dName').value.trim(),
        bloodGroup: document.getElementById('dGroup').value,
        city: document.getElementById('dCity').value.trim(),
        phone: document.getElementById('dPhone').value.trim()
    };

    try {
        const res = await fetch('/api/donors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errText = await res.text();
            alert('Supabase Save Failed:\n' + errText);
            showToast('Failed to save donor to database', 'error');
            return;
        }

        showToast('Donor registered and saved to Supabase!', 'success');
        document.getElementById('donorForm').reset();
        searchDonors();
    } catch (err) {
        alert('Connection Error: ' + err.message);
    }
}

// 3. Post Urgent Blood Request
async function postRequest(event) {
    event.preventDefault();

    const payload = {
        patientName: document.getElementById('rPatient').value.trim(),
        requiredBloodGroup: document.getElementById('rGroup').value,
        hospitalName: document.getElementById('rHospital').value.trim(),
        city: document.getElementById('rCity').value.trim(),
        contactNumber: document.getElementById('rPhone').value.trim()
    };

    try {
        const res = await fetch('/api/requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errText = await res.text();
            alert('Supabase Save Failed:\n' + errText);
            showToast('Failed to post request', 'error');
            return;
        }

        showToast('Urgent blood request published!', 'success');
        document.getElementById('requestForm').reset();
        loadRequests();
    } catch (err) {
        alert('Connection Error: ' + err.message);
    }
}

// 4. Load Active Requests
async function loadRequests() {
    const tbody = document.getElementById('requestList');
    try {
        const res = await fetch('/api/requests');
        if (!res.ok) throw new Error(await res.text());
        const reqs = await res.json();

        if (reqs.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-msg">No active emergency blood requests right now.</td></tr>`;
            return;
        }

        tbody.innerHTML = reqs.map(r => `
            <tr>
                <td><strong>${r.patientName}</strong></td>
                <td><span class="blood-tag">${r.requiredBloodGroup}</span></td>
                <td>${r.hospitalName}</td>
                <td>${r.city}</td>
                <td><a class="call-link" href="tel:${r.contactNumber}">📞 ${r.contactNumber}</a></td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Load Requests Error:', err);
    }
}

// Load initial data when page opens
document.addEventListener('DOMContentLoaded', () => {
    searchDonors();
    loadRequests();
});
