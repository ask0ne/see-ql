// Results Component - Handles query result display and interaction

class ResultsManager {
    constructor(app) {
        this.app = app;
        this.currentResults = null;
        this.sortOrder = {};
        this.currentPage = 1;
        this.itemsPerPage = 25;
        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        // Event delegation for dynamic content
        document.addEventListener('click', (e) => {
            // Column sorting
            if (e.target.closest('.sortable-header')) {
                const header = e.target.closest('.sortable-header');
                const columnIndex = parseInt(header.dataset.columnIndex);
                this.sortByColumn(columnIndex);
            }

            // Pagination
            if (e.target.closest('.pagination-btn')) {
                const btn = e.target.closest('.pagination-btn');
                const action = btn.dataset.action;
                this.handlePagination(action);
            }

            // Export actions
            if (e.target.closest('.export-btn')) {
                const btn = e.target.closest('.export-btn');
                const format = btn.dataset.format;
                this.exportResults(format);
            }

            // Copy cell content
            if (e.target.closest('.copy-cell')) {
                const cell = e.target.closest('.copy-cell');
                this.copyCellContent(cell);
            }
        });
    }

    displayResults(results) {
        this.currentResults = results;
        this.currentPage = 1;
        this.sortOrder = {};
        
        const container = document.getElementById('results-section');
        if (!container) return;

        container.innerHTML = this.renderResults(results);
        this.app.showToast(`${results.rowCount} rows returned`, 'success', 3000);
        
        // Scroll to results
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    renderResults(results) {
        if (!results || !results.rows || results.rows.length === 0) {
            return this.renderEmptyState();
        }

        const { columns, rows, rowCount, executionTime, query } = results;
        
        return `
            <div class="h-full flex flex-col bg-dark-900 rounded-lg overflow-hidden">
                <!-- Results Header -->
                <div class="flex-shrink-0 bg-dark-850 border-b border-border-color p-4">
                    <div class="flex items-center justify-between mb-3">
                        <h3 class="text-lg font-semibold text-text-primary flex items-center">
                            <svg class="w-5 h-5 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                            </svg>
                            Query Results
                        </h3>
                        <div class="flex items-center space-x-3">
                            ${this.renderExportButtons()}
                            <button class="refresh-query px-3 py-1.5 text-sm text-text-muted hover:text-primary-500 transition-colors"
                                    onclick="executeQuery()">
                                <svg class="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                                </svg>
                                Refresh
                            </button>
                        </div>
                    </div>
                    
                    <!-- Query Info -->
                    <div class="flex items-center justify-between text-sm">
                        <div class="flex items-center space-x-4 text-text-muted">
                            <span class="flex items-center">
                                <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>
                                </svg>
                                ${rowCount} rows
                            </span>
                            <span class="flex items-center">
                                <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                </svg>
                                ${executionTime ? `${executionTime.toFixed(2)}ms` : 'N/A'}
                            </span>
                            <span class="flex items-center">
                                <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2-2"/>
                                </svg>
                                ${columns.length} columns
                            </span>
                        </div>
                        ${this.renderPaginationInfo()}
                    </div>
                </div>

                <!-- Results Table - Scrollable -->
                <div class="flex-1 overflow-hidden">
                    ${this.renderTable(columns, rows)}
                </div>

                <!-- Pagination -->
                <div class="flex-shrink-0">
                    ${this.renderPagination()}
                </div>
            </div>
        `;
    }

    renderTable(columns, rows) {
        const paginatedRows = this.getPaginatedRows(rows);
        
        return `
            <div class="w-full overflow-x-auto custom-scrollbar">
                <table class="min-w-full table-fixed">
                    <thead class="bg-dark-800 border-b border-border-color sticky top-0">
                        <tr>
                            ${columns.map((col, index) => `
                                <th class="text-left p-3 text-text-muted font-medium sortable-header cursor-pointer hover:bg-dark-700 transition-colors relative group min-w-[120px] w-auto"
                                    data-column-index="${index}"
                                    style="width: ${this.getColumnWidth(col, rows)}px;">
                                    <div class="flex items-center justify-between">
                                        <span class="font-mono text-sm truncate pr-2" title="${col}">${col}</span>
                                        <div class="flex items-center space-x-1 flex-shrink-0">
                                            ${this.getSortIcon(index)}
                                            <svg class="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4"/>
                                            </svg>
                                        </div>
                                    </div>
                                </th>
                            `).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${paginatedRows.map((row, rowIndex) => `
                            <tr class="border-b border-border-color/30 hover:bg-dark-700/30 transition-colors group">
                                ${row.map((cell, cellIndex) => `
                                    <td class="p-3 font-mono text-sm text-text-primary copy-cell cursor-pointer relative overflow-hidden"
                                        title="Click to copy: ${this.escapeHtml(String(cell))}"
                                        style="width: ${this.getColumnWidth(columns[cellIndex], rows)}px;">
                                        <div class="flex items-center justify-between">
                                            <span class="truncate pr-2" title="${this.escapeHtml(String(cell))}">${this.formatCellValue(cell)}</span>
                                            <svg class="w-3 h-3 opacity-0 group-hover:opacity-100 text-text-muted transition-opacity flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                                            </svg>
                                        </div>
                                    </td>
                                `).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    renderEmptyState() {
        return `
            <div class="bg-dark-900 border border-border-color rounded-xl p-12 text-center">
                <div class="flex flex-col items-center space-y-4">
                    <div class="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center">
                        <svg class="w-8 h-8 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"/>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-lg font-medium text-text-primary mb-2">No Results</h3>
                        <p class="text-text-muted">Your query returned no results. Try adjusting your WHERE clause or check your table names.</p>
                    </div>
                </div>
            </div>
        `;
    }

    displayError(error) {
        const container = document.getElementById('results-section');
        if (!container) return;

        container.innerHTML = `
            <div class="bg-dark-900 border border-red-500/30 rounded-xl overflow-hidden">
                <div class="bg-red-500/10 border-b border-red-500/30 p-4">
                    <h3 class="text-lg font-semibold text-red-400 flex items-center">
                        <svg class="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                        </svg>
                        Query Error
                    </h3>
                </div>
                <div class="p-6">
                    <div class="bg-red-500/5 border border-red-500/20 rounded-lg p-4">
                        <pre class="text-sm font-mono text-red-300 whitespace-pre-wrap">${error.message}</pre>
                    </div>
                    <div class="mt-4 flex space-x-3">
                        <button onclick="executeQuery()" 
                                class="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors">
                            Try Again
                        </button>
                        <button onclick="clearQuery()" 
                                class="px-4 py-2 bg-dark-700 hover:bg-dark-600 text-text-primary rounded-lg transition-colors">
                            Clear Query
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    getPaginatedRows(rows) {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        return rows.slice(startIndex, endIndex);
    }

    getTotalPages() {
        if (!this.currentResults) return 0;
        return Math.ceil(this.currentResults.rows.length / this.itemsPerPage);
    }

    renderPaginationInfo() {
        if (!this.currentResults) return '';
        
        const totalPages = this.getTotalPages();
        const startItem = (this.currentPage - 1) * this.itemsPerPage + 1;
        const endItem = Math.min(this.currentPage * this.itemsPerPage, this.currentResults.rows.length);
        
        return `
            <div class="text-text-muted text-sm">
                Showing ${startItem}-${endItem} of ${this.currentResults.rows.length} rows
                ${totalPages > 1 ? `(Page ${this.currentPage} of ${totalPages})` : ''}
            </div>
        `;
    }

    renderPagination() {
        if (!this.currentResults) return '';
        
        const totalPages = this.getTotalPages();
        if (totalPages <= 1) return '';

        const prevDisabled = this.currentPage <= 1;
        const nextDisabled = this.currentPage >= totalPages;

        return `
            <div class="bg-dark-850 border-t border-border-color p-4">
                <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                        <button class="pagination-btn px-3 py-2 text-sm border border-border-color rounded-lg 
                                       hover:bg-dark-700 transition-colors ${prevDisabled ? 'opacity-50 cursor-not-allowed' : ''}"
                                data-action="first" ${prevDisabled ? 'disabled' : ''}>
                            First
                        </button>
                        <button class="pagination-btn px-3 py-2 text-sm border border-border-color rounded-lg 
                                       hover:bg-dark-700 transition-colors ${prevDisabled ? 'opacity-50 cursor-not-allowed' : ''}"
                                data-action="prev" ${prevDisabled ? 'disabled' : ''}>
                            Previous
                        </button>
                    </div>
                    
                    <div class="flex items-center space-x-1">
                        ${this.renderPageNumbers()}
                    </div>
                    
                    <div class="flex items-center space-x-2">
                        <button class="pagination-btn px-3 py-2 text-sm border border-border-color rounded-lg 
                                       hover:bg-dark-700 transition-colors ${nextDisabled ? 'opacity-50 cursor-not-allowed' : ''}"
                                data-action="next" ${nextDisabled ? 'disabled' : ''}>
                            Next
                        </button>
                        <button class="pagination-btn px-3 py-2 text-sm border border-border-color rounded-lg 
                                       hover:bg-dark-700 transition-colors ${nextDisabled ? 'opacity-50 cursor-not-allowed' : ''}"
                                data-action="last" ${nextDisabled ? 'disabled' : ''}>
                            Last
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderPageNumbers() {
        const totalPages = this.getTotalPages();
        const current = this.currentPage;
        const delta = 2; // Show 2 pages before and after current
        
        let pages = [];
        
        // Always show first page
        if (current > delta + 1) {
            pages.push(1);
            if (current > delta + 2) pages.push('...');
        }
        
        // Show pages around current
        for (let i = Math.max(1, current - delta); i <= Math.min(totalPages, current + delta); i++) {
            pages.push(i);
        }
        
        // Always show last page
        if (current < totalPages - delta) {
            if (current < totalPages - delta - 1) pages.push('...');
            pages.push(totalPages);
        }
        
        return pages.map(page => {
            if (page === '...') {
                return '<span class="px-3 py-2 text-text-muted">...</span>';
            }
            
            const isActive = page === current;
            return `
                <button class="pagination-btn px-3 py-2 text-sm rounded-lg transition-colors
                               ${isActive ? 'bg-primary-500 text-white' : 'hover:bg-dark-700 border border-border-color'}"
                        data-action="page" data-page="${page}">
                    ${page}
                </button>
            `;
        }).join('');
    }

    renderExportButtons() {
        return `
            <div class="flex items-center space-x-1">
                <button class="export-btn px-3 py-1.5 text-sm text-text-muted hover:text-primary-500 transition-colors"
                        data-format="csv">
                    CSV
                </button>
                <button class="export-btn px-3 py-1.5 text-sm text-text-muted hover:text-primary-500 transition-colors"
                        data-format="json">
                    JSON
                </button>
                <button class="export-btn px-3 py-1.5 text-sm text-text-muted hover:text-primary-500 transition-colors"
                        data-format="copy">
                    Copy
                </button>
            </div>
        `;
    }

    getSortIcon(columnIndex) {
        const order = this.sortOrder[columnIndex];
        if (!order) return '';
        
        if (order === 'asc') {
            return '<svg class="w-3 h-3 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path d="M3 3a1 1 0 000 2h11a1 1 0 100-2H3zM3 7a1 1 0 000 2h7a1 1 0 100-2H3zM3 11a1 1 0 100 2h4a1 1 0 100-2H3z"/></svg>';
        } else {
            return '<svg class="w-3 h-3 text-primary-500" fill="currentColor" viewBox="0 0 20 20"><path d="M3 3a1 1 0 000 2h4a1 1 0 100-2H3zM3 7a1 1 0 000 2h7a1 1 0 100-2H3zM3 11a1 1 0 100 2h11a1 1 0 100-2H3z"/></svg>';
        }
    }

    getColumnWidth(columnName, rows) {
        // Calculate optimal column width based on content
        let maxLength = columnName.length;
        
        // Sample first 10 rows to determine width
        const sampleRows = rows.slice(0, 10);
        const columnIndex = this.currentResults?.columns.indexOf(columnName) || 0;
        
        sampleRows.forEach(row => {
            const cellValue = String(row[columnIndex] || '');
            maxLength = Math.max(maxLength, cellValue.length);
        });
        
        // Convert to pixels (rough estimate: 8px per character + padding)
        const width = Math.min(Math.max(maxLength * 8 + 40, 120), 300);
        return width;
    }

    formatCellValue(value) {
        if (value === null || value === undefined) {
            return '<span class="text-text-muted italic">NULL</span>';
        }
        
        if (typeof value === 'string' && value.length > 50) {
            return this.escapeHtml(value.substring(0, 50)) + '<span class="text-text-muted">...</span>';
        }
        
        return this.escapeHtml(String(value));
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    sortByColumn(columnIndex) {
        if (!this.currentResults) return;
        
        const currentOrder = this.sortOrder[columnIndex];
        const newOrder = currentOrder === 'asc' ? 'desc' : 'asc';
        
        // Clear other sort orders
        this.sortOrder = { [columnIndex]: newOrder };
        
        // Sort the rows
        this.currentResults.rows.sort((a, b) => {
            const aVal = a[columnIndex];
            const bVal = b[columnIndex];
            
            // Handle null values
            if (aVal === null && bVal === null) return 0;
            if (aVal === null) return 1;
            if (bVal === null) return -1;
            
            // Compare values
            let result = 0;
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                result = aVal - bVal;
            } else {
                result = String(aVal).localeCompare(String(bVal));
            }
            
            return newOrder === 'asc' ? result : -result;
        });
        
        // Reset to first page and re-render
        this.currentPage = 1;
        this.displayResults(this.currentResults);
    }

    handlePagination(action) {
        const totalPages = this.getTotalPages();
        
        switch (action) {
            case 'first':
                this.currentPage = 1;
                break;
            case 'prev':
                this.currentPage = Math.max(1, this.currentPage - 1);
                break;
            case 'next':
                this.currentPage = Math.min(totalPages, this.currentPage + 1);
                break;
            case 'last':
                this.currentPage = totalPages;
                break;
            case 'page':
                const pageNum = parseInt(event.target.dataset.page);
                if (pageNum >= 1 && pageNum <= totalPages) {
                    this.currentPage = pageNum;
                }
                break;
        }
        
        this.displayResults(this.currentResults);
    }

    async exportResults(format) {
        if (!this.currentResults) return;
        
        const { columns, rows } = this.currentResults;
        
        try {
            switch (format) {
                case 'csv':
                    await this.exportCSV(columns, rows);
                    break;
                case 'json':
                    await this.exportJSON(columns, rows);
                    break;
                case 'copy':
                    await this.copyTable(columns, rows);
                    break;
            }
        } catch (error) {
            this.app.showToast(`Export failed: ${error.message}`, 'error');
        }
    }

    async exportCSV(columns, rows) {
        const csvContent = [
            columns.join(','),
            ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        ].join('\n');
        
        this.downloadFile(csvContent, 'query-results.csv', 'text/csv');
        this.app.showToast('CSV exported successfully', 'success');
    }

    async exportJSON(columns, rows) {
        const jsonData = rows.map(row => {
            const obj = {};
            columns.forEach((col, index) => {
                obj[col] = row[index];
            });
            return obj;
        });
        
        const jsonContent = JSON.stringify(jsonData, null, 2);
        this.downloadFile(jsonContent, 'query-results.json', 'application/json');
        this.app.showToast('JSON exported successfully', 'success');
    }

    async copyTable(columns, rows) {
        const tableText = [
            columns.join('\t'),
            ...rows.map(row => row.join('\t'))
        ].join('\n');
        
        await this.app.copyToClipboard(tableText);
    }

    async copyCellContent(cell) {
        const text = cell.querySelector('span').textContent;
        await this.app.copyToClipboard(text);
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (window.SeeQL) {
        window.resultsManager = new ResultsManager(window.SeeQL);
    }
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ResultsManager;
}