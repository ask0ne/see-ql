// Query Component - Handles SQL query input, execution, and management

class QueryManager {
    constructor(app) {
        this.app = app;
        this.queryHistory = JSON.parse(localStorage.getItem('seeql_query_history') || '[]');
        this.currentQuery = '';
        this.analysisTimeout = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupQueryEditor();
        this.loadQueryFromStorage();
    }

    bindEvents() {
        const queryInput = document.getElementById('query-input');
        const executeBtn = document.getElementById('execute-btn');
        const formatBtn = document.getElementById('format-query');
        const historyBtn = document.getElementById('query-history');

        if (queryInput) {
            // Auto-save query as user types
            queryInput.addEventListener('input', (e) => {
                this.currentQuery = e.target.value;
                this.saveQueryToStorage();
                this.debouncedAnalysis();
                this.updateQueryMetrics();
            });

            // Handle tab key for indentation
            queryInput.addEventListener('keydown', (e) => {
                if (e.key === 'Tab') {
                    e.preventDefault();
                    this.insertTab(e.target);
                }
            });
        }

        if (executeBtn) {
            executeBtn.addEventListener('click', () => this.executeQuery());
        }

        if (formatBtn) {
            formatBtn.addEventListener('click', () => this.formatQuery());
        }

        if (historyBtn) {
            historyBtn.addEventListener('click', () => this.showQueryHistory());
        }
    }

    setupQueryEditor() {
        const queryInput = document.getElementById('query-input');
        if (!queryInput) return;

        // Add syntax highlighting on blur (simple version)
        queryInput.addEventListener('blur', () => {
            // For more advanced syntax highlighting, you'd integrate with libraries like CodeMirror or Monaco
            this.applySyntaxHighlighting(queryInput);
        });
    }

    insertTab(textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;
        
        textarea.value = value.substring(0, start) + '  ' + value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + 2;
    }

    applySyntaxHighlighting(textarea) {
        // Simple regex-based highlighting (for demonstration)
        // In a production app, you'd want to use a proper syntax highlighter
        let content = textarea.value;
        
        // This is just for visual feedback - actual highlighting would need a different approach
        const keywords = ['SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT'];
        
        // Store cursor position
        const cursorPos = textarea.selectionStart;
        
        // For now, just validate SQL syntax
        this.validateSQL(content);
        
        // Restore cursor position
        textarea.setSelectionRange(cursorPos, cursorPos);
    }

    validateSQL(query) {
        if (!query.trim()) return;

        // Basic SQL validation
        const errors = [];
        
        // Check for common SQL patterns
        if (!query.toLowerCase().includes('select') && !query.toLowerCase().includes('insert') && 
            !query.toLowerCase().includes('update') && !query.toLowerCase().includes('delete')) {
            errors.push('Query should start with SELECT, INSERT, UPDATE, or DELETE');
        }

        // Check for basic syntax issues
        const openParens = (query.match(/\(/g) || []).length;
        const closeParens = (query.match(/\)/g) || []).length;
        if (openParens !== closeParens) {
            errors.push('Mismatched parentheses');
        }

        // Show validation results
        this.displayValidation(errors);
    }

    displayValidation(errors) {
        // Remove existing validation
        const existingValidation = document.querySelector('.query-validation');
        if (existingValidation) {
            existingValidation.remove();
        }

        if (errors.length === 0) return;

        // Add validation errors
        const queryInput = document.getElementById('query-input');
        if (!queryInput) return;

        const validationDiv = document.createElement('div');
        validationDiv.className = 'query-validation mt-2 p-2 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400';
        validationDiv.innerHTML = `
            <div class="flex items-start space-x-2">
                <svg class="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                </svg>
                <div>
                    <div class="font-medium mb-1">SQL Validation Issues:</div>
                    <ul class="space-y-1">
                        ${errors.map(error => `<li>• ${error}</li>`).join('')}
                    </ul>
                </div>
            </div>
        `;
        
        queryInput.parentNode.appendChild(validationDiv);
    }

    debouncedAnalysis() {
        // Clear previous timeout
        if (this.analysisTimeout) {
            clearTimeout(this.analysisTimeout);
        }

        // Set new timeout for analysis
        this.analysisTimeout = setTimeout(() => {
            this.analyzeQuery();
        }, 500);
    }

    async analyzeQuery() {
        if (!this.currentQuery.trim()) {
            if (window.schemaManager) {
                window.schemaManager.clearHighlighting();
            }
            return;
        }

        try {
            // Mock analysis - replace with actual API call
            const analysis = await this.mockAnalyzeQuery(this.currentQuery);
            
            if (analysis && window.schemaManager) {
                // Apply highlighting based on analysis
                if (analysis.tables) {
                    window.schemaManager.highlightTables(analysis.tables);
                }
                if (analysis.columns) {
                    window.schemaManager.highlightColumns(analysis.columns);
                }
            }
        } catch (error) {
            console.error('Query analysis failed:', error);
        }
    }

    async mockAnalyzeQuery(query) {
        // Mock analysis logic - replace with actual API endpoint
        const lowerQuery = query.toLowerCase();
        const analysis = {
            tables: [],
            columns: {}
        };

        // Extract table names (simple regex)
        const fromMatch = lowerQuery.match(/from\s+(\w+)/g);
        if (fromMatch) {
            analysis.tables = fromMatch.map(match => match.replace('from ', ''));
        }

        const joinMatches = lowerQuery.match(/join\s+(\w+)/g);
        if (joinMatches) {
            analysis.tables.push(...joinMatches.map(match => match.replace(/.*join /, '')));
        }

        // Extract column names (very basic)
        const selectMatch = lowerQuery.match(/select\s+(.+?)\s+from/);
        if (selectMatch) {
            const columnsPart = selectMatch[1];
            if (!columnsPart.includes('*')) {
                const columns = columnsPart.split(',').map(col => col.trim().split('.'));
                columns.forEach(col => {
                    if (col.length === 2) {
                        const [table, column] = col;
                        if (!analysis.columns[table]) analysis.columns[table] = [];
                        analysis.columns[table].push(column);
                    }
                });
            }
        }

        return analysis;
    }

    updateQueryMetrics() {
        // Update query metrics display (character count, line count, etc.)
        const queryInput = document.getElementById('query-input');
        if (!queryInput) return;

        const query = queryInput.value;
        const lines = query.split('\n').length;
        const characters = query.length;
        const words = query.trim() ? query.trim().split(/\s+/).length : 0;

        // Find or create metrics display
        let metricsDiv = document.querySelector('.query-metrics');
        if (!metricsDiv) {
            metricsDiv = document.createElement('div');
            metricsDiv.className = 'query-metrics text-xs text-text-muted mt-2 flex space-x-4';
            queryInput.parentNode.appendChild(metricsDiv);
        }

        metricsDiv.innerHTML = `
            <span>Lines: ${lines}</span>
            <span>Characters: ${characters}</span>
            <span>Words: ${words}</span>
        `;
    }

    async executeQuery() {
        const queryInput = document.getElementById('query-input');
        const executeBtn = document.getElementById('execute-btn');
        const loadingIndicator = document.getElementById('loading-indicator');
        
        if (!queryInput || !this.currentQuery.trim()) {
            this.app.showToast('Please enter a query', 'warning');
            return;
        }

        try {
            // Update UI state
            if (executeBtn) executeBtn.disabled = true;
            if (loadingIndicator) {
                loadingIndicator.classList.remove('hidden');
                loadingIndicator.classList.add('flex');
            }

            this.app.showLoading('Executing query...');

            // Add to history
            this.addToHistory(this.currentQuery);

            // Execute query (replace with actual API call)
            const result = await this.mockExecuteQuery(this.currentQuery);
            
            // Display results
            if (window.resultsManager) {
                window.resultsManager.displayResults(result);
            }

            this.app.showToast('Query executed successfully', 'success');

        } catch (error) {
            console.error('Query execution failed:', error);
            this.app.showToast(`Query failed: ${error.message}`, 'error');
            
            if (window.resultsManager) {
                window.resultsManager.displayError(error);
            }
        } finally {
            // Reset UI state
            if (executeBtn) executeBtn.disabled = false;
            if (loadingIndicator) {
                loadingIndicator.classList.add('hidden');
                loadingIndicator.classList.remove('flex');
            }
            this.app.hideLoading();
        }
    }

    async mockExecuteQuery(query) {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1500));

        // Mock results based on query
        if (query.toLowerCase().includes('error')) {
            throw new Error('Simulated SQL error: Invalid syntax');
        }

        return {
            columns: ['id', 'name', 'email', 'created_at'],
            rows: [
                [1, 'John Doe', 'john@example.com', '2023-01-15'],
                [2, 'Jane Smith', 'jane@example.com', '2023-02-20'],
                [3, 'Bob Wilson', 'bob@example.com', '2023-03-10'],
                [4, 'Alice Brown', 'alice@example.com', '2023-03-15']
            ],
            rowCount: 4,
            executionTime: Math.random() * 500 + 100,
            query: query
        };
    }

    formatQuery() {
        const queryInput = document.getElementById('query-input');
        if (!queryInput || !this.currentQuery.trim()) return;

        try {
            const formatted = this.app.formatSQL(this.currentQuery);
            queryInput.value = formatted;
            this.currentQuery = formatted;
            this.saveQueryToStorage();
            this.app.showToast('Query formatted', 'success', 2000);
        } catch (error) {
            this.app.showToast('Failed to format query', 'error');
        }
    }

    insertSample(sampleQuery) {
        const queryInput = document.getElementById('query-input');
        if (!queryInput) return;

        queryInput.value = sampleQuery;
        this.currentQuery = sampleQuery;
        this.saveQueryToStorage();
        queryInput.focus();
        
        // Trigger analysis
        this.debouncedAnalysis();
        this.updateQueryMetrics();
    }

    clearQuery() {
        const queryInput = document.getElementById('query-input');
        if (!queryInput) return;

        queryInput.value = '';
        this.currentQuery = '';
        this.saveQueryToStorage();
        
        // Clear highlighting
        if (window.schemaManager) {
            window.schemaManager.clearHighlighting();
        }

        // Remove validation and metrics
        document.querySelectorAll('.query-validation, .query-metrics').forEach(el => el.remove());
        
        queryInput.focus();
        this.app.showToast('Query cleared', 'info', 2000);
    }

    addToHistory(query) {
        const trimmedQuery = query.trim();
        if (!trimmedQuery || this.queryHistory.includes(trimmedQuery)) return;

        this.queryHistory.unshift(trimmedQuery);
        
        // Keep only last 20 queries
        if (this.queryHistory.length > 20) {
            this.queryHistory = this.queryHistory.slice(0, 20);
        }

        this.saveHistoryToStorage();
    }

    showQueryHistory() {
        if (this.queryHistory.length === 0) {
            this.app.showToast('No query history available', 'info');
            return;
        }

        // Create history modal (simple implementation)
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="bg-dark-900 rounded-xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
                <div class="p-6 border-b border-border-color">
                    <div class="flex items-center justify-between">
                        <h3 class="text-lg font-semibold text-text-primary">Query History</h3>
                        <button class="close-history text-text-muted hover:text-text-primary">
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="p-6 max-h-96 overflow-y-auto space-y-3">
                    ${this.queryHistory.map((query, index) => `
                        <div class="bg-dark-700 rounded-lg p-4 hover:bg-dark-600 transition-colors cursor-pointer history-item"
                             data-query="${encodeURIComponent(query)}">
                            <pre class="text-sm font-mono text-text-primary whitespace-pre-wrap">${query}</pre>
                            <div class="mt-2 text-xs text-text-muted">Query ${index + 1}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Event listeners
        modal.querySelector('.close-history').addEventListener('click', () => {
            document.body.removeChild(modal);
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });

        modal.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const query = decodeURIComponent(item.dataset.query);
                this.insertSample(query);
                document.body.removeChild(modal);
            });
        });
    }

    saveQueryToStorage() {
        localStorage.setItem('seeql_current_query', this.currentQuery);
    }

    loadQueryFromStorage() {
        const saved = localStorage.getItem('seeql_current_query');
        if (saved) {
            const queryInput = document.getElementById('query-input');
            if (queryInput) {
                queryInput.value = saved;
                this.currentQuery = saved;
                this.updateQueryMetrics();
            }
        }
    }

    saveHistoryToStorage() {
        localStorage.setItem('seeql_query_history', JSON.stringify(this.queryHistory));
    }
}

// Global functions for backward compatibility
window.executeQuery = function() {
    if (window.queryManager) {
        window.queryManager.executeQuery();
    }
};

window.insertSample = function(query) {
    if (window.queryManager) {
        window.queryManager.insertSample(query);
    }
};

window.clearQuery = function() {
    if (window.queryManager) {
        window.queryManager.clearQuery();
    }
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (window.SeeQL) {
        window.queryManager = new QueryManager(window.SeeQL);
    }
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = QueryManager;
}