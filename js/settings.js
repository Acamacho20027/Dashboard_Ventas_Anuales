/**
 * Gestión de preferencias del usuario
 */

// Cargar preferencias guardadas
function loadUserPreferences() {
    // Por defecto, modo oscuro está activado
    const darkMode = localStorage.getItem('darkMode') !== 'false'; // true por defecto
    const textSize = localStorage.getItem('textSize') || 'medium';
    
    // Inicializar tema por defecto si no hay preferencia guardada
    if (localStorage.getItem('darkMode') === null) {
        document.documentElement.setAttribute('data-theme', 'dark');
    }
    
    applyDarkMode(darkMode);
    applyTextSize(textSize);
}

// Aplicar modo oscuro
function applyDarkMode(enabled) {
    document.documentElement.setAttribute('data-theme', enabled ? 'dark' : 'light');
    localStorage.setItem('darkMode', enabled);
    
    // Actualizar el estado del toggle
    const toggle = document.getElementById('darkModeToggle');
    if (toggle) {
        toggle.checked = enabled;
    }
}

// Aplicar tamaño de texto
function applyTextSize(size) {
    document.documentElement.setAttribute('data-text-size', size);
    localStorage.setItem('textSize', size);
    
    // Actualizar el selector
    const selector = document.getElementById('textSizeSelector');
    if (selector) {
        selector.value = size;
    }
}

// Toggle modo oscuro
function toggleDarkMode() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyDarkMode(newTheme === 'dark');
}

// Cambiar tamaño de texto
function changeTextSize(size) {
    applyTextSize(size);
}

// Abrir modal de configuración
function openSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

// Cerrar modal de configuración
function closeSettingsModal() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    // Cargar preferencias guardadas
    loadUserPreferences();
    
    // Event listener para el avatar
    const userAvatar = document.querySelector('.user-avatar');
    if (userAvatar) {
        userAvatar.style.cursor = 'pointer';
        userAvatar.addEventListener('click', openSettingsModal);
    }
    
    // Event listener para el toggle de modo oscuro
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        darkModeToggle.addEventListener('change', (e) => {
            applyDarkMode(e.target.checked);
        });
    }
    
    // Event listener para el selector de tamaño de texto
    const textSizeSelector = document.getElementById('textSizeSelector');
    if (textSizeSelector) {
        textSizeSelector.addEventListener('change', (e) => {
            changeTextSize(e.target.value);
        });
    }
    
    // Cerrar modal al hacer clic fuera
    const settingsModal = document.getElementById('settingsModal');
    if (settingsModal) {
        settingsModal.addEventListener('click', (e) => {
            if (e.target === settingsModal) {
                closeSettingsModal();
            }
        });
    }
    
    // Cerrar modal con ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeSettingsModal();
        }
    });
});

