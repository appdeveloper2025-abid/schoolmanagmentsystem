// PWA Install and Live Updates Manager
class PWAManager {
    constructor() {
        this.deferredPrompt = null;
        this.init();
    }

    init() {
        this.registerServiceWorker();
        this.setupInstallPrompt();
        this.setupLiveUpdates();
        this.createInstallButton();
    }

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js')
                    .then(registration => {
                        console.log('✅ ServiceWorker registered:', registration.scope);
                    })
                    .catch(error => {
                        console.log('❌ ServiceWorker registration failed:', error);
                    });
            });
        }
    }

    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallButton();
            console.log('📱 PWA install prompt ready');
        });

        window.addEventListener('appinstalled', () => {
            console.log('✅ PWA installed successfully');
            this.hideInstallButton();
            this.deferredPrompt = null;
        });
    }

    createInstallButton() {
        // Create install button HTML
        const installButtonHTML = `
            <button id="pwa-install-btn" class="btn btn-success position-fixed" 
                    style="bottom: 20px; right: 20px; z-index: 1050; display: none; border-radius: 50px; padding: 12px 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
                <i class="fas fa-download me-2"></i>Install App
            </button>
        `;
        
        document.body.insertAdjacentHTML('beforeend', installButtonHTML);
        
        const installBtn = document.getElementById('pwa-install-btn');
        installBtn.addEventListener('click', () => this.installApp());
    }

    showInstallButton() {
        const installBtn = document.getElementById('pwa-install-btn');
        if (installBtn && !this.isStandalone()) {
            installBtn.style.display = 'block';
            
            // Auto-hide after 10 seconds
            setTimeout(() => {
                if (installBtn.style.display === 'block') {
                    installBtn.style.display = 'none';
                }
            }, 10000);
        }
    }

    hideInstallButton() {
        const installBtn = document.getElementById('pwa-install-btn');
        if (installBtn) {
            installBtn.style.display = 'none';
        }
    }

    async installApp() {
        if (!this.deferredPrompt) return;
        
        const installBtn = document.getElementById('pwa-install-btn');
        installBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Installing...';
        
        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;
        
        if (outcome === 'accepted') {
            console.log('✅ User accepted PWA install');
        } else {
            console.log('❌ User dismissed PWA install');
            installBtn.innerHTML = '<i class="fas fa-download me-2"></i>Install App';
        }
        
        this.deferredPrompt = null;
    }

    isStandalone() {
        return window.matchMedia('(display-mode: standalone)').matches || 
               window.navigator.standalone === true;
    }

    setupLiveUpdates() {
        // Listen for storage changes across tabs/windows
        window.addEventListener('storage', (e) => {
            if (e.key && e.key.startsWith('aims_')) {
                this.handleDataUpdate(e.key, e.newValue);
            }
        });

        // Custom event for same-tab updates
        window.addEventListener('aimsDataUpdate', (e) => {
            this.handleDataUpdate(e.detail.key, e.detail.value);
        });

        // Periodic refresh for dashboard
        if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
            setInterval(() => this.refreshDashboard(), 30000); // Every 30 seconds
        }
    }

    handleDataUpdate(key, value) {
        console.log('🔄 Live update detected:', key);
        
        // Show live update indicator
        if (typeof AIMSUtils !== 'undefined') {
            AIMSUtils.showLiveUpdateIndicator('Data updated');
        }
        
        // Update specific components based on data type
        if (key.includes('students')) {
            this.updateStudentCounts();
            this.refreshStudentTables();
        }
        
        if (key.includes('finance') || key.includes('fees')) {
            this.updateFinanceStats();
        }
        
        if (key.includes('results')) {
            this.refreshResultsData();
        }
        
        // Update dashboard if on dashboard page
        if (this.isDashboardPage()) {
            this.refreshDashboard();
        }
    }

    updateStudentCounts() {
        if (typeof AIMSDB !== 'undefined') {
            const students = AIMSDB.getStudents();
            const totalCount = students.length;
            
            // Update all student count elements
            const countElements = document.querySelectorAll('#totalStudentsCount, #totalStudents, #totalStudentsOverview, #totalStudentsImport, #totalStudentsExport');
            countElements.forEach(el => {
                if (el) el.textContent = totalCount;
            });
        }
    }

    updateFinanceStats() {
        if (typeof AIMSDB !== 'undefined') {
            const stats = AIMSDB.getDashboardStats();
            
            // Update finance elements
            const revenueElements = document.querySelectorAll('#totalRevenue, #totalRevenueOverview');
            revenueElements.forEach(el => {
                if (el && typeof AIMSUtils !== 'undefined') {
                    el.textContent = AIMSUtils.formatCurrency(stats.totalRevenue);
                }
            });
            
            const pendingElements = document.querySelectorAll('#pendingFees, #pendingFeesOverview');
            pendingElements.forEach(el => {
                if (el && typeof AIMSUtils !== 'undefined') {
                    el.textContent = AIMSUtils.formatCurrency(stats.pendingFees);
                }
            });
        }
    }

    refreshStudentTables() {
        // Refresh student tables if they exist
        if (typeof loadStudents === 'function') {
            loadStudents();
        }
        
        if (typeof loadRecentStudents === 'function') {
            loadRecentStudents();
        }
    }

    refreshResultsData() {
        if (typeof loadResults === 'function') {
            loadResults();
        }
    }

    refreshDashboard() {
        if (this.isDashboardPage() && typeof loadDashboardData === 'function') {
            loadDashboardData();
        }
    }

    isDashboardPage() {
        return window.location.pathname.includes('index.html') || 
               window.location.pathname === '/' || 
               window.location.pathname.endsWith('/');
    }

    // Trigger live update event
    static triggerUpdate(key, value) {
        // Trigger custom event for same-tab updates
        window.dispatchEvent(new CustomEvent('aimsDataUpdate', {
            detail: { key, value }
        }));
    }
}

// Initialize PWA Manager
const pwaManager = new PWAManager();

// Export for use in other scripts
window.PWAManager = PWAManager;

// Detect if app is launched from home screen
window.addEventListener('DOMContentLoaded', () => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
        console.log('📱 App launched as PWA');
        document.body.classList.add('pwa-mode');
    }
});