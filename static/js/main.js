// Main SeeQL Application JavaScript - Improved Version

let app;

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    app = new SeeQLApp();
});

class SeeQLApp {
    constructor() {
        this.tables = {};
        this.queryHistory = JSON.parse(localStorage.getItem('seeql_query_history') || '[]');
        this.init();
    }

    init() {
        console.log('🔍 SeeQL Application Started');
        this.analysisTimeout = null;
        this.currentAnalysis = null;
        this.bindEvents();
        this.loadTableData();
        this.showToast('SeeQL loaded successfully', 'success', 2000);
    }

    bindEvents() {
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                this.executeQuery();
            }
            if (e.key === 'Escape') {
                this.closeResults();
                this.clearHighlighting();
            }
        });

        // Format query button
        const formatBtn = document.getElementById('format-query');
        if (formatBtn) {
            formatBtn.addEventListener('click', () => this.formatQuery());
        }

        // Query input analysis on typing
        const queryInput = document.getElementById('query-input');
        if (queryInput) {
            queryInput.addEventListener('input', (e) => {
                this.debouncedAnalyzeQuery(e.target.value);
            });
        }
    }

    // Load data for all tables
    async loadTableData() {
        const tableCards = document.querySelectorAll('[id^="table-card-"]');
        
        for (const card of tableCards) {
            const tableName = card.id.replace('table-card-', '');
            await this.loadTablePreview(tableName);
        }
    }

    // Load preview data for a specific table
    async loadTablePreview(tableName) {
        const container = document.getElementById(`table-data-${tableName}`);
        if (!container) return;

        try {
            const response = await fetch(`/api/preview/${tableName}`);
            const result = await response.json();
            
            if (result.success && result.data && result.data.length > 0) {
                container.innerHTML = this.renderTableData(result.data, true, tableName);
            } else {
                container.innerHTML = '<div class="p-4 text-center text-text-muted text-sm">No data available</div>';
            }
        } catch (error) {
            console.error(`Error loading preview for ${tableName}:`, error);
            container.innerHTML = '<div class="p-4 text-center text-red-400 text-sm">Error loading data</div>';
        }
    }

    // Load preview data with highlighting support
    async loadTablePreviewWithHighlighting(tableName, analysis) {
        const container = document.getElementById(`table-data-${tableName}`);
        if (!container) return;

        try {
            const response = await fetch(`/api/preview/${tableName}`);
            const result = await response.json();
            
            if (result.success && result.data && result.data.length > 0) {
                container.innerHTML = this.renderTableDataWithHighlighting(result.data, true, tableName, analysis);
            } else {
                container.innerHTML = '<div class="p-4 text-center text-text-muted text-sm">No data available</div>';
            }
        } catch (error) {
            console.error(`Error loading preview for ${tableName}:`, error);
            container.innerHTML = '<div class="p-4 text-center text-red-400 text-sm">Error loading data</div>';
        }
    }

    // Toggle table schema visibility
    toggleTableSchema(tableName) {
        const schemaEl = document.getElementById(`schema-${tableName}`);
        const iconEl = document.getElementById(`toggle-icon-${tableName}`);
        
        if (!schemaEl) return;
        
        if (schemaEl.classList.contains('hidden')) {
            schemaEl.classList.remove('hidden');
            if (iconEl) iconEl.style.transform = 'rotate(180deg)';
        } else {
            schemaEl.classList.add('hidden');
            if (iconEl) iconEl.style.transform = 'rotate(0deg)';
        }
    }

    // Execute SQL query
    async executeQuery() {
        const queryInput = document.getElementById('query-input');
        const executeBtn = document.getElementById('execute-btn');
        const loadingIndicator = document.getElementById('loading-indicator');
        const resultsSection = document.getElementById('results-section');
        
        if (!queryInput || !queryInput.value.trim()) {
            this.showToast('Please enter a SQL query', 'error');
            return;
        }

        const query = queryInput.value.trim();
        
        // Show loading state
        if (executeBtn) executeBtn.disabled = true;
        if (loadingIndicator) loadingIndicator.classList.remove('hidden');
        
        try {
            const formData = new FormData();
            formData.append('query', query);
            
            const response = await fetch('/api/execute-query', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.displayResults(result.execution);
                this.saveToHistory(query);
                this.showToast('Query executed successfully', 'success');
                
                // Show results section
                if (resultsSection) {
                    resultsSection.classList.remove('hidden');
                }
            } else {
                this.showToast(`Error: ${result.error}`, 'error');
                console.error('Query execution error:', result.error);
            }
            
        } catch (error) {
            console.error('Query execution error:', error);
            this.showToast('Failed to execute query', 'error');
        } finally {
            // Hide loading state
            if (executeBtn) executeBtn.disabled = false;
            if (loadingIndicator) loadingIndicator.classList.add('hidden');
        }
    }

    // Display query results
    displayResults(executionResult) {
        const resultsData = document.getElementById('results-data');
        const resultCount = document.getElementById('result-count');
        
        if (!resultsData || !executionResult) return;
        
        if (executionResult.rows && executionResult.rows.length > 0) {
            // Update result count
            if (resultCount) {
                resultCount.textContent = `${executionResult.rows.length} rows`;
            }
            
            // Render table
            resultsData.innerHTML = this.renderTableData(executionResult.rows, false);
        } else {
            resultsData.innerHTML = `
                <div class="text-center py-8">
                    <div class="w-12 h-12 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg class="w-6 h-6 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"/>
                        </svg>
                    </div>
                    <h3 class="text-lg font-medium text-text-primary mb-2">No Results</h3>
                    <p class="text-text-muted">The query executed successfully but returned no rows.</p>
                </div>
            `;
            
            if (resultCount) {
                resultCount.textContent = '0 rows';
            }
        }
    }

    // Debounced query analysis for live highlighting
    debouncedAnalyzeQuery(query) {
        clearTimeout(this.analysisTimeout);
        this.analysisTimeout = setTimeout(() => {
            this.analyzeQuery(query);
        }, 300); // 300ms delay to avoid too many API calls
    }

    // Analyze query for highlighting
    async analyzeQuery(query) {
        try {
            if (!query.trim()) {
                this.clearHighlighting();
                return;
            }

            const formData = new FormData();
            formData.append('query', query);

            const response = await fetch('/api/analyze-query', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.success && result.analysis) {
                this.currentAnalysis = result.analysis;
                
                // Debug log
                console.log('Analysis Result:', {
                    tables: result.analysis.highlighted_tables,
                    columns: result.analysis.highlighted_columns,
                    rows: result.analysis.highlighted_rows,
                    explanation: result.analysis.explanation
                });
                
                this.applyHighlighting(result.analysis);
                
                // Reload table data with highlighting context
                await this.reloadTablesWithHighlighting(result.analysis);

                // Show explanation if available
                if (result.analysis.explanation && query.trim()) {
                    // Only show explanation for meaningful queries
                    if (!result.analysis.explanation.includes('Enter a SQL query')) {
                        this.showToast(result.analysis.explanation, 'info', 3000);
                    }
                }
            } else {
                this.clearHighlighting();
            }
        } catch (error) {
            console.error('Error analyzing query:', error);
            this.clearHighlighting();
        }
    }

    // Apply highlighting based on analysis
    applyHighlighting(analysis) {
        // Clear existing highlights first
        this.clearHighlighting();

        if (!analysis) return;

        const { highlighted_tables, highlighted_columns, highlighted_rows, highlighted_cells } = analysis;

        // Highlight table cards
        if (highlighted_tables && highlighted_tables.length > 0) {
            highlighted_tables.forEach(tableName => {
                const tableCard = document.getElementById(`table-card-${tableName}`);
                if (tableCard) {
                    tableCard.classList.add('ring-2', 'ring-primary-500', 'ring-opacity-50');
                    tableCard.style.borderColor = '#ba8f72';
                    tableCard.style.boxShadow = '0 0 0 2px rgba(186, 143, 114, 0.3)';
                }
            });
        }

        // Highlight specific columns in schema
        if (highlighted_columns) {
            Object.entries(highlighted_columns).forEach(([tableName, columns]) => {
                if (columns && columns.length > 0) {
                    columns.forEach(columnName => {
                        const columnElements = document.querySelectorAll(`[id*="column-${tableName}-${columnName}"]`);
                        columnElements.forEach(element => {
                            element.classList.add('text-primary-400', 'font-bold');
                            element.style.backgroundColor = 'rgba(186, 143, 114, 0.1)';
                        });
                    });
                }
            });
        }
    }

    // Clear all highlighting
    clearHighlighting() {
        // Remove table card highlights
        const tableCards = document.querySelectorAll('[id^="table-card-"]');
        tableCards.forEach(card => {
            card.classList.remove('ring-2', 'ring-primary-500', 'ring-opacity-50');
            card.style.borderColor = '';
            card.style.boxShadow = '';
        });

        // Remove column highlights
        const columnElements = document.querySelectorAll('[id*="column-"]');
        columnElements.forEach(element => {
            element.classList.remove('text-primary-400', 'font-bold');
            element.style.backgroundColor = '';
        });

        // Remove row and cell highlights from table data
        const highlightedRows = document.querySelectorAll('.highlighted-row');
        highlightedRows.forEach(row => {
            row.classList.remove('highlighted-row');
            row.style.backgroundColor = '';
        });

        const highlightedCells = document.querySelectorAll('.highlighted-cell');
        highlightedCells.forEach(cell => {
            cell.classList.remove('highlighted-cell');
            cell.style.backgroundColor = '';
        });

        this.currentAnalysis = null;
    }

    // Reload tables with highlighting context
    async reloadTablesWithHighlighting(analysis) {
        const tableCards = document.querySelectorAll('[id^="table-card-"]');
        
        for (const card of tableCards) {
            const tableName = card.id.replace('table-card-', '');
            
            // Only reload if this table is involved in the analysis
            if (analysis.highlighted_tables.includes(tableName)) {
                await this.loadTablePreviewWithHighlighting(tableName, analysis);
            }
        }
    }

    // Render table data with horizontal and vertical scrolling
    renderTableData(rows, isPreview = false, tableName = '') {
        if (!rows || rows.length === 0) {
            return '<div class="p-4 text-center text-text-muted">No data available</div>';
        }

        const columns = Object.keys(rows[0]);
        const displayRows = isPreview ? rows.slice(0, 5) : rows;
        
        return `
            <div class="w-full overflow-auto">
                <table class="min-w-full bg-dark-900 border border-border-color rounded-lg">
                    <thead class="bg-dark-850 sticky top-0">
                        <tr>
                            ${columns.map(col => `
                                <th class="px-3 py-2 text-left text-xs font-medium text-primary-500 uppercase tracking-wider border-r border-border-color last:border-r-0 whitespace-nowrap">
                                    ${col}
                                </th>
                            `).join('')}
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-border-color">
                        ${displayRows.map((row, index) => {
                            const rowId = this.getRowId(row, tableName);
                            return `
                                <tr data-row-id="${rowId}" data-table="${tableName}" class="hover:bg-dark-800/50 transition-colors ${index % 2 === 0 ? 'bg-dark-900' : 'bg-dark-850/50'}">
                                    ${columns.map(col => `
                                        <td data-column="${col}" class="px-3 py-2 text-sm text-text-primary border-r border-border-color last:border-r-0 whitespace-nowrap">
                                            ${this.formatCellValue(row[col])}
                                        </td>
                                    `).join('')}
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
                ${isPreview && rows.length > 5 ? `
                    <div class="p-2 text-center text-xs text-text-muted bg-dark-950 border-t border-border-color">
                        Showing 5 of ${rows.length} rows
                    </div>
                ` : ''}
            </div>
        `;
    }

    // Render table data with highlighting support
    renderTableDataWithHighlighting(rows, isPreview = false, tableName = '', analysis = null) {
        if (!rows || rows.length === 0) {
            return '<div class="p-4 text-center text-text-muted">No data available</div>';
        }

        const columns = Object.keys(rows[0]);
        const displayRows = isPreview ? rows.slice(0, 5) : rows;
        
        // Get highlighting info for this table
        const highlightedColumns = analysis?.highlighted_columns?.[tableName] || [];
        const highlightedRows = analysis?.highlighted_rows?.[tableName] || {};
        const highlightedCells = analysis?.highlighted_cells?.[tableName] || {};
        
        return `
            <div class="w-full overflow-auto">
                <table class="min-w-full bg-dark-900 border border-border-color rounded-lg">
                    <thead class="bg-dark-850 sticky top-0">
                        <tr>
                            ${columns.map(col => {
                                const isHighlightedColumn = highlightedColumns.includes(col);
                                return `
                                    <th class="px-3 py-2 text-left text-xs font-medium ${isHighlightedColumn ? 'text-primary-400 bg-primary-500/10' : 'text-primary-500'} uppercase tracking-wider border-r border-border-color last:border-r-0 whitespace-nowrap">
                                        ${col}
                                    </th>
                                `;
                            }).join('')}
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-border-color">
                        ${displayRows.map((row, index) => {
                            const rowId = this.getRowId(row, tableName);
                            const isHighlightedRow = this.shouldHighlightRow(row, highlightedRows, tableName);
                            
                            return `
                                <tr data-row-id="${rowId}" data-table="${tableName}" 
                                    class="hover:bg-dark-800/50 transition-colors ${isHighlightedRow ? 'bg-primary-500/10 highlighted-row' : (index % 2 === 0 ? 'bg-dark-900' : 'bg-dark-850/50')}">
                                    ${columns.map(col => {
                                        const isHighlightedColumn = highlightedColumns.includes(col);
                                        const isHighlightedCell = isHighlightedRow && isHighlightedColumn;
                                        
                                        return `
                                            <td data-column="${col}" 
                                                class="px-3 py-2 text-sm text-text-primary border-r border-border-color last:border-r-0 whitespace-nowrap ${isHighlightedCell ? 'bg-primary-500/20 highlighted-cell font-semibold' : ''}">
                                                ${this.formatCellValue(row[col])}
                                            </td>
                                        `;
                                    }).join('')}
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
                ${isPreview && rows.length > 5 ? `
                    <div class="p-2 text-center text-xs text-text-muted bg-dark-950 border-t border-border-color">
                        Showing 5 of ${rows.length} rows
                    </div>
                ` : ''}
            </div>
        `;
    }

    // Get unique row identifier (prefer ID column, fallback to first column)
    getRowId(row, tableName) {
        // Try common ID column names first
        const idColumns = ['id', 'customer_id', 'product_id', 'order_id', `${tableName}_id`];
        
        for (const idCol of idColumns) {
            if (row.hasOwnProperty(idCol)) {
                return row[idCol];
            }
        }
        
        // Fallback to first column value
        const columns = Object.keys(row);
        return columns.length > 0 ? row[columns[0]] : Math.random();
    }

    // Check if row should be highlighted based on conditions
    shouldHighlightRow(row, highlightedRows, tableName) {
        if (!highlightedRows || Object.keys(highlightedRows).length === 0) {
            return false;
        }

        // Check each condition in highlightedRows
        for (const [condition, expectedValue] of Object.entries(highlightedRows)) {
            // Parse condition (e.g., "id > 5", "city = 'New York'")
            if (this.evaluateCondition(row, condition, expectedValue)) {
                return true;
            }
        }

        return false;
    }

    // Evaluate a WHERE condition against a row
    evaluateCondition(row, condition, expectedValue) {
        try {
            // Simple condition parsing for common cases
            // This is a basic implementation - could be expanded for more complex conditions
            
            if (condition.includes(' > ')) {
                const [column, value] = condition.split(' > ').map(s => s.trim());
                const rowValue = row[column];
                return parseFloat(rowValue) > parseFloat(value);
            }
            
            if (condition.includes(' < ')) {
                const [column, value] = condition.split(' < ').map(s => s.trim());
                const rowValue = row[column];
                return parseFloat(rowValue) < parseFloat(value);
            }
            
            if (condition.includes(' = ')) {
                const [column, value] = condition.split(' = ').map(s => s.trim().replace(/'/g, ''));
                const rowValue = String(row[column]).toLowerCase();
                return rowValue === value.toLowerCase();
            }
            
            if (condition.includes(' LIKE ')) {
                const [column, value] = condition.split(' LIKE ').map(s => s.trim().replace(/'/g, ''));
                const rowValue = String(row[column]).toLowerCase();
                const pattern = value.replace(/%/g, '.*').toLowerCase();
                return new RegExp(pattern).test(rowValue);
            }
            
            return false;
        } catch (error) {
            console.error('Error evaluating condition:', error);
            return false;
        }
    }

    // Format cell values for display
    formatCellValue(value) {
        if (value === null || value === undefined) {
            return '<span class="text-text-muted italic">NULL</span>';
        }
        if (typeof value === 'boolean') {
            return `<span class="text-${value ? 'green' : 'red'}-400">${value}</span>`;
        }
        if (typeof value === 'number') {
            return `<span class="text-blue-400">${value}</span>`;
        }
        return String(value);
    }

    // Close results section
    closeResults() {
        const resultsSection = document.getElementById('results-section');
        if (resultsSection) {
            resultsSection.classList.add('hidden');
        }
    }

    // Format SQL query (basic)
    formatQuery() {
        const queryInput = document.getElementById('query-input');
        if (!queryInput) return;
        
        let query = queryInput.value;
        if (!query.trim()) return;
        
        // Basic SQL formatting
        query = query
            .replace(/\s+/g, ' ')
            .replace(/\s*,\s*/g, ', ')
            .replace(/\s*\(\s*/g, ' (')
            .replace(/\s*\)\s*/g, ') ')
            .replace(/\bSELECT\b/gi, 'SELECT')
            .replace(/\bFROM\b/gi, '\nFROM')
            .replace(/\bWHERE\b/gi, '\nWHERE')
            .replace(/\bJOIN\b/gi, '\nJOIN')
            .replace(/\bLEFT\s+JOIN\b/gi, '\nLEFT JOIN')
            .replace(/\bRIGHT\s+JOIN\b/gi, '\nRIGHT JOIN')
            .replace(/\bINNER\s+JOIN\b/gi, '\nINNER JOIN')
            .replace(/\bORDER\s+BY\b/gi, '\nORDER BY')
            .replace(/\bGROUP\s+BY\b/gi, '\nGROUP BY')
            .replace(/\bHAVING\b/gi, '\nHAVING')
            .replace(/\bLIMIT\b/gi, '\nLIMIT');
        
        queryInput.value = query.trim();
        this.showToast('Query formatted', 'success', 2000);
    }

    // Save query to history
    saveToHistory(query) {
        const maxHistory = 50;
        
        // Remove duplicate if exists
        this.queryHistory = this.queryHistory.filter(q => q.query !== query);
        
        // Add to beginning
        this.queryHistory.unshift({
            query: query,
            timestamp: new Date().toISOString(),
            id: Date.now()
        });
        
        // Limit history size
        if (this.queryHistory.length > maxHistory) {
            this.queryHistory = this.queryHistory.slice(0, maxHistory);
        }
        
        // Save to localStorage
        localStorage.setItem('seeql_query_history', JSON.stringify(this.queryHistory));
    }

    // Toast notification system
    showToast(message, type = 'success', duration = 4000) {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) {
            console.log(`Toast: ${message}`);
            return;
        }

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
            success: 'border-green-500 bg-green-500/5',
            error: 'border-red-500 bg-red-500/5',
            warning: 'border-yellow-500 bg-yellow-500/5',
            info: 'border-blue-500 bg-blue-500/5'
        };

        toast.className = `${baseClasses} ${typeClasses[type] || typeClasses.info}`;
        
        const icons = {
            success: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>',
            error: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>',
            warning: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z"/>',
            info: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>'
        };

        const colors = {
            success: 'text-green-500',
            error: 'text-red-500',
            warning: 'text-yellow-500',
            info: 'text-blue-500'
        };

        toast.innerHTML = `
            <div class="${colors[type] || colors.info} flex-shrink-0">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    ${icons[type] || icons.info}
                </svg>
            </div>
            <div class="flex-1 text-sm text-text-primary">${message}</div>
            <button onclick="this.parentElement.remove()" class="text-text-muted hover:text-text-primary flex-shrink-0">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
            </button>
        `;

        return toast;
    }

    removeToast(toast) {
        if (toast && toast.parentElement) {
            toast.classList.add('translate-x-full', 'opacity-0');
            toast.classList.remove('translate-x-0', 'opacity-100');
            
            setTimeout(() => {
                if (toast.parentElement) {
                    toast.parentElement.removeChild(toast);
                }
            }, 300);
        }
    }
}

// Global functions for onclick handlers
function toggleTableSchema(tableName) {
    if (app) {
        app.toggleTableSchema(tableName);
    }
}

function executeQuery() {
    if (app) {
        app.executeQuery();
    }
}

function closeResults() {
    if (app) {
        app.closeResults();
    }
}

function insertSample(query) {
    const queryInput = document.getElementById('query-input');
    if (queryInput) {
        queryInput.value = query;
        queryInput.focus();
    }
}

function clearQuery() {
    const queryInput = document.getElementById('query-input');
    if (queryInput) {
        queryInput.value = '';
        queryInput.focus();
    }
    if (app) {
        app.closeResults();
        app.clearHighlighting();
        // Reload tables without highlighting
        app.loadTableData();
    }
}