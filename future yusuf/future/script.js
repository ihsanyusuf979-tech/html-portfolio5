// --- Initial Data & LocalStorage ---
let medicines = JSON.parse(localStorage.getItem('medicines')) || [
    { id: 1, name: 'Paracetamol', price: 5.50, qty: 50, expiry: '2026-05-20' },
    { id: 2, name: 'Amoxicillin', price: 12.00, qty: 8, expiry: '2024-04-15' }
];

let cart = [];
let chartInstance = null;

// --- Authentication ---
const loginForm = document.getElementById('login-form');
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    // Simple simulation: Accept any email/pass for demo
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('app-container').classList.remove('hidden');
    showToast("Welcome to PharmaDash!");
    initDashboard();
});

// --- Navigation ---
const navLinks = document.querySelectorAll('.nav-links li');
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');

        const section = link.getAttribute('data-section');
        showSection(section);
    });
});

function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`${sectionId}-section`).classList.remove('hidden');
    document.getElementById('section-title').innerText = sectionId.charAt(0).toUpperCase() + sectionId.slice(1);

    if (sectionId === 'dashboard') initDashboard();
    if (sectionId === 'medicines') renderMedicines();
    if (sectionId === 'sales') initPOS();
}

// --- CRUD Operations ---
function renderMedicines() {
    const list = document.getElementById('med-list');
    list.innerHTML = '';
    const today = new Date();

    medicines.forEach(med => {
        const expiryDate = new Date(med.expiry);
        const diffDays = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        const isExpiring = diffDays < 30;

        const row = document.createElement('tr');
        if (isExpiring) row.classList.add('row-expiry');

        row.innerHTML = `
            <td>${med.name}</td>
            <td>$${med.price.toFixed(2)}</td>
            <td>${med.qty}</td>
            <td>${med.expiry}</td>
            <td>${med.qty < 10 ? 'Low Stock' : 'In Stock'}</td>
            <td>
                <button class="btn-danger" onclick="deleteMedicine(${med.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        list.appendChild(row);
    });
}

function saveMedicine(e) {
    e.preventDefault();
    const newMed = {
        id: Date.now(),
        name: document.getElementById('med-name').value,
        price: parseFloat(document.getElementById('med-price').value),
        qty: parseInt(document.getElementById('med-qty').value),
        expiry: document.getElementById('med-expiry').value
    };

    medicines.push(newMed);
    localStorage.setItem('medicines', JSON.stringify(medicines));
    toggleModal('med-modal');
    renderMedicines();
    showToast("Medicine added successfully!");
    e.target.reset();
}

document.getElementById('medicine-form').addEventListener('submit', saveMedicine);

function deleteMedicine(id) {
    medicines = medicines.filter(m => m.id !== id);
    localStorage.setItem('medicines', JSON.stringify(medicines));
    renderMedicines();
}

// --- Dashboard Logic ---
function initDashboard() {
    const today = new Date();
    const expiring = medicines.filter(m => {
        const diff = Math.ceil((new Date(m.expiry) - today) / (1000 * 60 * 60 * 24));
        return diff < 30;
    });

    document.getElementById('total-meds').innerText = medicines.length;
    document.getElementById('low-stock-count').innerText = medicines.filter(m => m.qty < 10).length;
    document.getElementById('expiring-count').innerText = expiring.length;

    renderChart();
}

function renderChart() {
    const ctx = document.getElementById('stockChart').getContext('2d');
    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: medicines.map(m => m.name),
            datasets: [{
                label: 'Stock Levels',
                data: medicines.map(m => m.qty),
                backgroundColor: '#2563eb'
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// --- POS / Sales Logic ---
function initPOS() {
    const select = document.getElementById('pos-select');
    select.innerHTML = medicines.map(m => `<option value="${m.id}">${m.name} ($${m.price})</option>`).join('');
}

document.getElementById('add-to-cart').addEventListener('click', () => {
    const medId = parseInt(document.getElementById('pos-select').value);
    const qty = parseInt(document.getElementById('pos-qty').value);
    const med = medicines.find(m => m.id === medId);

    if (med && med.qty >= qty) {
        cart.push({ ...med, cartQty: qty, subtotal: med.price * qty });
        renderCart();
    } else {
        alert("Insufficient stock!");
    }
});

function renderCart() {
    const list = document.getElementById('cart-list');
    let total = 0;
    list.innerHTML = cart.map((item, idx) => {
        total += item.subtotal;
        return `<tr><td>${item.name}</td><td>$${item.price}</td><td>${item.cartQty}</td><td>$${item.subtotal}</td><td><button onclick="removeFromCart(${idx})">x</button></td></tr>`;
    }).join('');
    document.getElementById('cart-total').innerText = total.toFixed(2);
}

document.getElementById('complete-sale').addEventListener('click', () => {
    if (cart.length === 0) return;

    cart.forEach(cartItem => {
        const med = medicines.find(m => m.id === cartItem.id);
        if (med) med.qty -= cartItem.cartQty;
    });

    localStorage.setItem('medicines', JSON.stringify(medicines));
    cart = [];
    renderCart();
    showToast("Sale completed successfully!");
});

// --- Helpers ---
function toggleModal(id) {
    document.getElementById(id).classList.toggle('hidden');
}

function showToast(msg) {
    const t = document.getElementById('toast');
    t.innerText = msg;
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3000);
}

// Dark Mode Toggle
document.getElementById('theme-toggle').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    document.getElementById('theme-toggle').innerHTML = isDark ?
        '<i class="fas fa-sun"></i> Light Mode' : '<i class="fas fa-moon"></i> Dark Mode';
});