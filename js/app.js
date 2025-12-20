// Variables globales para los gráficos
let barChart = null;
let lineChart = null;
let waveChart = null;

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
 * Muestra un mensaje de error en la interfaz
 * @param {string} message - Mensaje de error a mostrar
 */
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.textContent = message;
    errorDiv.classList.add('show');
    
    // Ocultar el mensaje después de 5 segundos
    setTimeout(() => {
        errorDiv.classList.remove('show');
    }, 5000);
}

/**
 * Oculta el mensaje de error
 */
function hideError() {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.classList.remove('show');
}

/**
 * Valida que los datos tengan la estructura correcta
 * @param {Array} data - Array de objetos con datos de ventas
 * @returns {Object} - { valid: boolean, message: string }
 */
function validateData(data) {
    if (!Array.isArray(data) || data.length === 0) {
        return {
            valid: false,
            message: 'El archivo debe contener un array de datos válido.'
        };
    }

    // Verificar que cada objeto tenga Mes y Total de ventas
    for (let i = 0; i < data.length; i++) {
        const item = data[i];
        const mes = item.Mes || item.mes;
        const ventas = item['Total de ventas'] || item.ventas || item.total;

        if (!mes) {
            return {
                valid: false,
                message: `Error en la fila ${i + 1}: Falta el campo "Mes".`
            };
        }

        if (ventas === undefined || ventas === null || ventas === '') {
            return {
                valid: false,
                message: `Error en la fila ${i + 1}: Falta el campo "Total de ventas".`
            };
        }

        const ventasNum = parseFloat(ventas);
        if (isNaN(ventasNum) || ventasNum < 0) {
            return {
                valid: false,
                message: `Error en la fila ${i + 1}: "Total de ventas" debe ser un número válido.`
            };
        }
    }

    return { valid: true, message: '' };
}

/**
 * Parsea un archivo CSV desde texto
 * @param {string} text - Contenido del archivo CSV
 * @returns {Array} - Array de objetos con los datos parseados
 */
function parseCSV(text) {
    const lines = text.split('\n').filter(line => line.trim() !== '');
    
    if (lines.length < 2) {
        throw new Error('El archivo CSV debe tener al menos una fila de encabezados y una fila de datos.');
    }
    
    // Parsear encabezados
    const headers = lines[0].split(',').map(h => h.trim());
    
    // Verificar que existan los campos necesarios
    const hasMes = headers.some(h => h.toLowerCase() === 'mes');
    const hasVentas = headers.some(h => 
        h.toLowerCase().includes('ventas') || 
        h.toLowerCase().includes('total')
    );
    
    if (!hasMes || !hasVentas) {
        throw new Error('El archivo CSV debe contener columnas "Mes" y "Total de ventas" (o similar).');
    }
    
    const data = [];
    
    // Parsear datos
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        const obj = {};
        
        headers.forEach((header, index) => {
            obj[header] = values[index] || '';
        });
        
        data.push(obj);
    }
    
    return data;
}

/**
 * Parsea un archivo JSON
 * @param {string} text - Contenido del archivo JSON
 * @returns {Array} - Array de objetos con los datos parseados
 */
function parseJSON(text) {
    try {
        const data = JSON.parse(text);
        
        if (!Array.isArray(data)) {
            throw new Error('El archivo JSON debe contener un array de objetos.');
        }
        
        return data;
    } catch (error) {
        if (error instanceof SyntaxError) {
            throw new Error('El archivo JSON tiene un formato inválido.');
        }
        throw error;
    }
}

/**
 * Guarda el análisis en el historial
 * @param {Array} data - Datos originales del análisis
 * @param {string} source - Fuente de los datos (nombre del archivo)
 */
function saveToHistory(data, source) {
    try {
        const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');
        const analysis = {
            id: Date.now(),
            date: new Date().toISOString(),
            data: data,
            total: data.reduce((sum, item) => sum + (parseFloat(item['Total de ventas'] || item.ventas || item.total || 0)), 0),
            source: source || 'Archivo cargado'
        };
        
        history.unshift(analysis);
        
        // Limitar a 50 análisis
        const limitedHistory = history.slice(0, 50);
        
        localStorage.setItem('analysisHistory', JSON.stringify(limitedHistory));
    } catch (e) {
        console.error('Error al guardar en historial:', e);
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
    
    // Ordenar por mes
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
 * Crea un gráfico de ondas animado
 */
function createWaveChart() {
    const canvas = document.getElementById('waveChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    
    let time = 0;
    
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        const centerY = canvas.height / 2;
        const amplitude = 20;
        const frequency = 0.02;
        
        for (let x = 0; x < canvas.width; x++) {
            const y = centerY + Math.sin(x * frequency + time) * amplitude;
            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
        
        // Efecto de glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#06b6d4';
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        time += 0.1;
        requestAnimationFrame(animate);
    }
    
    animate();
}

/**
 * Actualiza las métricas en la interfaz
 * @param {Array} data - Array de objetos con datos de ventas
 */
function updateMetrics(data) {
    const totalAnual = calculateTotalAnual(data);
    const promedioMensual = calculatePromedioMensual(data);
    
    // Actualizar valores principales
    document.getElementById('totalAnual').textContent = formatCurrency(totalAnual);
    document.getElementById('promedioMensual').textContent = formatCurrency(promedioMensual);
    
    // Calcular comparación mensual
    if (data.length >= 2) {
        const currentMonth = data[data.length - 1].ventas;
        const prevMonth = data[data.length - 2].ventas;
        const diff = ((currentMonth - prevMonth) / prevMonth) * 100;
        
        const comparisonPercent = Math.abs(diff).toFixed(0);
        const comparisonArrow = document.getElementById('comparisonArrow');
        const comparisonPercentEl = document.getElementById('comparisonPercent');
        
        comparisonPercentEl.textContent = comparisonPercent + '%';
        comparisonArrow.style.transform = diff >= 0 ? 'rotate(0deg)' : 'rotate(180deg)';
                comparisonArrow.style.color = diff >= 0 ? '#10b981' : '#06b6d4';
        
        // Actualizar barras de comparación
        const maxValue = Math.max(currentMonth, prevMonth);
        const prevPercent = (prevMonth / maxValue) * 100;
        const currentPercent = (currentMonth / maxValue) * 100;
        
        document.getElementById('prevMonthBar').style.width = prevPercent + '%';
        document.getElementById('currentMonthBar').style.width = currentPercent + '%';
        document.getElementById('prevMonthValue').textContent = formatCurrency(prevMonth);
        document.getElementById('currentMonthValue').textContent = formatCurrency(currentMonth);
    }
    
    // Actualizar barra de progreso del promedio
    const maxPossible = totalAnual; // Usar total como referencia
    const avgPercent = (promedioMensual / (maxPossible / data.length)) * 100;
    document.getElementById('avgProgress').style.width = Math.min(avgPercent, 100) + '%';
    document.getElementById('avgPercent').textContent = Math.min(Math.round(avgPercent), 100) + '%';
    
    // Crear gráfico de ondas
    createWaveChart();
    
    // Ocultar sección de carga y mostrar dashboard
    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('dashboardContent').style.display = 'grid';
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
    
    // Detectar modo claro
    const isLightMode = document.documentElement.getAttribute('data-theme') === 'light';
    const tickColor = isLightMode ? '#000000' : 'rgba(255, 255, 255, 0.7)';
    const gridColor = isLightMode ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.1)';
    
    barChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ventas Mensuales',
                data: ventas,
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
                            return 'Ventas: ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: tickColor
                    },
                    grid: {
                        color: gridColor
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: tickColor,
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    },
                    grid: {
                        color: gridColor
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
    
    // Detectar modo claro
    const isLightMode = document.documentElement.getAttribute('data-theme') === 'light';
    const tickColor = isLightMode ? '#000000' : 'rgba(255, 255, 255, 0.5)';
    const gridColor = isLightMode ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)';
    
    lineChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Tendencia de Ventas',
                data: ventas,
                borderColor: '#06b6d4',
                backgroundColor: 'rgba(6, 182, 212, 0.2)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 3,
                pointHoverRadius: 5,
                pointBackgroundColor: '#06b6d4',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2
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
                            return 'Ventas: ' + formatCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: tickColor,
                        font: {
                            size: 10
                        }
                    },
                    grid: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: tickColor,
                        font: {
                            size: 10
                        },
                        callback: function(value) {
                            const num = value / 1000;
                            return num >= 1 ? num.toFixed(0) + 'K' : value;
                        }
                    },
                    grid: {
                        color: gridColor
                    }
                }
            }
        }
    });
}

/**
 * Procesa un archivo cargado y actualiza el dashboard
 * @param {File} file - Archivo cargado
 * @param {string} type - Tipo de archivo ('csv' o 'json')
 */
function processFile(file, type) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            hideError();
            
            let rawData;
            
            if (type === 'csv') {
                rawData = parseCSV(e.target.result);
            } else {
                rawData = parseJSON(e.target.result);
            }
            
            // Validar datos
            const validation = validateData(rawData);
            if (!validation.valid) {
                showError(validation.message);
                return;
            }
            
            // Procesar datos
            const processedData = processData(rawData);
            
            // Guardar en historial
            saveToHistory(rawData, file.name);
            
            // Actualizar interfaz
            updateMetrics(processedData);
            createBarChart(processedData);
            createLineChart(processedData);
            
            // Scroll suave al inicio del dashboard
            window.scrollTo({ 
                top: 0, 
                behavior: 'smooth' 
            });
            
        } catch (error) {
            showError(error.message);
            console.error('Error al procesar archivo:', error);
        }
    };
    
    reader.onerror = function() {
        showError('Error al leer el archivo. Por favor, intenta nuevamente.');
    };
    
    reader.readAsText(file);
}

/**
 * Carga el archivo JSON de prueba automáticamente
 */
async function loadBoostMode() {
    try {
        hideError();
        
        // Cargar el archivo JSON de prueba
        const response = await fetch('data/ventas_prueba.json');
        if (!response.ok) {
            throw new Error('No se pudo cargar el archivo de prueba');
        }
        
        const rawData = await response.json();
        
        // Validar datos
        const validation = validateData(rawData);
        if (!validation.valid) {
            showError(validation.message);
            return;
        }
        
        // Procesar datos
        const processedData = processData(rawData);
        
        // Guardar en historial
        saveToHistory(rawData, 'Modo Boost - ventas_prueba.json');
        
        // Actualizar interfaz
        updateMetrics(processedData);
        createBarChart(processedData);
        createLineChart(processedData);
        
        // Actualizar el valor del slider a máximo (simulando 240W)
        const slider = document.getElementById('viewModeSlider');
        if (slider) {
            slider.value = 100;
        }
        
        // Actualizar el texto del valor
        const settingValue = document.querySelector('.setting-value');
        if (settingValue) {
            settingValue.textContent = '240W';
            settingValue.style.color = '#10b981';
        }
        
        // Scroll suave al inicio del dashboard
        window.scrollTo({ 
            top: 0, 
            behavior: 'smooth' 
        });
        
        // Mostrar mensaje de éxito
        const boostBtn = document.getElementById('boostBtn');
        if (boostBtn) {
            const originalText = boostBtn.querySelector('span').textContent;
            boostBtn.querySelector('span').textContent = '✓ Modo Boost Activado';
            boostBtn.style.opacity = '0.8';
            
            setTimeout(() => {
                boostBtn.querySelector('span').textContent = originalText;
                boostBtn.style.opacity = '1';
            }, 2000);
        }
        
    } catch (error) {
        console.error('Error al cargar modo boost:', error);
        showError('Error al cargar los datos de prueba. Verifica que el archivo exista.');
    }
}

/**
 * Inicializa el dashboard cuando se carga la página
 */
document.addEventListener('DOMContentLoaded', () => {
    // Input para archivo CSV
    const csvInput = document.getElementById('csvFile');
    const csvFileName = document.getElementById('csvFileName');
    
    if (csvInput) {
        csvInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                csvFileName.textContent = `✓ ${file.name}`;
                processFile(file, 'csv');
            }
        });
    }
    
    // Input para archivo JSON
    const jsonInput = document.getElementById('jsonFile');
    const jsonFileName = document.getElementById('jsonFileName');
    
    if (jsonInput) {
        jsonInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                jsonFileName.textContent = `✓ ${file.name}`;
                processFile(file, 'json');
            }
        });
    }
    
    // Botón Modo Boost
    const boostBtn = document.getElementById('boostBtn');
    if (boostBtn) {
        boostBtn.addEventListener('click', function() {
            loadBoostMode();
        });
    }
    
    // Slider de modo de visualización
    const viewModeSlider = document.getElementById('viewModeSlider');
    const settingValue = document.querySelector('.setting-value');
    
    if (viewModeSlider && settingValue) {
        viewModeSlider.addEventListener('input', function(e) {
            const value = parseInt(e.target.value);
            // Convertir el valor del slider (0-100) a un rango de 15W-30W
            const wattage = Math.round(15 + (value / 100) * 15);
            settingValue.textContent = `${wattage}W`;
            
            // Si está en el máximo, mostrar en verde
            if (value >= 90) {
                settingValue.style.color = '#10b981';
            } else {
                settingValue.style.color = 'inherit';
            }
        });
    }
    
    // Inicializar gráfico de ondas si el canvas existe
    const waveCanvas = document.getElementById('waveChart');
    if (waveCanvas) {
        // El gráfico de ondas se creará cuando se carguen los datos
    }
});
