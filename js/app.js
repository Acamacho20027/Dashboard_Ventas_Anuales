// Variables globales para los gráficos
let barChart = null;
let lineChart = null;

// Meses en español
const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

/**
 * Formatea un número como moneda en formato mexicano
 * @param {number} amount - Cantidad a formatear
 * @returns {string} - String formateado como moneda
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
 * Lee y parsea datos desde un archivo CSV
 * @param {string} filePath - Ruta al archivo CSV
 * @returns {Promise<Array>} - Array de objetos con los datos parseados
 */
async function loadCSV(filePath) {
    try {
        const response = await fetch(filePath);
        const text = await response.text();
        const lines = text.split('\n').filter(line => line.trim() !== '');
        
        // Saltar la primera línea (encabezados)
        const headers = lines[0].split(',').map(h => h.trim());
        const data = [];
        
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            const obj = {};
            headers.forEach((header, index) => {
                obj[header] = values[index];
            });
            data.push(obj);
        }
        
        return data;
    } catch (error) {
        console.error('Error al cargar CSV:', error);
        throw error;
    }
}

/**
 * Lee y parsea datos desde un archivo JSON
 * @param {string} filePath - Ruta al archivo JSON
 * @returns {Promise<Array>} - Array de objetos con los datos parseados
 */
async function loadJSON(filePath) {
    try {
        const response = await fetch(filePath);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error al cargar JSON:', error);
        throw error;
    }
}

/**
 * Procesa los datos de ventas y los ordena por mes
 * @param {Array} data - Array de objetos con datos de ventas
 * @returns {Array} - Array ordenado con ventas por mes
 */
function processData(data) {
    // Convertir los datos a un formato estándar
    const processed = data.map(item => ({
        mes: item.Mes || item.mes,
        ventas: parseFloat(item['Total de ventas'] || item.ventas || item.total || 0)
    }));
    
    // Ordenar por mes (asumiendo que los meses están numerados 1-12 o por nombre)
    processed.sort((a, b) => {
        const mesA = meses.indexOf(a.mes) !== -1 ? meses.indexOf(a.mes) : parseInt(a.mes) - 1;
        const mesB = meses.indexOf(b.mes) !== -1 ? meses.indexOf(b.mes) : parseInt(b.mes) - 1;
        return mesA - mesB;
    });
    
    return processed;
}

/**
 * Calcula el total anual de ventas
 * @param {Array} data - Array de objetos con datos de ventas
 * @returns {number} - Total anual
 */
function calculateTotalAnual(data) {
    return data.reduce((sum, item) => sum + item.ventas, 0);
}

/**
 * Calcula el promedio mensual de ventas
 * @param {Array} data - Array de objetos con datos de ventas
 * @returns {number} - Promedio mensual
 */
function calculatePromedioMensual(data) {
    if (data.length === 0) return 0;
    const total = calculateTotalAnual(data);
    return total / data.length;
}

/**
 * Actualiza las métricas en la interfaz
 * @param {Array} data - Array de objetos con datos de ventas
 */
function updateMetrics(data) {
    const totalAnual = calculateTotalAnual(data);
    const promedioMensual = calculatePromedioMensual(data);
    
    document.getElementById('totalAnual').textContent = formatCurrency(totalAnual);
    document.getElementById('promedioMensual').textContent = formatCurrency(promedioMensual);
}

/**
 * Crea o actualiza el gráfico de barras
 * @param {Array} data - Array de objetos con datos de ventas
 */
function createBarChart(data) {
    const ctx = document.getElementById('barChart').getContext('2d');
    
    // Destruir gráfico anterior si existe
    if (barChart) {
        barChart.destroy();
    }
    
    const labels = data.map(item => item.mes);
    const ventas = data.map(item => item.ventas);
    
    barChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ventas Mensuales',
                data: ventas,
                backgroundColor: 'rgba(52, 152, 219, 0.7)',
                borderColor: 'rgba(52, 152, 219, 1)',
                borderWidth: 2,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Ventas: ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    }
                }
            }
        }
    });
}

/**
 * Crea o actualiza el gráfico de línea
 * @param {Array} data - Array de objetos con datos de ventas
 */
function createLineChart(data) {
    const ctx = document.getElementById('lineChart').getContext('2d');
    
    // Destruir gráfico anterior si existe
    if (lineChart) {
        lineChart.destroy();
    }
    
    const labels = data.map(item => item.mes);
    const ventas = data.map(item => item.ventas);
    
    lineChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Tendencia de Ventas',
                data: ventas,
                borderColor: 'rgba(155, 89, 182, 1)',
                backgroundColor: 'rgba(155, 89, 182, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointHoverRadius: 7,
                pointBackgroundColor: 'rgba(155, 89, 182, 1)',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Ventas: ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    }
                }
            }
        }
    });
}

/**
 * Carga los datos según la fuente seleccionada y actualiza el dashboard
 * @param {string} source - Fuente de datos ('csv' o 'json')
 */
async function loadData(source) {
    try {
        let rawData;
        
        if (source === 'csv') {
            rawData = await loadCSV('data/ventas.csv');
        } else {
            rawData = await loadJSON('data/ventas.json');
        }
        
        const processedData = processData(rawData);
        
        // Actualizar métricas
        updateMetrics(processedData);
        
        // Crear gráficos
        createBarChart(processedData);
        createLineChart(processedData);
        
    } catch (error) {
        console.error('Error al cargar datos:', error);
        alert('Error al cargar los datos. Por favor, verifica que los archivos existan.');
    }
}

/**
 * Inicializa el dashboard cuando se carga la página
 */
document.addEventListener('DOMContentLoaded', () => {
    // Cargar datos iniciales (CSV por defecto)
    loadData('csv');
    
    // Agregar listener al selector de fuente de datos
    const dataSourceSelect = document.getElementById('dataSource');
    dataSourceSelect.addEventListener('change', (e) => {
        loadData(e.target.value);
    });
});

