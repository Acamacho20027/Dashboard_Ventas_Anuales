// Variables globales
let historyData = [];
let comparisonChart = null;

// Meses en español
const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

/**
 * Formatea un número como moneda
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

/**
 * Formatea una fecha
 */
function formatDate(date) {
    return new Intl.DateTimeFormat('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

/**
 * Carga el historial desde localStorage
 */
function loadHistory() {
    const saved = localStorage.getItem('analysisHistory');
    if (saved) {
        try {
            historyData = JSON.parse(saved);
            displayHistory();
        } catch (e) {
            console.error('Error al cargar historial:', e);
        }
    } else {
        // Cargar datos de ejemplo si no hay historial
        loadExampleHistory();
    }
}

/**
 * Carga historial de ejemplo
 */
async function loadExampleHistory() {
    try {
        // Cargar archivos de ejemplo
        const [ventas1, ventas2] = await Promise.all([
            fetch('data/ventas.json').then(r => r.json()),
            fetch('data/ventas_prueba.json').then(r => r.json())
        ]);
        
        const now = new Date();
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        
        historyData = [
            {
                id: 1,
                date: now,
                data: ventas1,
                total: ventas1.reduce((sum, item) => sum + (item['Total de ventas'] || 0), 0),
                source: 'ventas.json'
            },
            {
                id: 2,
                date: lastMonth,
                data: ventas2,
                total: ventas2.reduce((sum, item) => sum + (item['Total de ventas'] || 0), 0),
                source: 'ventas_prueba.json'
            }
        ];
        
        saveHistory();
        displayHistory();
    } catch (error) {
        console.error('Error al cargar historial de ejemplo:', error);
    }
}

/**
 * Guarda el historial en localStorage
 */
function saveHistory() {
    localStorage.setItem('analysisHistory', JSON.stringify(historyData));
}

/**
 * Agrega un análisis al historial
 */
function addToHistory(data, source) {
    const analysis = {
        id: Date.now(),
        date: new Date(),
        data: data,
        total: data.reduce((sum, item) => sum + (item['Total de ventas'] || item.ventas || item.total || 0), 0),
        source: source || 'Archivo cargado'
    };
    
    historyData.unshift(analysis);
    
    // Limitar a 50 análisis
    if (historyData.length > 50) {
        historyData = historyData.slice(0, 50);
    }
    
    saveHistory();
    displayHistory();
}

/**
 * Muestra el historial
 */
function displayHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;
    
    // Aplicar filtros
    let filtered = [...historyData];
    
    // Ordenar
    const sortBy = document.getElementById('sortFilter')?.value || 'date-desc';
    filtered.sort((a, b) => {
        if (sortBy === 'date-desc') return b.date - a.date;
        if (sortBy === 'date-asc') return a.date - b.date;
        if (sortBy === 'total-desc') return b.total - a.total;
        if (sortBy === 'total-asc') return a.total - b.total;
        return 0;
    });
    
    // Buscar
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    if (searchTerm) {
        filtered = filtered.filter(item => 
            item.source.toLowerCase().includes(searchTerm) ||
            formatDate(new Date(item.date)).toLowerCase().includes(searchTerm)
        );
    }
    
    if (filtered.length === 0) {
        list.innerHTML = `
            <div class="glass-card empty-state">
                <p>No se encontraron análisis en el historial.</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = filtered.map(item => {
        const date = new Date(item.date);
        const processedData = processData(item.data);
        const promedio = item.total / processedData.length;
        
        return `
            <div class="glass-card history-item">
                <div class="history-item-header">
                    <div class="history-item-info">
                        <h3>${item.source}</h3>
                        <p class="history-date">${formatDate(date)}</p>
                    </div>
                    <div class="history-item-actions">
                        <button class="history-action-btn" onclick="viewHistoryItem(${item.id})">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M1 12S5 4 12 4S23 12 23 12S19 20 12 20S1 12 1 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            Ver
                        </button>
                        <button class="history-action-btn" onclick="deleteHistoryItem(${item.id})">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M3 6H5H21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            Eliminar
                        </button>
                    </div>
                </div>
                <div class="history-item-stats">
                    <div class="history-stat">
                        <span class="stat-label">Total</span>
                        <span class="stat-value">${formatCurrency(item.total)}</span>
                    </div>
                    <div class="history-stat">
                        <span class="stat-label">Promedio</span>
                        <span class="stat-value">${formatCurrency(promedio)}</span>
                    </div>
                    <div class="history-stat">
                        <span class="stat-label">Registros</span>
                        <span class="stat-value">${processedData.length}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Procesa los datos de ventas
 */
function processData(data) {
    const processed = data.map(item => ({
        mes: item.Mes || item.mes,
        ventas: parseFloat(item['Total de ventas'] || item.ventas || item.total || 0)
    }));
    
    processed.sort((a, b) => {
        const mesA = meses.indexOf(a.mes) !== -1 ? meses.indexOf(a.mes) : parseInt(a.mes) - 1;
        const mesB = meses.indexOf(b.mes) !== -1 ? meses.indexOf(b.mes) : parseInt(b.mes) - 1;
        return mesA - mesB;
    });
    
    return processed;
}

// Variable para almacenar el ID del elemento a eliminar
let itemToDelete = null;

/**
 * Ver un elemento del historial
 */
function viewHistoryItem(id) {
    const item = historyData.find(h => h.id === id);
    if (!item) return;
    
    const processedData = processData(item.data);
    const stats = {
        total: item.total,
        promedio: item.total / processedData.length,
        max: Math.max(...processedData.map(d => d.ventas)),
        min: Math.min(...processedData.map(d => d.ventas)),
        maxMes: processedData.find(d => d.ventas === Math.max(...processedData.map(d => d.ventas)))?.mes || 'N/A',
        minMes: processedData.find(d => d.ventas === Math.min(...processedData.map(d => d.ventas)))?.mes || 'N/A'
    };
    
    const modal = document.getElementById('viewModal');
    const content = document.getElementById('viewModalContent');
    
    content.innerHTML = `
        <div class="modal-view-header">
            <div class="modal-view-info">
                <h3>${item.source}</h3>
                <p class="modal-view-date">${formatDate(new Date(item.date))}</p>
            </div>
        </div>
        
        <div class="modal-stats-grid">
            <div class="modal-stat-card">
                <div class="modal-stat-label">Total de Ventas</div>
                <div class="modal-stat-value">${formatCurrency(stats.total)}</div>
            </div>
            <div class="modal-stat-card">
                <div class="modal-stat-label">Promedio Mensual</div>
                <div class="modal-stat-value">${formatCurrency(stats.promedio)}</div>
            </div>
            <div class="modal-stat-card">
                <div class="modal-stat-label">Mejor Mes</div>
                <div class="modal-stat-value">${stats.maxMes}</div>
                <div class="modal-stat-subvalue">${formatCurrency(stats.max)}</div>
            </div>
            <div class="modal-stat-card">
                <div class="modal-stat-label">Mes Menor</div>
                <div class="modal-stat-value">${stats.minMes}</div>
                <div class="modal-stat-subvalue">${formatCurrency(stats.min)}</div>
            </div>
        </div>
        
        <div class="modal-table-section">
            <h4>Desglose Mensual</h4>
            <div class="modal-table-container">
                <table class="modal-table">
                    <thead>
                        <tr>
                            <th>Mes</th>
                            <th>Ventas</th>
                            <th>% del Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${processedData.map(item => {
                            const percent = ((item.ventas / stats.total) * 100).toFixed(1);
                            return `
                                <tr>
                                    <td>${item.mes}</td>
                                    <td class="modal-amount">${formatCurrency(item.ventas)}</td>
                                    <td class="modal-percent">${percent}%</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

/**
 * Cerrar modal de ver
 */
function closeViewModal() {
    const modal = document.getElementById('viewModal');
    modal.style.display = 'none';
    document.body.style.overflow = '';
}

/**
 * Elimina un elemento del historial
 */
function deleteHistoryItem(id) {
    const item = historyData.find(h => h.id === id);
    if (!item) return;
    
    itemToDelete = id;
    const modal = document.getElementById('deleteModal');
    const message = document.getElementById('deleteModalMessage');
    
    message.textContent = `¿Estás seguro de eliminar el análisis "${item.source}" del historial? Esta acción no se puede deshacer.`;
    
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

/**
 * Cerrar modal de eliminar
 */
function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    modal.style.display = 'none';
    document.body.style.overflow = '';
    itemToDelete = null;
}

/**
 * Confirmar eliminación
 */
function confirmDelete() {
    if (itemToDelete === null) {
        console.error('No hay elemento para eliminar');
        return;
    }
    
    // Filtrar el elemento a eliminar
    const beforeLength = historyData.length;
    historyData = historyData.filter(h => h.id !== itemToDelete);
    const afterLength = historyData.length;
    
    if (beforeLength === afterLength) {
        console.error('No se encontró el elemento para eliminar');
        return;
    }
    
    // Guardar en localStorage
    saveHistory();
    
    // Cerrar modal
    closeDeleteModal();
    
    // Actualizar la visualización
    displayHistory();
}


/**
 * Compara análisis seleccionados
 */
function compareAnalyses(ids) {
    const selected = historyData.filter(h => ids.includes(h.id));
    if (selected.length < 2) {
        alert('Selecciona al menos 2 análisis para comparar.');
        return;
    }
    
    // Crear gráfico de comparación
    createComparisonChart(selected);
}

/**
 * Crea gráfico de comparación
 */
function createComparisonChart(analyses) {
    const ctx = document.getElementById('comparisonChart');
    if (!ctx) return;
    
    if (comparisonChart) {
        comparisonChart.destroy();
    }
    
    const labels = analyses.map(a => formatDate(new Date(a.date)));
    const totals = analyses.map(a => a.total);
    
    comparisonChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total de Ventas',
                data: totals,
                backgroundColor: 'rgba(6, 182, 212, 0.7)',
                borderColor: '#06b6d4',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(30, 35, 60, 0.95)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: '#06b6d4',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            return 'Total: ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)',
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
    
    document.getElementById('comparisonSection').style.display = 'block';
}

/**
 * Inicializa la página
 */
document.addEventListener('DOMContentLoaded', () => {
    // Cargar historial
    loadHistory();
    
    // Filtros
    const sortFilter = document.getElementById('sortFilter');
    const searchInput = document.getElementById('searchInput');
    
    if (sortFilter) {
        sortFilter.addEventListener('change', displayHistory);
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', displayHistory);
    }
    
    // Botón confirmar eliminación
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            confirmDelete();
        });
    }
    
    // Cerrar modales al hacer clic fuera
    const viewModal = document.getElementById('viewModal');
    const deleteModal = document.getElementById('deleteModal');
    
    if (viewModal) {
        viewModal.addEventListener('click', (e) => {
            if (e.target === viewModal) {
                closeViewModal();
            }
        });
    }
    
    if (deleteModal) {
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) {
                closeDeleteModal();
            }
        });
    }
    
    // Cerrar modales con ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeViewModal();
            closeDeleteModal();
        }
    });
    
    // Escuchar eventos de análisis desde otras páginas
    window.addEventListener('storage', (e) => {
        if (e.key === 'analysisHistory') {
            loadHistory();
        }
    });
});

