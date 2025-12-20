// Variables globales
let reportData = null;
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
 * Carga datos desde localStorage o archivos de ejemplo
 */
function loadReportData() {
    // Intentar cargar el último análisis del historial
    const historyData = localStorage.getItem('analysisHistory');
    if (historyData) {
        try {
            const history = JSON.parse(historyData);
            if (history && history.length > 0) {
                // El primer elemento es el más reciente
                const lastAnalysis = history[0];
                reportData = lastAnalysis.data;
                return reportData;
            }
        } catch (e) {
            console.error('Error al parsear historial:', e);
        }
    }
    
    // Intentar cargar desde localStorage (compatibilidad con versión anterior)
    const savedData = localStorage.getItem('salesData');
    if (savedData) {
        try {
            reportData = JSON.parse(savedData);
            return reportData;
        } catch (e) {
            console.error('Error al parsear datos guardados:', e);
        }
    }
    
    // Si no hay datos guardados, cargar archivo de ejemplo
    return loadExampleData();
}

/**
 * Carga datos de ejemplo
 */
async function loadExampleData() {
    try {
        const response = await fetch('data/ventas.json');
        const data = await response.json();
        reportData = data;
        return data;
    } catch (error) {
        console.error('Error al cargar datos de ejemplo:', error);
        return null;
    }
}

/**
 * Filtra datos por período
 */
function filterByPeriod(data, period) {
    if (period === 'all') return data;
    
    const quarterMap = {
        'q1': [0, 1, 2],   // Enero, Febrero, Marzo
        'q2': [3, 4, 5],   // Abril, Mayo, Junio
        'q3': [6, 7, 8],   // Julio, Agosto, Septiembre
        'q4': [9, 10, 11]  // Octubre, Noviembre, Diciembre
    };
    
    const months = quarterMap[period];
    return data.filter((item, index) => months.includes(index));
}

/**
 * Genera un reporte
 */
function generateReport() {
    const period = document.getElementById('periodFilter').value;
    const format = document.getElementById('exportFormat').value;
    
    if (!reportData) {
        alert('No hay datos disponibles para generar el reporte.');
        return;
    }
    
    const filteredData = filterByPeriod(reportData, period);
    const processedData = processData(filteredData);
    
    // Mostrar vista previa
    showReportPreview(processedData, period, format);
    
    // Agregar a la lista de reportes
    addReportToGrid(processedData, period, format);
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

/**
 * Calcula estadísticas
 */
function calculateStats(data) {
    const ventas = data.map(item => item.ventas);
    const total = ventas.reduce((sum, v) => sum + v, 0);
    const promedio = total / ventas.length;
    const max = Math.max(...ventas);
    const min = Math.min(...ventas);
    const maxMes = data.find(item => item.ventas === max);
    const minMes = data.find(item => item.ventas === min);
    
    return {
        total,
        promedio,
        max,
        min,
        maxMes: maxMes?.mes || 'N/A',
        minMes: minMes?.mes || 'N/A',
        cantidad: ventas.length
    };
}

/**
 * Muestra la vista previa del reporte
 */
function showReportPreview(data, period, format) {
    const stats = calculateStats(data);
    const previewSection = document.getElementById('previewSection');
    const preview = document.getElementById('reportPreview');
    
    const periodText = {
        'all': 'Todo el año',
        'q1': 'Primer Trimestre (Enero - Marzo)',
        'q2': 'Segundo Trimestre (Abril - Junio)',
        'q3': 'Tercer Trimestre (Julio - Septiembre)',
        'q4': 'Cuarto Trimestre (Octubre - Diciembre)'
    };
    
    preview.innerHTML = `
        <div class="report-header">
            <h3>Reporte de Ventas</h3>
            <p class="report-period">${periodText[period]} - ${new Date().getFullYear()}</p>
            <p class="report-date">Generado el: ${formatDate(new Date())}</p>
        </div>
        
        <div class="report-stats">
            <div class="stat-item">
                <h4>Total de Ventas</h4>
                <p class="stat-value">${formatCurrency(stats.total)}</p>
            </div>
            <div class="stat-item">
                <h4>Promedio Mensual</h4>
                <p class="stat-value">${formatCurrency(stats.promedio)}</p>
            </div>
            <div class="stat-item">
                <h4>Mejor Mes</h4>
                <p class="stat-value">${stats.maxMes}</p>
                <p class="stat-amount">${formatCurrency(stats.max)}</p>
            </div>
            <div class="stat-item">
                <h4>Mes Menor</h4>
                <p class="stat-value">${stats.minMes}</p>
                <p class="stat-amount">${formatCurrency(stats.min)}</p>
            </div>
        </div>
        
        <div class="report-table">
            <h4>Desglose Mensual</h4>
            <table>
                <thead>
                    <tr>
                        <th>Mes</th>
                        <th>Ventas</th>
                        <th>% del Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(item => {
                        const percent = ((item.ventas / stats.total) * 100).toFixed(1);
                        return `
                            <tr>
                                <td>${item.mes}</td>
                                <td>${formatCurrency(item.ventas)}</td>
                                <td>${percent}%</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
        
        <div class="report-actions">
            <button class="upload-btn" onclick="exportReport('${format}')">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M7 10L12 15L17 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M12 15V3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>Exportar como ${format.toUpperCase()}</span>
            </button>
        </div>
    `;
    
    previewSection.style.display = 'block';
    previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Agrega un reporte a la grilla
 */
function addReportToGrid(data, period, format) {
    const grid = document.getElementById('reportsGrid');
    const stats = calculateStats(data);
    const reportId = Date.now();
    
    const periodText = {
        'all': 'Año completo',
        'q1': 'Q1',
        'q2': 'Q2',
        'q3': 'Q3',
        'q4': 'Q4'
    };
    
    const reportCard = document.createElement('div');
    reportCard.className = 'glass-card report-card';
    reportCard.innerHTML = `
        <div class="report-card-header">
            <div>
                <h3>Reporte ${periodText[period]}</h3>
                <p class="report-card-date">${formatDate(new Date())}</p>
            </div>
            <span class="report-format-badge">${format.toUpperCase()}</span>
        </div>
        <div class="report-card-stats">
            <div class="report-card-stat">
                <span class="stat-label">Total</span>
                <span class="stat-number">${formatCurrency(stats.total)}</span>
            </div>
            <div class="report-card-stat">
                <span class="stat-label">Promedio</span>
                <span class="stat-number">${formatCurrency(stats.promedio)}</span>
            </div>
        </div>
        <div class="report-card-actions">
            <button class="report-action-btn" onclick="viewReport(${reportId})">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 12S5 4 12 4S23 12 23 12S19 20 12 20S1 12 1 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Ver
            </button>
            <button class="report-action-btn" onclick="exportReport('${format}', ${reportId})">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M7 10L12 15L17 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M12 15V3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Exportar
            </button>
        </div>
    `;
    
    grid.insertBefore(reportCard, grid.firstChild);
}

/**
 * Exporta el reporte
 */
function exportReport(format, reportId) {
    if (!reportData) {
        alert('No hay datos para exportar.');
        return;
    }
    
    const period = document.getElementById('periodFilter').value;
    const filteredData = filterByPeriod(reportData, period);
    const processedData = processData(filteredData);
    const stats = calculateStats(processedData);
    
    let content = '';
    let filename = '';
    let mimeType = '';
    
    if (format === 'csv') {
        content = 'Mes,Total de ventas\n';
        processedData.forEach(item => {
            content += `${item.mes},${item.ventas}\n`;
        });
        filename = `reporte_ventas_${period}_${Date.now()}.csv`;
        mimeType = 'text/csv';
    } else if (format === 'excel') {
        // Para Excel, generamos CSV (compatible)
        content = 'Mes,Total de ventas\n';
        processedData.forEach(item => {
            content += `${item.mes},${item.ventas}\n`;
        });
        filename = `reporte_ventas_${period}_${Date.now()}.csv`;
        mimeType = 'application/vnd.ms-excel';
    } else {
        // PDF simulado (en realidad generamos HTML que se puede imprimir)
        content = generatePDFContent(processedData, stats, period);
        filename = `reporte_ventas_${period}_${Date.now()}.html`;
        mimeType = 'text/html';
    }
    
    // Crear y descargar archivo
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Mostrar mensaje de éxito
    const btn = event.target.closest('button');
    if (btn) {
        const originalText = btn.innerHTML;
        btn.innerHTML = '<span>✓ Exportado</span>';
        btn.style.opacity = '0.8';
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.style.opacity = '1';
        }, 2000);
    }
}

/**
 * Genera contenido HTML para PDF
 */
function generatePDFContent(data, stats, period) {
    const periodText = {
        'all': 'Todo el año',
        'q1': 'Primer Trimestre',
        'q2': 'Segundo Trimestre',
        'q3': 'Tercer Trimestre',
        'q4': 'Cuarto Trimestre'
    };
    
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Reporte de Ventas</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
            color: #ffffff;
            padding: 40px;
            line-height: 1.6;
        }
        
        .container {
            max-width: 900px;
            margin: 0 auto;
            background: rgba(30, 41, 59, 0.8);
            border-radius: 20px;
            padding: 50px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .header {
            text-align: center;
            margin-bottom: 50px;
            padding-bottom: 30px;
            border-bottom: 2px solid rgba(6, 182, 212, 0.3);
        }
        
        .header h1 {
            font-size: 2.5rem;
            font-weight: 700;
            background: linear-gradient(135deg, #06b6d4 0%, #8b5cf6 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            margin-bottom: 10px;
            letter-spacing: -0.02em;
        }
        
        .header .subtitle {
            font-size: 1.2rem;
            color: rgba(255, 255, 255, 0.7);
            margin-bottom: 8px;
        }
        
        .header .date {
            font-size: 0.9rem;
            color: rgba(255, 255, 255, 0.5);
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        
        .stat-card {
            background: linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(139, 92, 246, 0.15) 100%);
            border: 1px solid rgba(6, 182, 212, 0.3);
            border-radius: 16px;
            padding: 25px;
            text-align: center;
            transition: transform 0.3s ease;
        }
        
        .stat-card .label {
            font-size: 0.85rem;
            color: rgba(255, 255, 255, 0.6);
            text-transform: uppercase;
            letter-spacing: 0.1em;
            margin-bottom: 10px;
            font-weight: 600;
        }
        
        .stat-card .value {
            font-size: 1.8rem;
            font-weight: 700;
            color: #06b6d4;
            margin-bottom: 5px;
        }
        
        .stat-card .subvalue {
            font-size: 0.9rem;
            color: rgba(255, 255, 255, 0.7);
        }
        
        .table-section {
            margin-top: 40px;
        }
        
        .table-section h2 {
            font-size: 1.5rem;
            font-weight: 600;
            color: #ffffff;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 2px solid rgba(6, 182, 212, 0.3);
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            background: rgba(255, 255, 255, 0.03);
            border-radius: 12px;
            overflow: hidden;
        }
        
        thead {
            background: linear-gradient(135deg, rgba(6, 182, 212, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%);
        }
        
        th {
            padding: 18px 20px;
            text-align: left;
            font-weight: 600;
            font-size: 0.9rem;
            color: #ffffff;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            border-bottom: 2px solid rgba(6, 182, 212, 0.3);
        }
        
        td {
            padding: 16px 20px;
            color: rgba(255, 255, 255, 0.9);
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        tbody tr:hover {
            background: rgba(6, 182, 212, 0.1);
        }
        
        tbody tr:last-child td {
            border-bottom: none;
        }
        
        .month-cell {
            font-weight: 600;
            color: #ffffff;
        }
        
        .amount-cell {
            font-weight: 600;
            color: #06b6d4;
        }
        
        .percent-cell {
            color: rgba(255, 255, 255, 0.7);
        }
        
        .footer {
            margin-top: 50px;
            padding-top: 30px;
            border-top: 1px solid rgba(255, 255, 255, 0.1);
            text-align: center;
            color: rgba(255, 255, 255, 0.5);
            font-size: 0.85rem;
        }
        
        @media print {
            body {
                background: #ffffff;
                color: #000000;
            }
            
            .container {
                background: #ffffff;
                border: none;
                box-shadow: none;
            }
            
            .header h1 {
                color: #06b6d4;
                -webkit-text-fill-color: #06b6d4;
            }
            
            .stat-card {
                background: #f5f5f5;
                border: 1px solid #ddd;
            }
            
            .stat-card .value {
                color: #06b6d4;
            }
            
            table {
                background: #ffffff;
            }
            
            th {
                background: #f0f0f0;
                color: #000000;
            }
            
            td {
                color: #000000;
                border-bottom: 1px solid #ddd;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Reporte de Ventas</h1>
            <div class="subtitle">${periodText[period]} - ${new Date().getFullYear()}</div>
            <div class="date">Generado el: ${formatDate(new Date())}</div>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card">
                <div class="label">Total de Ventas</div>
                <div class="value">${formatCurrency(stats.total)}</div>
            </div>
            <div class="stat-card">
                <div class="label">Promedio Mensual</div>
                <div class="value">${formatCurrency(stats.promedio)}</div>
            </div>
            <div class="stat-card">
                <div class="label">Mejor Mes</div>
                <div class="value">${stats.maxMes}</div>
                <div class="subvalue">${formatCurrency(stats.max)}</div>
            </div>
            <div class="stat-card">
                <div class="label">Mes Menor</div>
                <div class="value">${stats.minMes}</div>
                <div class="subvalue">${formatCurrency(stats.min)}</div>
            </div>
        </div>
        
        <div class="table-section">
            <h2>Desglose Mensual</h2>
            <table>
                <thead>
                    <tr>
                        <th>Mes</th>
                        <th>Total de Ventas</th>
                        <th>% del Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(item => {
                        const percent = ((item.ventas / stats.total) * 100).toFixed(1);
                        return `
                            <tr>
                                <td class="month-cell">${item.mes}</td>
                                <td class="amount-cell">${formatCurrency(item.ventas)}</td>
                                <td class="percent-cell">${percent}%</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
        
        <div class="footer">
            <p>&copy; 2026 Andres Camacho Sánchez | +506 8417-1935</p>
        </div>
    </div>
</body>
</html>
    `;
}

/**
 * Vista de reporte
 */
function viewReport(reportId) {
    // Scroll a la vista previa si existe
    const previewSection = document.getElementById('previewSection');
    if (previewSection) {
        previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

/**
 * Inicializa la página
 */
document.addEventListener('DOMContentLoaded', () => {
    // Cargar datos
    const data = loadReportData();
    
    // Si hay datos, generar el reporte automáticamente
    if (data && data.length > 0) {
        // Esperar un momento para que el DOM esté completamente listo
        setTimeout(() => {
            generateReport();
        }, 100);
    }
    
    // Botón generar reporte
    const generateBtn = document.getElementById('generateReportBtn');
    if (generateBtn) {
        generateBtn.addEventListener('click', generateReport);
    }
    
    // Cargar reportes guardados si existen
    const savedReports = localStorage.getItem('savedReports');
    if (savedReports) {
        try {
            const reports = JSON.parse(savedReports);
            reports.forEach(report => {
                // Restaurar reportes guardados
            });
        } catch (e) {
            console.error('Error al cargar reportes guardados:', e);
        }
    }
});

