// Helper penyimpanan localStorage yang aman
function loadStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
        console.warn(`Gagal membaca ${key} dari localStorage:`, err);
        return fallback;
    }
}

// Helper keamanan: escape teks sebelum disisipkan ke HTML (mencegah XSS)
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

// Helper tanggal lokal (WIB / zona waktu perangkat, menghindari pergeseran UTC)
function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr) {
    const [year, month, day] = String(dateStr).split('-').map(Number);
    if (!year || !month || !day) return new Date(NaN);
    return new Date(year, month - 1, day);
}

// Helper notifikasi toast (konfirmasi simpan tanpa memblokir layar)
function showToast(message) {
    let toast = document.getElementById('otokas-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'otokas-toast';
        toast.style.cssText = [
            'position: fixed',
            'bottom: 88px',
            'left: 50%',
            'transform: translateX(-50%)',
            'background: #364C84',
            'color: #FFFDF5',
            'border: 1.5px solid #E7F1A8',
            'padding: 10px 18px',
            'border-radius: 9999px',
            'font-size: 12px',
            'font-weight: 700',
            'box-shadow: 0 8px 20px rgba(54, 76, 132, 0.25)',
            'z-index: 9999',
            'pointer-events: none',
            'transition: opacity 0.25s ease',
            'white-space: nowrap'
        ].join(';');
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = '1';
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        toast.style.opacity = '0';
    }, 2400);
}

// Default Data State & LocalStorage initialization
const loadedTransactions = loadStorage('otokas_transactions', []);
let transactions = Array.isArray(loadedTransactions) ? loadedTransactions : [];

const loadedBudgets = loadStorage('otokas_budgets', null);
let budgets = (loadedBudgets && typeof loadedBudgets === 'object' && !Array.isArray(loadedBudgets))
    ? loadedBudgets
    : {
        'Makanan': 500000,
        'Transportasi': 200000,
        'Komponen Praktikum': 150000
    };

let defaultCategories = ['Makanan', 'Transportasi', 'Hiburan', 'Gaji', 'Lain-lain'];
const loadedCustomCategories = loadStorage('otokas_custom_categories', null);
let customCategories = Array.isArray(loadedCustomCategories)
    ? loadedCustomCategories
    : ['Komponen Praktikum', 'Cetak Laporan'];

let pieChartInstance = null;
let lineChartInstance = null;

// Pasang event delegation untuk tombol Edit/Hapus yang dirender dinamis
function bindDelegatedEvents() {
    const transactionList = document.getElementById('transaction-list');
    if (transactionList) {
        transactionList.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-action]');
            if (!btn) return;
            const id = Number(btn.dataset.id);
            if (btn.dataset.action === 'edit-tx') {
                openTransactionModal(btn.dataset.type, id);
            } else if (btn.dataset.action === 'delete-tx') {
                deleteTransaction(id);
            }
        });
    }

    const budgetList = document.getElementById('budget-status-list');
    if (budgetList) {
        budgetList.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-action]');
            if (!btn) return;
            const category = btn.dataset.category;
            if (btn.dataset.action === 'edit-budget') {
                editBudget(category);
            } else if (btn.dataset.action === 'delete-budget') {
                deleteBudget(category);
            }
        });
    }
}

// Initialize App on Load
window.onload = function() {
    const txDateEl = document.getElementById('tx-date');
    if (txDateEl) txDateEl.value = getLocalDateString();
    bindDelegatedEvents();
    try {
        populateCategoryDropdowns();
    } catch (err) {
        console.error('Gagal mengisi dropdown kategori:', err);
    }
    updateAllUI();
};

// Switch Tabs SPA
function switchTab(tabId) {
    ['dashboard', 'riwayat', 'anggaran'].forEach(t => {
        const page = document.getElementById(`page-${t}`);
        const nav = document.getElementById(`nav-${t}`);
        if (page) page.classList.add('hidden');
        if (nav) {
            nav.classList.remove('text-[#364C84]', 'font-bold');
            nav.classList.add('text-gray-400', 'font-semibold');
        }
    });
    const activePage = document.getElementById(`page-${tabId}`);
    const activeNav = document.getElementById(`nav-${tabId}`);
    if (activePage) activePage.classList.remove('hidden');
    if (activeNav) {
        activeNav.classList.remove('text-gray-400', 'font-semibold');
        activeNav.classList.add('text-[#364C84]', 'font-bold');
    }

    if (tabId === 'dashboard') {
        try { renderCategoryPieChart(); } catch (err) { console.error(err); }
        try { renderDailyExpenseLineChart(); } catch (err) { console.error(err); }
    } else if (tabId === 'anggaran') {
        try { renderBudgetStatus(); } catch (err) { console.error(err); }
    }
}

// Modal Controls
function openTransactionModal(type, id = null) {
    const form = document.getElementById('transaction-form');
    if (form) form.reset();

    const wrapper = document.getElementById('custom-category-wrapper');
    if (wrapper) wrapper.classList.add('hidden');

    const customInput = document.getElementById('tx-custom-category');
    if (customInput) customInput.required = false;

    try {
        populateCategoryDropdowns();
    } catch (err) {
        console.error('Gagal memperbarui dropdown:', err);
    }

    const typeEl = document.getElementById('tx-type');
    if (typeEl) typeEl.value = type;

    const titleEl = document.getElementById('modal-title');
    const idEl = document.getElementById('tx-id');
    const nameEl = document.getElementById('tx-name');
    const amountEl = document.getElementById('tx-amount');
    const dateEl = document.getElementById('tx-date');
    const catEl = document.getElementById('tx-category');
    const noteEl = document.getElementById('tx-note');

    if (id !== null) {
        const tx = transactions.find(t => Number(t.id) === Number(id));
        if (tx) {
            if (titleEl) titleEl.innerText = `Edit ${type}`;
            if (idEl) idEl.value = tx.id;
            if (nameEl) nameEl.value = tx.name;
            if (amountEl) amountEl.value = tx.amount;
            if (dateEl) dateEl.value = tx.date;
            if (catEl) catEl.value = tx.category;
            if (noteEl) noteEl.value = tx.note || '';
        }
    } else {
        if (titleEl) titleEl.innerText = `Catat ${type}`;
        if (idEl) idEl.value = '';
        if (dateEl) dateEl.value = getLocalDateString();
    }

    const modal = document.getElementById('transaction-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeTransactionModal() {
    const modal = document.getElementById('transaction-modal');
    if (modal) modal.classList.add('hidden');

    const form = document.getElementById('transaction-form');
    if (form) form.reset();

    const idEl = document.getElementById('tx-id');
    if (idEl) idEl.value = '';

    const wrapper = document.getElementById('custom-category-wrapper');
    if (wrapper) wrapper.classList.add('hidden');

    const customInput = document.getElementById('tx-custom-category');
    if (customInput) customInput.required = false;
}

// Populate Category Dropdowns across forms
function getAllCategories() {
    return [...new Set([...defaultCategories, ...customCategories])];
}

function populateCategoryDropdowns() {
    const allCats = getAllCategories();
    const expenseCats = allCats.filter(c => c !== 'Gaji');

    const txSelect = document.getElementById('tx-category');
    if (txSelect) {
        const currentTxSel = txSelect.value;
        txSelect.innerHTML = allCats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('') +
            `<option value="ADD_NEW">➕ Tambah Kategori Baru...</option>`;
        if (currentTxSel && currentTxSel !== 'ADD_NEW' && allCats.includes(currentTxSel)) {
            txSelect.value = currentTxSel;
        }
    }

    const filterCat = document.getElementById('filter-category');
    if (filterCat) {
        const currentFilter = filterCat.value;
        filterCat.innerHTML = `<option value="">Semua Kategori</option>` +
            allCats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        if (currentFilter && allCats.includes(currentFilter)) {
            filterCat.value = currentFilter;
        }
    }

    const budgetCat = document.getElementById('budget-category');
    if (budgetCat) {
        const currentBudgetCat = budgetCat.value;
        budgetCat.innerHTML = expenseCats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        if (currentBudgetCat && expenseCats.includes(currentBudgetCat)) {
            budgetCat.value = currentBudgetCat;
        }
    }

    const pdfCat = document.getElementById('pdf-category');
    if (pdfCat) {
        const currentPdfCat = pdfCat.value;
        pdfCat.innerHTML = `<option value="">Semua Kategori</option>` +
            allCats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        if (currentPdfCat && allCats.includes(currentPdfCat)) {
            pdfCat.value = currentPdfCat;
        }
    }
}

function checkCustomCategory(selectEl) {
    const wrapper = document.getElementById('custom-category-wrapper');
    const customInput = document.getElementById('tx-custom-category');
    if (!wrapper || !customInput) return;

    if (selectEl.value === 'ADD_NEW') {
        wrapper.classList.remove('hidden');
        customInput.required = true;
    } else {
        wrapper.classList.add('hidden');
        customInput.required = false;
        customInput.value = '';
    }
}

// Handle Transaction Submit
function handleTransactionSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();

    const idEl = document.getElementById('tx-id');
    const typeEl = document.getElementById('tx-type');
    const nameEl = document.getElementById('tx-name');
    const amountEl = document.getElementById('tx-amount');
    const dateEl = document.getElementById('tx-date');
    const catEl = document.getElementById('tx-category');
    const noteEl = document.getElementById('tx-note');

    const id = idEl ? idEl.value : '';
    const type = typeEl ? typeEl.value : 'Pengeluaran';
    const name = nameEl ? nameEl.value.trim() : '';
    const amount = amountEl ? parseFloat(amountEl.value) : NaN;
    const date = dateEl ? dateEl.value : '';
    let category = catEl ? catEl.value : '';
    const note = noteEl ? noteEl.value.trim() : '';

    if (!name) {
        alert('Nama transaksi tidak boleh kosong.');
        return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        alert('Nominal transaksi harus berupa angka lebih dari Rp 0.');
        return;
    }
    if (!date) {
        alert('Tanggal transaksi wajib diisi.');
        return;
    }

    if (category === 'ADD_NEW') {
        const customInput = document.getElementById('tx-custom-category');
        const customVal = customInput ? customInput.value.trim() : '';
        if (!customVal) {
            alert('Nama kategori baru tidak boleh kosong.');
            return;
        }
        const matched = getAllCategories().find(c => String(c).toLowerCase() === customVal.toLowerCase());
        if (matched) {
            category = matched;
        } else {
            const prevCats = [...customCategories];
            customCategories.push(customVal);
            try {
                localStorage.setItem('otokas_custom_categories', JSON.stringify(customCategories));
            } catch (err) {
                customCategories = prevCats;
                console.error('Gagal menyimpan kategori baru:', err);
                alert('Gagal menyimpan kategori baru ke browser.');
                return;
            }
            category = customVal;
        }
    }

    const prevTransactions = [...transactions];
    if (id) {
        const parsedId = Number(id);
        const index = transactions.findIndex(t => Number(t.id) === parsedId);
        if (index !== -1) {
            transactions[index] = { id: parsedId, name, amount, type, category, date, note };
        }
    } else {
        const newTx = { id: Date.now(), name, amount, type, category, date, note };
        transactions.unshift(newTx);
    }

    if (!saveAndRefresh()) {
        transactions = prevTransactions;
        return;
    }

    closeTransactionModal();
    showToast(id ? 'Transaksi berhasil diperbarui!' : 'Transaksi berhasil disimpan!');
}

// Delete Transaction
function deleteTransaction(id) {
    if (confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
        const prevTransactions = [...transactions];
        transactions = transactions.filter(t => Number(t.id) !== Number(id));
        if (!saveAndRefresh()) {
            transactions = prevTransactions;
            return;
        }
        showToast('Transaksi berhasil dihapus.');
    }
}

// Save & Refresh All UI
function saveAndRefresh() {
    try {
        localStorage.setItem('otokas_transactions', JSON.stringify(transactions));
    } catch (err) {
        console.error('Gagal menyimpan transaksi ke localStorage:', err);
        alert('Gagal menyimpan data ke browser (penyimpanan penuh atau diblokir).');
        return false;
    }

    try {
        populateCategoryDropdowns();
    } catch (err) {
        console.error('Gagal memperbarui dropdown kategori:', err);
    }

    updateAllUI();
    return true;
}

function updateAllUI() {
    const tasks = [
        ['updateDashboardSummary', updateDashboardSummary],
        ['filterTransactions', filterTransactions],
        ['renderCategoryPieChart', renderCategoryPieChart],
        ['renderDailyExpenseLineChart', renderDailyExpenseLineChart],
        ['renderBudgetStatus', renderBudgetStatus]
    ];

    tasks.forEach(([label, fn]) => {
        try {
            fn();
        } catch (err) {
            console.error(`Gagal menjalankan ${label}:`, err);
        }
    });
}

// Dashboard Calculation
function updateDashboardSummary() {
    let totalBalance = 0;
    let totalIncome = 0;
    let totalExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    transactions.forEach(t => {
        if (!t) return;
        const amt = Number(t.amount) || 0;
        if (t.type === 'Pemasukan') {
            totalBalance += amt;
            totalIncome += amt;
        } else {
            totalBalance -= amt;
            totalExpense += amt;
        }

        const tDate = parseLocalDate(t.date);
        if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
            if (t.type === 'Pemasukan') monthIncome += amt;
            else monthExpense += amt;
        }
    });

    const balEl = document.getElementById('dash-total-balance');
    const incEl = document.getElementById('dash-month-income');
    const expEl = document.getElementById('dash-month-expense');
    if (balEl) balEl.innerText = formatRupiah(totalBalance);
    if (incEl) incEl.innerText = formatRupiah(monthIncome);
    if (expEl) expEl.innerText = formatRupiah(monthExpense);

    const badge = document.getElementById('dash-status-badge');
    if (badge) {
        if (totalBalance < 0) {
            badge.innerText = 'Defisit';
            badge.className = 'text-[10px] font-bold px-3 py-1 rounded-full shadow bg-rose-100 text-rose-700';
        } else if (totalIncome > 0 && totalExpense >= (0.75 * totalIncome)) {
            badge.innerText = 'Waspada: Saldo Menipis';
            badge.className = 'text-[10px] font-bold px-3 py-1 rounded-full shadow bg-amber-100 text-amber-700';
        } else {
            badge.innerText = 'Aman';
            badge.className = 'text-[10px] font-bold px-3 py-1 rounded-full shadow bg-[#E7F1A8] text-[#364C84]';
        }
    }
}

// Ledger Filtering
function filterTransactions() {
    const searchEl = document.getElementById('search-input');
    const catEl = document.getElementById('filter-category');
    const rangeEl = document.getElementById('filter-date-range');
    const listEl = document.getElementById('transaction-list');
    if (!listEl) return;

    const keyword = searchEl ? searchEl.value.trim().toLowerCase() : '';
    const catFilter = catEl ? catEl.value : '';
    const dateRange = rangeEl ? rangeEl.value : 'all';

    const today = new Date();
    const filtered = transactions.filter(t => {
        if (!t) return false;
        const safeName = String(t.name ?? '').toLowerCase();
        const safeNote = String(t.note ?? '').toLowerCase();
        const matchKeyword = safeName.includes(keyword) || safeNote.includes(keyword);
        const matchCat = catFilter === '' || t.category === catFilter;

        let matchDate = true;
        const tDate = parseLocalDate(t.date);

        if (dateRange === 'today') {
            matchDate = tDate.toDateString() === today.toDateString();
        } else if (dateRange === 'month') {
            matchDate = tDate.getMonth() === today.getMonth() && tDate.getFullYear() === today.getFullYear();
        }

        return matchKeyword && matchCat && matchDate;
    });

    const countEl = document.getElementById('transaction-count');
    if (countEl) countEl.innerText = `${filtered.length} item`;

    if (filtered.length === 0) {
        listEl.innerHTML = `<div class="bg-white p-6 rounded-2xl text-center text-gray-400 text-sm border border-gray-100">Tidak ada riwayat transaksi ditemukan.</div>`;
        return;
    }

    listEl.innerHTML = filtered.map(t => `
        <div class="bg-white p-4 rounded-2xl shadow-sm border border-[#85B1EE]/20 flex items-center justify-between">
            <div class="flex items-center space-x-3">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${t.type === 'Pemasukan' ? 'bg-[#E7F1A8] text-[#364C84]' : 'bg-rose-100 text-rose-600'}">
                    ${t.type === 'Pemasukan' ? '↓' : '↑'}
                </div>
                <div>
                    <h4 class="font-bold text-sm text-[#364C84]">${escapeHtml(t.name)}</h4>
                    <p class="text-[11px] text-gray-400">${escapeHtml(t.category)} • ${escapeHtml(t.date)}${t.note ? ' • ' + escapeHtml(t.note) : ''}</p>
                </div>
            </div>
            <div class="text-right flex items-center space-x-3">
                <div>
                    <p class="font-bold text-sm ${t.type === 'Pemasukan' ? 'text-emerald-600' : 'text-rose-600'}">
                        ${t.type === 'Pemasukan' ? '+' : '-'}${formatRupiah(Number(t.amount) || 0)}
                    </p>
                </div>
                <div class="flex items-center space-x-1 bg-gray-50 p-1 rounded-xl border border-gray-100">
                    <button data-action="edit-tx" data-type="${escapeHtml(t.type)}" data-id="${t.id}" class="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition" title="Edit Transaksi">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                    </button>
                    <button data-action="delete-tx" data-id="${t.id}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition" title="Hapus Transaksi">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Charts Rendering
function renderCategoryPieChart() {
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js belum dimuat.');
        return;
    }
    const filterEl = document.getElementById('chart-type-filter');
    const canvas = document.getElementById('categoryPieChart');
    if (!filterEl || !canvas) return;

    const filterType = filterEl.value;
    const categorySums = {};

    transactions.filter(t => t && t.type === filterType).forEach(t => {
        categorySums[t.category] = (categorySums[t.category] || 0) + (Number(t.amount) || 0);
    });

    const labels = Object.keys(categorySums);
    const data = Object.values(categorySums);

    const ctx = canvas.getContext('2d');
    if (pieChartInstance) {
        try { pieChartInstance.destroy(); } catch (err) {}
    }

    if (labels.length === 0) {
        pieChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Belum ada data'],
                datasets: [{ data: [1], backgroundColor: ['#e5e7eb'] }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
        });
        return;
    }

    pieChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#364C84', '#85B1EE', '#E7F1A8', '#f43f5e', '#fbbf24', '#a855f7', '#10b981'],
                borderWidth: 2,
                borderColor: '#FFFDF5'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } }
            },
            cutout: '65%'
        }
    });
}

function renderDailyExpenseLineChart() {
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js belum dimuat.');
        return;
    }
    const canvas = document.getElementById('dailyExpenseLineChart');
    if (!canvas) return;

    const labels = [];
    const dataValues = [];

    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateString = getLocalDateString(d);
        const dayName = d.toLocaleDateString('id-ID', { weekday: 'short' });

        labels.push(dayName);

        const totalExp = transactions
            .filter(t => t && t.type === 'Pengeluaran' && t.date === dateString)
            .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

        dataValues.push(totalExp);
    }

    const ctx = canvas.getContext('2d');
    if (lineChartInstance) {
        try { lineChartInstance.destroy(); } catch (err) {}
    }

    lineChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Pengeluaran (Rp)',
                data: dataValues,
                borderColor: '#f43f5e',
                backgroundColor: 'rgba(244, 63, 94, 0.1)',
                fill: true,
                tension: 0.35,
                borderWidth: 3,
                pointBackgroundColor: '#f43f5e',
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { font: { size: 10 } },
                    grid: { color: 'rgba(0,0,0,0.03)' }
                },
                x: {
                    grid: { display: false },
                    ticks: { font: { size: 10 } }
                }
            }
        }
    });
}

// Budget Management
function handleBudgetSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const category = document.getElementById('budget-category').value;
    const limit = parseFloat(document.getElementById('budget-limit').value);

    if (!Number.isFinite(limit) || limit <= 0) {
        alert('Batas anggaran harus berupa angka lebih dari Rp 0.');
        return;
    }

    const prevLimit = budgets[category];
    const hadKey = Object.prototype.hasOwnProperty.call(budgets, category);
    budgets[category] = limit;
    try {
        localStorage.setItem('otokas_budgets', JSON.stringify(budgets));
    } catch (err) {
        if (hadKey) budgets[category] = prevLimit;
        else delete budgets[category];
        console.error('Gagal menyimpan anggaran:', err);
        alert('Gagal menyimpan anggaran ke browser.');
        return;
    }
    renderBudgetStatus();
    alert('Batas anggaran berhasil disimpan/diperbarui!');
    e.target.reset();
}

function editBudget(category) {
    document.getElementById('budget-category').value = category;
    document.getElementById('budget-limit').value = budgets[category];
    document.getElementById('budget-limit').focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteBudget(category) {
    if (confirm(`Apakah Anda yakin ingin menghapus batas anggaran untuk kategori "${category}"?`)) {
        const prevLimit = budgets[category];
        delete budgets[category];
        try {
            localStorage.setItem('otokas_budgets', JSON.stringify(budgets));
        } catch (err) {
            budgets[category] = prevLimit;
            console.error('Gagal menghapus anggaran:', err);
            alert('Gagal memperbarui anggaran di browser.');
            return;
        }
        renderBudgetStatus();
    }
}

function renderBudgetStatus() {
    const container = document.getElementById('budget-status-list');
    if (!container) return;

    const cats = Object.keys(budgets);

    if (cats.length === 0) {
        container.innerHTML = `<div class="bg-white p-5 rounded-2xl text-center text-gray-400 text-xs">Belum ada batas anggaran yang diatur.</div>`;
        return;
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const spentPerCat = {};
    transactions.forEach(t => {
        if (t && t.type === 'Pengeluaran') {
            const tDate = parseLocalDate(t.date);
            if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
                spentPerCat[t.category] = (spentPerCat[t.category] || 0) + (Number(t.amount) || 0);
            }
        }
    });

    container.innerHTML = cats.map(cat => {
        const limit = Number(budgets[cat]) || 0;
        const spent = spentPerCat[cat] || 0;
        const remaining = limit - spent;
        const rawPercent = limit > 0 ? (spent / limit) * 100 : 0;
        const barWidth = Math.min(rawPercent, 100);

        let badgeColor = 'bg-emerald-100 text-emerald-700';
        let statusText = 'Aman';
        let remainingText = `Sisa: ${formatRupiah(remaining)}`;
        let remainingClass = 'text-emerald-600';
        let barColor = 'bg-[#85B1EE]';

        if (spent > limit) {
            badgeColor = 'bg-rose-100 text-rose-700';
            statusText = 'Melewati Batas!';
            remainingText = `Overbudget: ${formatRupiah(Math.abs(remaining))}`;
            remainingClass = 'text-rose-600';
            barColor = 'bg-rose-500';
        } else if (spent === limit) {
            badgeColor = 'bg-rose-100 text-rose-700';
            statusText = 'Mencapai Batas (100%)';
            remainingText = 'Sisa: Rp 0';
            remainingClass = 'text-rose-600';
            barColor = 'bg-rose-500';
        } else if (rawPercent >= 80) {
            badgeColor = 'bg-amber-100 text-amber-700';
            statusText = 'Mendekati Batas (≥80%)';
            remainingClass = 'text-amber-600';
            barColor = 'bg-amber-500';
        }

        return `
            <div class="bg-white p-5 rounded-3xl shadow-sm border border-[#85B1EE]/20 space-y-3 relative group">
                <div class="absolute top-4 right-5 flex items-center space-x-1 bg-gray-50 p-1 rounded-xl border border-gray-100">
                    <button data-action="edit-budget" data-category="${escapeHtml(cat)}" class="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition" title="Edit Anggaran">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                    </button>
                    <button data-action="delete-budget" data-category="${escapeHtml(cat)}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition" title="Hapus Anggaran">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                </div>
                <div class="flex justify-between items-center pr-28">
                    <div>
                        <h4 class="font-bold text-sm text-[#364C84]">${escapeHtml(cat)}</h4>
                        <p class="text-xs text-gray-400">Limit: ${formatRupiah(limit)}</p>
                    </div>
                </div>
                <div class="flex justify-between items-center mt-1">
                    <span class="text-[10px] font-bold px-2.5 py-1 rounded-full ${badgeColor}">${statusText}</span>
                </div>
                <div class="space-y-1 pt-2">
                    <div class="flex justify-between text-xs font-semibold">
                        <span class="text-gray-500">Terpakai: ${formatRupiah(spent)}</span>
                        <span class="${remainingClass}">${remainingText}</span>
                    </div>
                    <div class="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div class="h-full rounded-full ${barColor}" style="width: ${barWidth}%"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// PDF Features
function openPDFModal() {
    const modal = document.getElementById('pdf-modal');
    if (modal) modal.classList.remove('hidden');
    try { populateCategoryDropdowns(); } catch (err) { console.error(err); }
}

function closePDFModal() {
    const modal = document.getElementById('pdf-modal');
    if (modal) modal.classList.add('hidden');
    const form = document.getElementById('pdf-form');
    if (form) form.reset();
}

function handlePDFDownload(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const catFilter = document.getElementById('pdf-category').value;
    const startDate = document.getElementById('pdf-start-date').value;
    const endDate = document.getElementById('pdf-end-date').value;

    if (startDate && endDate && startDate > endDate) {
        alert('Tanggal awal tidak boleh lebih besar dari tanggal akhir.');
        return;
    }

    const dataToExport = transactions.filter(t => {
        if (!t) return false;
        const matchCat = catFilter === '' || t.category === catFilter;
        let matchDate = true;
        if (startDate) matchDate = matchDate && (t.date >= startDate);
        if (endDate) matchDate = matchDate && (t.date <= endDate);
        return matchCat && matchDate;
    });

    if (dataToExport.length === 0) {
        alert('Tidak ada data transaksi yang sesuai dengan filter yang dipilih.');
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('Library PDF belum termuat. Periksa koneksi internet lalu coba lagi.');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(54, 76, 132);
    doc.text('Laporan Transaksi OtoKas', 14, 20);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    const dateStr = new Date().toLocaleString('id-ID');
    let infoText = `Dicetak pada: ${dateStr}`;
    if (catFilter) infoText += ` | Kategori: ${catFilter}`;
    if (startDate || endDate) infoText += ` | Periode: ${startDate || '-'} s/d ${endDate || '-'}`;
    doc.text(infoText, 14, 28);

    const tableColumns = ['Tanggal', 'Nama Transaksi', 'Kategori', 'Tipe', 'Nominal', 'Catatan'];
    const tableRows = [];

    let totalPemasukan = 0;
    let totalPengeluaran = 0;

    dataToExport.forEach(t => {
        const amt = Number(t.amount) || 0;
        if (t.type === 'Pemasukan') totalPemasukan += amt;
        else totalPengeluaran += amt;

        tableRows.push([
            t.date,
            t.name,
            t.category,
            t.type,
            formatRupiah(amt),
            t.note || '-'
        ]);
    });

    tableRows.push(['', '', '', 'TOTAL PEMASUKAN', formatRupiah(totalPemasukan), '']);
    tableRows.push(['', '', '', 'TOTAL PENGELUARAN', formatRupiah(totalPengeluaran), '']);

    doc.autoTable({
        startY: 35,
        head: [tableColumns],
        body: tableRows,
        theme: 'striped',
        headStyles: { fillColor: [54, 76, 132] },
        styles: { fontSize: 9 },
        willDrawCell: function (data) {
            if (data.row.index >= dataToExport.length) {
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.textColor = [54, 76, 132];
            }
        }
    });

    const fileName = `Laporan_OtoKas_${getLocalDateString()}.pdf`;
    doc.save(fileName);
    closePDFModal();
}

// Utility Format Rupiah (mendukung angka negatif seperti -Rp 50.000)
function formatRupiah(num) {
    const value = Math.round(Number(num) || 0);
    const absFormatted = Math.abs(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return value < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}