#!/usr/bin/env python3
"""
Interactive SQL Visualizer
A FastAPI web application for visualizing SQL queries against demo data
"""

from fastapi import FastAPI, Request, HTTPException, Form
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from typing import Dict, List, Any, Optional
import sqlite3
import sqlparse
import json
import traceback
from app.database import DatabaseManager
from app.sql_parser import SQLParser
from app.query_executor import QueryExecutor

app = FastAPI(title="SQL Visualizer", description="Interactive SQL Query Visualizer")

# Setup static files and templates
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# Initialize components
db_manager = DatabaseManager()
sql_parser = SQLParser()
query_executor = QueryExecutor(db_manager)


def create_table_html(data: List[Dict[str, Any]], table_name: str, analysis_result: Dict = None) -> str:
    """Create HTML table for HTMX responses with intelligent highlighting"""
    if not data:
        return '<div style="padding: 8px; color: #7a7f87;">no data</div>'
    
    columns = list(data[0].keys())
    
    # Extract highlighting information
    highlighted_columns = set()
    highlighted_rows = set()
    highlighted_cells = {}
    
    if analysis_result:
        table_columns = analysis_result.get('highlighted_columns', {}).get(table_name.lower(), set())
        highlighted_columns = {col.lower() for col in table_columns}
        
        table_rows = analysis_result.get('highlighted_rows', {}).get(table_name.lower(), set())
        highlighted_rows = table_rows
        
        table_cells = analysis_result.get('highlighted_cells', {}).get(table_name.lower(), {})
        highlighted_cells = table_cells
    
    html = '<table style="width: 100%;">'
    
    # Add headers with column highlighting
    html += '<tr>'
    for column in columns:
        column_class = 'highlight-column' if column.lower() in highlighted_columns else ''
        html += f'<th style="padding: 4px; font-size: 11px;" class="{column_class}">{column}</th>'
    html += '</tr>'
    
    # Add rows with intelligent highlighting
    for i, row in enumerate(data):
        # Determine if this row should be highlighted
        row_should_highlight = False
        row_identifier = None
        
        # Check if this row matches any WHERE conditions
        if highlighted_rows:
            # Create row identifier based on row data
            for condition_set in highlighted_rows:
                conditions = condition_set.split(',')
                matches_all = True
                for condition in conditions:
                    if '=' in condition:
                        col, val = condition.split('=', 1)
                        col = col.strip()
                        val = val.strip()
                        
                        # Check if this row matches the condition
                        if col in row and str(row[col]).lower() == val.lower():
                            continue
                        else:
                            matches_all = False
                            break
                
                if matches_all:
                    row_should_highlight = True
                    row_identifier = condition_set
                    break
        
        row_class = 'highlight-row' if row_should_highlight else ''
        html += f'<tr class="{row_class}">'
        
        # Add cells with individual cell highlighting
        for column in columns:
            value = row[column]
            display_value = str(value) if value is not None else '<span style="color: #7a7f87;">NULL</span>'
            
            # Determine cell highlighting
            cell_class = ''
            if (row_should_highlight and row_identifier and 
                row_identifier in highlighted_cells and 
                column.lower() in highlighted_cells[row_identifier]):
                cell_class = 'highlight-cell'
            
            html += f'<td style="padding: 4px; font-size: 11px;" class="mono {cell_class}">{display_value}</td>'
        
        html += '</tr>'
    
    html += '</table>'
    return html


def create_highlighted_schema_html(schema_info: Dict, analysis_result: Dict) -> str:
    """Create highlighted schema HTML based on comprehensive analysis"""
    html = ''
    
    highlighted_tables = analysis_result.get('highlighted_tables', set())
    highlighted_columns = analysis_result.get('highlighted_columns', {})
    highlighted_rows = analysis_result.get('highlighted_rows', {})
    highlighted_cells = analysis_result.get('highlighted_cells', {})
    explanation = analysis_result.get('explanation', '')
    
    # Add explanation at the top
    if explanation:
        html += f'''
        <div style="background: #1e2025; border: 1px solid #3a3d47; padding: 8px; margin-bottom: 12px; font-size: 11px; color: #7a7f87;">
            <strong>Query Analysis:</strong> {explanation}
        </div>
        '''
    
    for table_name, table_info in schema_info.items():
        # Determine table highlighting
        is_table_affected = table_name.lower() in highlighted_tables
        has_row_highlighting = table_name.lower() in highlighted_rows
        has_cell_highlighting = table_name.lower() in highlighted_cells
        
        # Choose appropriate table styling
        table_class = ''
        if is_table_affected:
            if has_cell_highlighting:
                table_class = 'highlight-cells'
            elif has_row_highlighting:
                table_class = 'highlight-rows' 
            else:
                table_class = 'highlight-table'
        
        html += f'''
        <div id="table-container-{table_name}" class="highlight-fade {table_class}" style="border: 1px solid #3a3d47;">
            <div style="padding: 8px; background: #1e2025; border-bottom: 1px solid #3a3d47;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span id="table-name-{table_name}" class="mono highlight-fade {table_class}" style="color: #ba8f72; font-weight: 600;">{table_name}</span>
                    <button onclick="toggleSchema('{table_name}')" class="schema-toggle" id="toggle-{table_name}">schema</button>
                </div>
                <div id="schema-{table_name}" style="display: none; margin-top: 8px; font-size: 11px;">
        '''
        
        # Add columns with highlighting
        table_columns = highlighted_columns.get(table_name.lower(), set())
        for column in table_info['columns']:
            column_name = column['name'].lower()
            is_column_affected = column_name in table_columns
            column_class = 'highlight-column' if is_column_affected else ''
            
            html += f'''
                    <div style="margin-bottom: 2px;">
                        <span id="column-{table_name}-{column['name']}" class="mono highlight-fade {column_class}">{column['name']}</span>
                        <span style="color: #7a7f87;">{column['type']}</span>
            '''
            if column['primary_key']:
                html += '<span style="color: #ba8f72;">PK</span>'
            html += '</div>'
        
        html += '''
                </div>
            </div>
        '''
        
        # Enhanced table preview with row/cell highlighting
        if has_row_highlighting or has_cell_highlighting:
            html += f'''
            <div id="table-preview-{table_name}" 
                 hx-get="/api/table-data/{table_name}?limit=5&highlight_analysis={analysis_result}"
                 hx-trigger="load"
                 hx-swap="innerHTML"
                 style="min-height: 60px;">
            </div>
        '''
        else:
            html += f'''
            <div id="table-preview-{table_name}" 
                 hx-get="/api/table-data/{table_name}?limit=5"
                 hx-trigger="load"
                 hx-swap="innerHTML"
                 style="min-height: 60px;">
            </div>
        '''
        
        html += '</div>'
    
    return html


def create_results_html(result: Dict[str, Any]) -> str:
    """Create results HTML for HTMX responses"""
    if not result.get('success'):
        return f'''
        <div class="error" style="padding: 8px; margin-top: 12px;">
            ERROR: {result.get("error", "Unknown error")}
        </div>
        '''
    
    execution = result.get('execution', {})
    data = execution.get('data', [])
    
    if not data:
        return '<div style="padding: 8px; margin-top: 12px; color: #7a7f87;">No results</div>'
    
    # Create results table
    columns = list(data[0].keys())
    
    html = f'<div style="margin-top: 12px; border: 1px solid #3a3d47;"><table>'
    
    # Headers
    html += '<tr>'
    for column in columns:
        html += f'<th style="padding: 6px;">{column}</th>'
    html += '</tr>'
    
    # Rows
    for row in data:
        html += '<tr>'
        for column in columns:
            value = row[column]
            display_value = str(value) if value is not None else '<span style="color: #7a7f87;">NULL</span>'
            html += f'<td style="padding: 6px;" class="mono">{display_value}</td>'
        html += '</tr>'
    
    html += f'</table><div style="padding: 4px; font-size: 11px; color: #7a7f87; border-top: 1px solid #3a3d47;">{len(data)} rows</div></div>'
    
    return html


@app.on_event("startup")
async def startup_event():
    """Initialize the database and load sample data"""
    db_manager.setup_database()


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    """Main page with SQL editor and visualizer"""
    schema_info = db_manager.get_schema_info()
    return templates.TemplateResponse("index.html", {
        "request": request,
        "schema_info": schema_info
    })


@app.post("/api/execute-query")
async def execute_query(request: Request, query: str = Form(...)):
    """Execute SQL query and return results with parsing information"""
    try:
        if not query.strip():
            if request.headers.get("hx-request"):
                return HTMLResponse(content="")
            return JSONResponse({"success": False, "error": "Empty query"})
            
        # Parse the SQL query
        parsing_result = sql_parser.parse_query(query)
        
        # Execute the query
        execution_result = query_executor.execute_query(query)
        
        # Get execution plan if supported
        execution_plan = query_executor.get_execution_plan(query)
        
        result = {
            "success": True,
            "parsing": parsing_result,
            "execution": execution_result,
            "plan": execution_plan,
            "query": query
        }
        
        # For HTMX requests, return HTML
        if request.headers.get("hx-request"):
            html_content = create_results_html(result)
            return HTMLResponse(content=html_content)
        
        return JSONResponse(result)
    
    except Exception as e:
        error_result = {
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc() if hasattr(app, 'debug') and app.debug else None
        }
        
        if request.headers.get("hx-request"):
            html_content = create_results_html(error_result)
            return HTMLResponse(content=html_content)
            
        return JSONResponse(error_result, status_code=400)


@app.get("/api/schema")
async def get_schema():
    """Get database schema information"""
    try:
        schema_info = db_manager.get_schema_info()
        return JSONResponse({
            "success": True,
            "schema": schema_info
        })
    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": str(e)
        }, status_code=500)


@app.get("/api/table-data/{table_name}")
async def get_table_data(request: Request, table_name: str, limit: int = 100, highlight_analysis: str = None):
    """Get data from a specific table with optional highlighting"""
    try:
        data = db_manager.get_table_data(table_name, limit)
        
        # For HTMX requests, return HTML
        if request.headers.get("hx-request"):
            # Parse analysis result if provided
            analysis_result = None
            if highlight_analysis:
                try:
                    import json
                    analysis_result = json.loads(highlight_analysis)
                except:
                    pass
            
            html_content = create_table_html(data, table_name, analysis_result)
            return HTMLResponse(content=html_content)
        
        return JSONResponse({
            "success": True,
            "data": data,
            "table": table_name
        })
    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": str(e)
        }, status_code=400)


@app.post("/api/analyze-query")
async def analyze_query(request: Request, query: str = Form(...)):
    """Analyze SQL query using sqlparse and return structured highlighting data"""
    try:
        schema_info = db_manager.get_schema_info()
        
        if not query.strip():
            # Return empty highlighting for empty queries
            if request.headers.get("hx-request"):
                html_content = create_highlighted_schema_html(schema_info, {
                    'highlighted_tables': set(),
                    'highlighted_columns': {},
                    'highlighted_rows': {},
                    'highlighted_cells': {},
                    'explanation': "Enter a SQL query to see highlighting"
                })
                return HTMLResponse(content=html_content)
        
        # Use sqlparse to analyze the query
        analysis_result = sql_parser.analyze_query_for_highlighting(query)
        
        # For HTMX requests, return highlighted schema HTML
        if request.headers.get("hx-request"):
            html_content = create_highlighted_schema_html(schema_info, analysis_result)
            return HTMLResponse(content=html_content)
        
        return JSONResponse({
            "success": True,
            "analysis": analysis_result
        })
    
    except Exception as e:
        if request.headers.get("hx-request"):
            # Return original schema without highlighting
            html_content = create_highlighted_schema_html(schema_info, {
                'highlighted_tables': set(),
                'highlighted_columns': {},
                'highlighted_rows': {},
                'highlighted_cells': {},
                'explanation': f"Error analyzing query: {str(e)}"
            })
            return HTMLResponse(content=html_content)
        return JSONResponse({
            "success": False,
            "error": str(e)
        })


@app.post("/api/validate-query")
async def validate_query(query: str = Form(...)):
    """Validate SQL query syntax without executing"""
    try:
        parsing_result = sql_parser.parse_query(query)
        is_valid = query_executor.validate_query(query)
        
        return JSONResponse({
            "success": True,
            "valid": is_valid,
            "parsing": parsing_result
        })
    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": str(e),
            "valid": False
        })


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)