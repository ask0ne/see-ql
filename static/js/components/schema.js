// Schema Component - Handles database schema display and interaction

class SchemaManager {
    constructor(app) {
        this.app = app;
        this.expandedSchemas = new Set();
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadTablePreviews();
    }

    bindEvents() {
        // Toggle all schemas button
        const toggleAllBtn = document.getElementById('toggle-all-schemas');
        if (toggleAllBtn) {
            toggleAllBtn.addEventListener('click', () => this.toggleAllSchemas());
        }

        // Individual schema toggles are handled by the onclick attribute in HTML
        // But we can enhance them with better animations
        this.enhanceSchemaToggles();
    }

    enhanceSchemaToggles() {
        document.querySelectorAll('[id^="toggle-"]').forEach(button => {
            const tableName = button.id.replace('toggle-', '');
            const schemaDiv = document.getElementById(`schema-${tableName}`);
            
            if (schemaDiv) {
                button.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.toggleSchema(tableName);
                });
            }
        });
    }

    toggleSchema(tableName) {
        const schemaDiv = document.getElementById(`schema-${tableName}`);
        const toggleBtn = document.getElementById(`toggle-${tableName}`);
        const toggleIcon = toggleBtn?.querySelector('svg');
        
        if (!schemaDiv || !toggleBtn) return;

        const isExpanded = this.expandedSchemas.has(tableName);
        
        if (isExpanded) {
            // Collapse
            schemaDiv.style.maxHeight = '0px';
            schemaDiv.classList.remove('border-t');
            toggleIcon?.classList.remove('rotate-180');
            this.expandedSchemas.delete(tableName);
        } else {
            // Expand
            schemaDiv.style.maxHeight = schemaDiv.scrollHeight + 'px';
            schemaDiv.classList.add('border-t', 'border-border-color');
            toggleIcon?.classList.add('rotate-180');
            this.expandedSchemas.add(tableName);
        }

        // Update toggle all button state
        this.updateToggleAllButton();
    }

    toggleAllSchemas() {
        const toggleBtn = document.getElementById('toggle-all-schemas');
        const toggleText = toggleBtn?.querySelector('.schema-toggle-text');
        const allTables = document.querySelectorAll('[id^="table-container-"]');
        
        const shouldExpandAll = this.expandedSchemas.size === 0 || 
                               this.expandedSchemas.size < allTables.length;

        allTables.forEach(container => {
            const tableName = container.id.replace('table-container-', '');
            const isCurrentlyExpanded = this.expandedSchemas.has(tableName);
            
            if (shouldExpandAll && !isCurrentlyExpanded) {
                this.toggleSchema(tableName);
            } else if (!shouldExpandAll && isCurrentlyExpanded) {
                this.toggleSchema(tableName);
            }
        });

        // Update button text
        if (toggleText) {
            toggleText.textContent = shouldExpandAll ? 'Collapse All' : 'Expand All';
        }
    }

    updateToggleAllButton() {
        const toggleBtn = document.getElementById('toggle-all-schemas');
        const toggleText = toggleBtn?.querySelector('.schema-toggle-text');
        const allTables = document.querySelectorAll('[id^="table-container-"]');
        
        if (toggleText) {
            if (this.expandedSchemas.size === 0) {
                toggleText.textContent = 'Expand All';
            } else if (this.expandedSchemas.size === allTables.length) {
                toggleText.textContent = 'Collapse All';
            } else {
                toggleText.textContent = 'Expand All';
            }
        }
    }

    async loadTablePreviews() {
        const previewContainers = document.querySelectorAll('[id^="table-preview-"]');
        
        for (const container of previewContainers) {
            const tableName = container.id.replace('table-preview-', '');
            await this.loadTablePreview(tableName);
        }
    }

    async loadTablePreview(tableName) {
        const container = document.getElementById(`table-preview-${tableName}`);
        if (!container) return;

        try {
            // Show loading state
            container.innerHTML = `
                <div class="flex items-center justify-center p-4">
                    <div class="animate-pulse flex items-center space-x-2 text-text-muted text-xs">
                        <div class="w-2 h-2 bg-primary-500/50 rounded-full animate-ping"></div>
                        <span>Loading preview...</span>
                    </div>
                </div>
            `;

            // Simulate API call (replace with actual endpoint)
            await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
            
            // Mock data - replace with actual API call
            const previewData = this.generateMockPreview(tableName);
            container.innerHTML = this.renderTablePreview(previewData);

        } catch (error) {
            console.error(`Failed to load preview for ${tableName}:`, error);
            container.innerHTML = `
                <div class="p-4 text-center">
                    <span class="text-xs text-red-400">Failed to load preview</span>
                </div>
            `;
        }
    }

    generateMockPreview(tableName) {
        // Generate mock data based on table name
        const mockData = {
            customers: [
                { id: 1, name: 'John Doe', email: 'john@example.com' },
                { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
                { id: 3, name: 'Bob Wilson', email: 'bob@example.com' }
            ],
            orders: [
                { id: 101, customer_id: 1, total: 99.99, status: 'completed' },
                { id: 102, customer_id: 2, total: 149.50, status: 'pending' },
                { id: 103, customer_id: 1, total: 75.25, status: 'shipped' }
            ],
            products: [
                { id: 1, name: 'Laptop', price: 999.99, category: 'Electronics' },
                { id: 2, name: 'Book', price: 19.99, category: 'Education' },
                { id: 3, name: 'Headphones', price: 79.99, category: 'Electronics' }
            ]
        };

        return mockData[tableName] || [
            { id: 1, name: 'Sample Data', value: 'Example' },
            { id: 2, name: 'Test Row', value: 'Demo' }
        ];
    }

    renderTablePreview(data) {
        if (!data || data.length === 0) {
            return `
                <div class="p-4 text-center">
                    <span class="text-xs text-text-muted">No data available</span>
                </div>
            `;
        }

        const columns = Object.keys(data[0]);
        const maxRows = 3; // Show only first 3 rows in preview
        const displayData = data.slice(0, maxRows);

        return `
            <div class="overflow-x-auto">
                <table class="w-full text-xs">
                    <thead>
                        <tr class="bg-dark-800 border-b border-border-color">
                            ${columns.map(col => `
                                <th class="text-left p-2 text-text-muted font-medium">${col}</th>
                            `).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${displayData.map((row, index) => `
                            <tr class="border-b border-border-color/30 hover:bg-dark-700/30 transition-colors">
                                ${columns.map(col => `
                                    <td class="p-2 text-text-primary font-mono">${row[col]}</td>
                                `).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                ${data.length > maxRows ? `
                    <div class="p-2 text-center border-t border-border-color/30">
                        <span class="text-xs text-text-muted">+${data.length - maxRows} more rows</span>
                    </div>
                ` : ''}
            </div>
        `;
    }

    // Highlighting methods for query analysis
    clearHighlighting() {
        // Remove all highlight classes
        document.querySelectorAll('[id^="table-container-"]').forEach(container => {
            container.classList.remove('highlight-glow', 'border-primary-500');
            container.classList.add('border-border-color');
        });

        document.querySelectorAll('[id^="table-name-"]').forEach(name => {
            name.classList.remove('text-primary-400');
            name.classList.add('text-primary-500');
        });

        document.querySelectorAll('[id^="column-"]').forEach(column => {
            column.classList.remove('bg-primary-500/20', 'text-primary-400');
        });
    }

    highlightTables(tableNames) {
        this.clearHighlighting();
        
        tableNames.forEach(tableName => {
            const container = document.getElementById(`table-container-${tableName}`);
            const nameElement = document.getElementById(`table-name-${tableName}`);
            
            if (container) {
                container.classList.add('highlight-glow', 'border-primary-500');
                container.classList.remove('border-border-color');
            }
            
            if (nameElement) {
                nameElement.classList.add('text-primary-400');
                nameElement.classList.remove('text-primary-500');
            }
        });
    }

    highlightColumns(columnMappings) {
        // columnMappings: { tableName: [columnName1, columnName2] }
        Object.entries(columnMappings).forEach(([tableName, columns]) => {
            columns.forEach(columnName => {
                const columnElement = document.getElementById(`column-${tableName}-${columnName}`);
                if (columnElement) {
                    columnElement.classList.add('bg-primary-500/20', 'text-primary-400', 'px-2', 'py-1', 'rounded');
                }
            });
        });
    }
}

// Global function for backward compatibility
window.toggleSchema = function(tableName) {
    if (window.schemaManager) {
        window.schemaManager.toggleSchema(tableName);
    }
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (window.SeeQL) {
        window.schemaManager = new SchemaManager(window.SeeQL);
    }
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SchemaManager;
}