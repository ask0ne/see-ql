#!/usr/bin/env python3
"""
Interactive SQL Visualizer
A FastAPI web application for visualizing SQL queries against demo data
"""

from fastapi import FastAPI, Request, Form
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
from typing import Dict, List, Any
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
async def execute_query(query: str = Form(...)):
    """Execute SQL query and return JSON results"""
    try:
        if not query.strip():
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
        
        return JSONResponse(result)
    
    except Exception as e:
        error_result = {
            "success": False,
            "error": str(e),
            "traceback": traceback.format_exc() if hasattr(app, 'debug') and app.debug else None
        }
            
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
async def get_table_data(table_name: str, limit: int = 100):
    """Get data from a specific table"""
    try:
        data = db_manager.get_table_data(table_name, limit)
        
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


@app.get("/api/preview/{table_name}")
async def get_table_preview(table_name: str):
    """Get preview data for a table (first 10 rows)"""
    try:
        data = db_manager.get_table_data(table_name, limit=10)
        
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
async def analyze_query(query: str = Form(...)):
    """Analyze SQL query and return JSON highlighting data"""
    try:
        schema_info = db_manager.get_schema_info()
        
        if not query.strip():
            return JSONResponse({
                "success": True,
                "analysis": {
                    'highlighted_tables': list(),
                    'highlighted_columns': {},
                    'highlighted_rows': {},
                    'highlighted_cells': {},
                    'explanation': "Enter a SQL query to see highlighting"
                },
                "schema": schema_info
            })
        
        # Use sqlparse to analyze the query
        analysis_result = sql_parser.analyze_query_for_highlighting(query)
        
        # Convert sets to lists for JSON serialization
        analysis_result['highlighted_tables'] = list(analysis_result.get('highlighted_tables', set()))
        
        # Convert column sets to lists
        if 'highlighted_columns' in analysis_result:
            for table, columns in analysis_result['highlighted_columns'].items():
                if isinstance(columns, set):
                    analysis_result['highlighted_columns'][table] = list(columns)
        
        return JSONResponse({
            "success": True,
            "analysis": analysis_result,
            "schema": schema_info
        })
    
    except Exception as e:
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
    try:
        import uvicorn
        uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
    except ImportError:
        print("uvicorn not installed. Install with: pip install uvicorn")
        print("Or run with: python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload")