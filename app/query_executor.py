"""
Query Executor module for executing SQL queries and handling results
"""

from typing import Dict, List, Any, Optional
from app.database import DatabaseManager


class QueryExecutor:
    """Handles SQL query execution and result processing"""
    
    def __init__(self, db_manager: DatabaseManager):
        self.db_manager = db_manager
        
    def execute_query(self, query: str) -> Dict[str, Any]:
        """Execute SQL query and return formatted results"""
        try:
            # Execute the query
            results = self.db_manager.execute_query(query)
            
            # Get metadata about the results
            metadata = self._analyze_results(results, query)
            
            return {
                'success': True,
                'rows': results,  # Changed from 'data' to 'rows' to match frontend expectation
                'data': results,  # Keep 'data' for backward compatibility
                'metadata': metadata,
                'row_count': len(results),
                'column_count': len(results[0]) if results else 0
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'rows': [],
                'data': [],
                'metadata': {},
                'row_count': 0,
                'column_count': 0
            }
    
    def validate_query(self, query: str) -> bool:
        """Validate query syntax without executing it"""
        return self.db_manager.validate_query_syntax(query)
    
    def get_execution_plan(self, query: str) -> Optional[List[Dict[str, Any]]]:
        """Get query execution plan"""
        try:
            return self.db_manager.get_execution_plan(query)
        except Exception:
            return None
    
    def get_affected_tables(self, query: str) -> List[str]:
        """Determine which tables are affected by the query"""
        # This is a simplified implementation
        # In a more sophisticated version, this would parse the query
        query_upper = query.upper()
        tables = []
        
        # Check for table names in the query
        schema_info = self.db_manager.get_schema_info()
        for table_name in schema_info.keys():
            if table_name.upper() in query_upper:
                tables.append(table_name)
        
        return tables
    
    def get_query_type_info(self, query: str) -> Dict[str, Any]:
        """Get information about the type of query"""
        query_upper = query.strip().upper()
        
        if query_upper.startswith('SELECT'):
            return {
                'type': 'SELECT',
                'is_read_only': True,
                'affects_data': False,
                'description': 'Retrieves data from the database'
            }
        elif query_upper.startswith('INSERT'):
            return {
                'type': 'INSERT',
                'is_read_only': False,
                'affects_data': True,
                'description': 'Adds new data to the database'
            }
        elif query_upper.startswith('UPDATE'):
            return {
                'type': 'UPDATE',
                'is_read_only': False,
                'affects_data': True,
                'description': 'Modifies existing data in the database'
            }
        elif query_upper.startswith('DELETE'):
            return {
                'type': 'DELETE',
                'is_read_only': False,
                'affects_data': True,
                'description': 'Removes data from the database'
            }
        else:
            return {
                'type': 'UNKNOWN',
                'is_read_only': None,
                'affects_data': None,
                'description': 'Unknown query type'
            }
    
    def _analyze_results(self, results: List[Dict[str, Any]], query: str) -> Dict[str, Any]:
        """Analyze query results and provide metadata"""
        if not results:
            return {
                'empty_result': True,
                'columns': [],
                'data_types': {},
                'statistics': {}
            }
        
        # Get column information
        columns = list(results[0].keys()) if results else []
        
        # Analyze data types and basic statistics
        data_types = {}
        statistics = {}
        
        for column in columns:
            values = [row[column] for row in results if row[column] is not None]
            
            if values:
                # Determine data type
                first_value = values[0]
                if isinstance(first_value, int):
                    data_types[column] = 'integer'
                elif isinstance(first_value, float):
                    data_types[column] = 'float'
                elif isinstance(first_value, str):
                    data_types[column] = 'text'
                else:
                    data_types[column] = 'unknown'
                
                # Basic statistics for numeric columns
                if data_types[column] in ['integer', 'float']:
                    try:
                        numeric_values = [float(v) for v in values if v is not None]
                        if numeric_values:
                            statistics[column] = {
                                'min': min(numeric_values),
                                'max': max(numeric_values),
                                'avg': sum(numeric_values) / len(numeric_values),
                                'count': len(numeric_values)
                            }
                    except (ValueError, TypeError):
                        pass
        
        return {
            'empty_result': False,
            'columns': columns,
            'data_types': data_types,
            'statistics': statistics,
            'query_type': self.get_query_type_info(query)
        }