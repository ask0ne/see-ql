// Minimal JavaScript for SQL Visualizer

function toggleSchema(tableName) {
    const schemaDiv = document.getElementById(`schema-${tableName}`);
    const toggle = document.getElementById(`toggle-${tableName}`);
    
    if (schemaDiv.style.display === 'none') {
        schemaDiv.style.display = 'block';
        toggle.textContent = 'hide';
    } else {
        schemaDiv.style.display = 'none';
        toggle.textContent = 'schema';
    }
}

function insertSample(query) {
    document.getElementById('query-input').value = query;
    htmx.trigger('#query-input', 'keyup');
}

function clearQuery() {
    document.getElementById('query-input').value = '';
    document.getElementById('results-section').innerHTML = '';
}

// Auto-resize textarea
document.addEventListener('DOMContentLoaded', function() {
    const queryInput = document.getElementById('query-input');
    queryInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.max(80, this.scrollHeight) + 'px';
    });
});