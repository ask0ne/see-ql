// Main App JavaScript - Modern SeeQL
// Toast notification system and core utilities

class SeeQL {
    constructor() {
        this.init();
        this.bindEvents();
        this.setupKeyboardShortcuts();
    }

    init() {
        console.log('🔍 SeeQL initialized');
        this.showToast('SeeQL loaded successfully', 'success', 2000);
    }

    // Toast notification system
    showToast(message, type = 'success', duration = 4000) {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;

        const toast = this.createToastElement(message, type);
        toastContainer.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.classList.add('translate-x-0', 'opacity-100');
            toast.classList.remove('translate-x-full', 'opacity-0');
        });

        // Auto-remove
        setTimeout(() => {
            this.removeToast(toast);
        }, duration);
    }

    createToastElement(message, type) {
        const toast = document.createElement('div');
        
        const baseClasses = `
            transform translate-x-full opacity-0 transition-all duration-300 ease-out
            max-w-sm bg-dark-900 border rounded-lg p-4 shadow-lg flex items-start space-x-3
        `.trim();

        const typeClasses = {
            success: 'border-primary-500 bg-primary-500/5',
            error: 'border-red-500 bg-red-500/5',
            warning: 'border-yellow-500 bg-yellow-500/5',
            info: 'border-blue-500 bg-blue-500/5'
        };

        toast.className = `${baseClasses} ${typeClasses[type] || typeClasses.success}`;

        const icons = {
            success: `<svg class="w-5 h-5 text-primary-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
            </svg>`,
            error: `<svg class="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
            </svg>`,
            warning: `<svg class="w-5 h-5 text-yellow-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
            </svg>`,
            info: `<svg class="w-5 h-5 text-blue-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>
            </svg>`
        };

        toast.innerHTML = `
            ${icons[type] || icons.success}
            <div class="flex-1">
                <p class="text-sm text-text-primary font-medium">${message}</p>
            </div>
            <button onclick="this.parentElement.remove()" class="text-text-muted hover:text-text-primary ml-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
            </button>
        `;

        return toast;
    }

    removeToast(toast) {
        toast.classList.add('translate-x-full', 'opacity-0');
        toast.classList.remove('translate-x-0', 'opacity-100');
        
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }

    // Loading states
    showLoading(message = 'Processing...') {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.querySelector('span').textContent = message;
            overlay.classList.remove('hidden');
            overlay.classList.add('flex');
        }
    }

    hideLoading() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.classList.remove('flex');
        }
    }

    // API utility
    async apiCall(endpoint, data = null, method = 'GET') {
        try {
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                }
            };
            
            if (data && (method === 'POST' || method === 'PUT')) {
                options.body = JSON.stringify(data);
            }
            
            const response = await fetch(endpoint, options);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('API call failed:', error);
            this.showToast(`Error: ${error.message}`, 'error');
            throw error;
        }
    }

    // Event binding
    bindEvents() {
        // Help modal
        const helpToggle = document.getElementById('help-toggle');
        const helpModal = document.getElementById('help-modal');
        const closeHelp = document.getElementById('close-help');

        if (helpToggle && helpModal) {
            helpToggle.addEventListener('click', () => {
                helpModal.classList.remove('hidden');
                helpModal.classList.add('flex');
            });
        }

        if (closeHelp && helpModal) {
            closeHelp.addEventListener('click', () => {
                helpModal.classList.add('hidden');
                helpModal.classList.remove('flex');
            });
        }

        // Click outside modal to close
        if (helpModal) {
            helpModal.addEventListener('click', (e) => {
                if (e.target === helpModal) {
                    helpModal.classList.add('hidden');
                    helpModal.classList.remove('flex');
                }
            });
        }

        // Theme toggle (placeholder for future implementation)
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.showToast('Theme switching coming soon!', 'info');
            });
        }
    }

    // Keyboard shortcuts
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Enter: Execute query
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                const executeBtn = document.getElementById('execute-btn');
                if (executeBtn) executeBtn.click();
            }

            // Ctrl/Cmd + K: Clear query
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                if (typeof clearQuery === 'function') clearQuery();
            }

            // Escape: Clear highlights and close modals
            if (e.key === 'Escape') {
                e.preventDefault();
                if (typeof clearHighlighting === 'function') clearHighlighting();
                
                // Close modals
                const helpModal = document.getElementById('help-modal');
                if (helpModal && !helpModal.classList.contains('hidden')) {
                    helpModal.classList.add('hidden');
                    helpModal.classList.remove('flex');
                }
            }

            // Ctrl/Cmd + ?: Show help
            if ((e.ctrlKey || e.metaKey) && e.key === '?') {
                e.preventDefault();
                const helpToggle = document.getElementById('help-toggle');
                if (helpToggle) helpToggle.click();
            }
        });
    }

    // Utility methods
    formatSQL(sql) {
        // Basic SQL formatting
        return sql
            .replace(/\bSELECT\b/gi, 'SELECT')
            .replace(/\bFROM\b/gi, '\nFROM')
            .replace(/\bWHERE\b/gi, '\nWHERE')
            .replace(/\bJOIN\b/gi, '\nJOIN')
            .replace(/\bLEFT JOIN\b/gi, '\nLEFT JOIN')
            .replace(/\bRIGHT JOIN\b/gi, '\nRIGHT JOIN')
            .replace(/\bINNER JOIN\b/gi, '\nINNER JOIN')
            .replace(/\bON\b/gi, '\n  ON')
            .replace(/\bORDER BY\b/gi, '\nORDER BY')
            .replace(/\bGROUP BY\b/gi, '\nGROUP BY')
            .replace(/\bHAVING\b/gi, '\nHAVING');
    }

    // Copy to clipboard utility
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Copied to clipboard', 'success', 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
            this.showToast('Failed to copy to clipboard', 'error');
        }
    }
}

// Initialize the app
const app = new SeeQL();

// Make app instance globally available
window.SeeQL = app;

// HTMX event listeners
document.addEventListener('htmx:beforeRequest', () => {
    // Show loading state for HTMX requests
    console.log('HTMX request started');
});

document.addEventListener('htmx:afterRequest', (event) => {
    // Hide loading state and handle responses
    if (event.detail.successful) {
        console.log('HTMX request completed successfully');
    } else {
        console.error('HTMX request failed:', event.detail.xhr.status);
        app.showToast('Request failed. Please try again.', 'error');
    }
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SeeQL;
}