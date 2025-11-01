"""
SQL Parser module for analyzing and tokenizing SQL queries
Uses sqlparse library for comprehensive SQL parsing
"""

import sqlparse
from sqlparse.sql import Statement, IdentifierList, Identifier, Function, Where, Comparison
from sqlparse.tokens import Keyword, DML, Name, Operator
from typing import Dict, List, Any, Set, Optional, Tuple
import re


class SQLParser:
    """Parses SQL queries and extracts structural information"""
    
    def __init__(self):
        self.keywords_info = {
            'SELECT': 'Retrieves data from one or more tables',
            'FROM': 'Specifies the table(s) to query data from',
            'WHERE': 'Filters rows based on specified conditions',
            'JOIN': 'Combines rows from two or more tables',
            'INNER JOIN': 'Returns records that have matching values in both tables',
            'LEFT JOIN': 'Returns all records from the left table and matched records from the right',
            'RIGHT JOIN': 'Returns all records from the right table and matched records from the left',
            'GROUP BY': 'Groups rows that have the same values in specified columns',
            'HAVING': 'Filters groups based on specified conditions',
            'ORDER BY': 'Sorts the result set by one or more columns',
            'LIMIT': 'Limits the number of rows returned',
            'DISTINCT': 'Returns only unique rows',
            'COUNT': 'Returns the number of rows',
            'SUM': 'Returns the sum of numeric values',
            'AVG': 'Returns the average of numeric values',
            'MAX': 'Returns the maximum value',
            'MIN': 'Returns the minimum value',
            'COALESCE': 'Returns the first non-null value from a list',
            'CASE': 'Provides conditional logic in SQL queries',
            'INSERT': 'Adds new rows to a table',
            'UPDATE': 'Modifies existing rows in a table',
            'DELETE': 'Removes rows from a table',
            'UNION': 'Combines the results of two or more SELECT statements',
            'INTERSECT': 'Returns rows that exist in both result sets',
            'EXCEPT': 'Returns rows from the first query that are not in the second',
        }
    
    def parse_query(self, query: str) -> Dict[str, Any]:
        """Parse SQL query and extract comprehensive information"""
        try:
            # Parse the query
            parsed = sqlparse.parse(query)
            if not parsed:
                return self._empty_result("No valid SQL statements found")
            
            statement = parsed[0]
            
            # Extract basic information
            result = {
                'success': True,
                'query_type': self._get_query_type(statement),
                'tables': self._extract_tables(statement),
                'columns': self._extract_columns(statement),
                'keywords': self._extract_keywords(statement),
                'conditions': self._extract_conditions(statement),
                'joins': self._extract_joins(statement),
                'aggregations': self._extract_aggregations(statement),
                'functions': self._extract_functions(statement),
                'tokens': self._tokenize_query(query),
                'structure': self._analyze_structure(statement),
                'complexity': self._calculate_complexity(statement)
            }
            
            return result
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'query_type': 'UNKNOWN',
                'tables': [],
                'columns': [],
                'keywords': [],
                'conditions': [],
                'joins': [],
                'aggregations': [],
                'functions': [],
                'tokens': [],
                'structure': {},
                'complexity': 0
            }
    
    def _empty_result(self, error_msg: str) -> Dict[str, Any]:
        """Return empty parsing result with error"""
        return {
            'success': False,
            'error': error_msg,
            'query_type': 'UNKNOWN',
            'tables': [],
            'columns': [],
            'keywords': [],
            'conditions': [],
            'joins': [],
            'aggregations': [],
            'functions': [],
            'tokens': [],
            'structure': {},
            'complexity': 0
        }
    
    def _get_query_type(self, statement: Statement) -> str:
        """Extract the main query type (SELECT, INSERT, UPDATE, etc.)"""
        for token in statement.flatten():
            if token.ttype is DML:
                return token.value.upper()
        return 'UNKNOWN'
    
    def _extract_tables(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract table names and aliases from the query"""
        tables = []
        from_seen = False
        
        for token in statement.flatten():
            if token.ttype is Keyword and token.value.upper() == 'FROM':
                from_seen = True
            elif from_seen and token.ttype is Name:
                # Check if this is actually a table name (not a column)
                if not self._is_column_reference(token, statement):
                    tables.append({
                        'name': token.value,
                        'alias': None,
                        'position': token.token_first()
                    })
        
        # Also extract from JOIN clauses
        join_tables = self._extract_join_tables(statement)
        tables.extend(join_tables)
        
        return tables
    
    def _extract_columns(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract column names from SELECT clause"""
        columns = []
        select_seen = False
        from_seen = False
        
        for token in statement.flatten():
            if token.ttype is DML and token.value.upper() == 'SELECT':
                select_seen = True
            elif token.ttype is Keyword and token.value.upper() == 'FROM':
                from_seen = True
                select_seen = False
            elif select_seen and not from_seen and token.ttype is Name:
                # Extract column information
                column_info = {
                    'name': token.value,
                    'table': None,
                    'alias': None,
                    'position': token.token_first()
                }
                
                # Check for table prefix (table.column)
                if '.' in token.value:
                    parts = token.value.split('.')
                    if len(parts) == 2:
                        column_info['table'] = parts[0]
                        column_info['name'] = parts[1]
                
                columns.append(column_info)
        
        return columns
    
    def _extract_keywords(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract SQL keywords with their positions and descriptions"""
        keywords = []
        
        for token in statement.flatten():
            if token.ttype is Keyword or token.ttype is DML:
                keyword_upper = token.value.upper()
                keyword_info = {
                    'keyword': keyword_upper,
                    'position': token.token_first(),
                    'description': self.keywords_info.get(keyword_upper, 'SQL keyword'),
                    'category': self._get_keyword_category(keyword_upper)
                }
                keywords.append(keyword_info)
        
        return keywords
    
    def _extract_conditions(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract WHERE clause conditions"""
        conditions = []
        in_where = False
        current_condition = []
        
        for token in statement.flatten():
            if token.ttype is Keyword and token.value.upper() == 'WHERE':
                in_where = True
                continue
            elif token.ttype is Keyword and token.value.upper() in ['GROUP', 'ORDER', 'LIMIT', 'HAVING']:
                in_where = False
            elif in_where:
                if token.ttype is Operator.Comparison or token.value in ['=', '>', '<', '>=', '<=', '!=', '<>']:
                    if current_condition:
                        conditions.append({
                            'type': 'comparison',
                            'operator': token.value,
                            'left_operand': ' '.join(current_condition),
                            'position': token.token_first()
                        })
                        current_condition = []
                elif token.ttype is Name or token.ttype is None:
                    if token.value.strip():
                        current_condition.append(token.value)
        
        return conditions
    
    def _extract_joins(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract JOIN operations and their details"""
        joins = []
        tokens = list(statement.flatten())
        
        for i, token in enumerate(tokens):
            if token.ttype is Keyword and 'JOIN' in token.value.upper():
                join_info = {
                    'type': token.value.upper(),
                    'position': token.token_first(),
                    'table': None,
                    'condition': None
                }
                
                # Look for table name after JOIN
                for j in range(i + 1, min(i + 10, len(tokens))):
                    if tokens[j].ttype is Name:
                        join_info['table'] = tokens[j].value
                        break
                
                # Look for ON condition
                for j in range(i + 1, min(i + 20, len(tokens))):
                    if tokens[j].ttype is Keyword and tokens[j].value.upper() == 'ON':
                        condition_parts = []
                        for k in range(j + 1, min(j + 10, len(tokens))):
                            if tokens[k].ttype is Keyword:
                                break
                            if tokens[k].value.strip():
                                condition_parts.append(tokens[k].value)
                        join_info['condition'] = ' '.join(condition_parts)
                        break
                
                joins.append(join_info)
        
        return joins
    
    def _extract_aggregations(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract aggregation functions and GROUP BY clauses"""
        aggregations = []
        
        # Find aggregation functions
        for token in statement.flatten():
            if token.ttype is Name and token.value.upper() in ['COUNT', 'SUM', 'AVG', 'MAX', 'MIN']:
                aggregations.append({
                    'function': token.value.upper(),
                    'type': 'function',
                    'position': token.token_first()
                })
        
        # Find GROUP BY
        tokens = list(statement.flatten())
        for i, token in enumerate(tokens):
            if token.ttype is Keyword and token.value.upper() == 'GROUP':
                if i + 1 < len(tokens) and tokens[i + 1].value.upper() == 'BY':
                    group_columns = []
                    for j in range(i + 2, len(tokens)):
                        if tokens[j].ttype is Keyword:
                            break
                        if tokens[j].ttype is Name:
                            group_columns.append(tokens[j].value)
                    
                    aggregations.append({
                        'type': 'group_by',
                        'columns': group_columns,
                        'position': token.token_first()
                    })
        
        return aggregations
    
    def _extract_functions(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract SQL functions used in the query"""
        functions = []
        
        # Common SQL functions to look for
        sql_functions = [
            'COALESCE', 'CASE', 'CAST', 'CONVERT', 'SUBSTRING', 'CONCAT',
            'UPPER', 'LOWER', 'TRIM', 'LENGTH', 'ROUND', 'ABS', 'NOW',
            'DATE', 'YEAR', 'MONTH', 'DAY'
        ]
        
        for token in statement.flatten():
            if token.ttype is Name and token.value.upper() in sql_functions:
                functions.append({
                    'name': token.value.upper(),
                    'position': token.token_first(),
                    'description': self.keywords_info.get(token.value.upper(), 'SQL function')
                })
        
        return functions
    
    def _tokenize_query(self, query: str) -> List[Dict[str, Any]]:
        """Tokenize the query for syntax highlighting"""
        tokens = []
        parsed = sqlparse.parse(query)[0] if sqlparse.parse(query) else None
        
        if parsed:
            for token in parsed.flatten():
                if token.value.strip():
                    token_info = {
                        'value': token.value,
                        'type': str(token.ttype) if token.ttype else 'Unknown',
                        'is_keyword': token.ttype is Keyword or token.ttype is DML,
                        'is_name': token.ttype is Name,
                        'is_operator': token.ttype in [Operator.Comparison, Operator],
                        'position': token.token_first()
                    }
                    tokens.append(token_info)
        
        return tokens
    
    def _analyze_structure(self, statement: Statement) -> Dict[str, Any]:
        """Analyze query structure and complexity"""
        structure = {
            'has_subquery': self._has_subquery(statement),
            'has_joins': self._has_joins(statement),
            'has_aggregation': self._has_aggregation(statement),
            'has_window_functions': self._has_window_functions(statement),
            'clause_count': self._count_clauses(statement)
        }
        
        return structure
    
    def _calculate_complexity(self, statement: Statement) -> int:
        """Calculate query complexity score"""
        complexity = 0
        
        # Base complexity
        complexity += 1
        
        # Add complexity for different elements
        if self._has_joins(statement):
            complexity += 2
        if self._has_subquery(statement):
            complexity += 3
        if self._has_aggregation(statement):
            complexity += 2
        if self._has_window_functions(statement):
            complexity += 4
        
        # Add complexity for multiple tables
        tables = self._extract_tables(statement)
        complexity += len(tables)
        
        return complexity
    
    # Helper methods
    def _is_column_reference(self, token, statement: Statement) -> bool:
        """Check if a token is likely a column reference"""
        # Simple heuristic - could be improved
        return '.' in token.value
    
    def _extract_join_tables(self, statement: Statement) -> List[Dict[str, Any]]:
        """Extract tables from JOIN clauses"""
        tables = []
        tokens = list(statement.flatten())
        
        for i, token in enumerate(tokens):
            if token.ttype is Keyword and 'JOIN' in token.value.upper():
                # Look for table name after JOIN
                for j in range(i + 1, min(i + 5, len(tokens))):
                    if tokens[j].ttype is Name:
                        tables.append({
                            'name': tokens[j].value,
                            'alias': None,
                            'position': tokens[j].token_first(),
                            'join_type': token.value.upper()
                        })
                        break
        
        return tables
    
    def _get_keyword_category(self, keyword: str) -> str:
        """Categorize SQL keywords"""
        categories = {
            'DML': ['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
            'JOIN': ['JOIN', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN'],
            'FILTER': ['WHERE', 'HAVING'],
            'GROUP': ['GROUP BY', 'ORDER BY'],
            'FUNCTION': ['COUNT', 'SUM', 'AVG', 'MAX', 'MIN', 'COALESCE'],
            'LOGICAL': ['AND', 'OR', 'NOT', 'IN', 'EXISTS'],
            'COMPARISON': ['=', '>', '<', '>=', '<=', '!=', '<>']
        }
        
        for category, keywords in categories.items():
            if keyword in keywords:
                return category
        return category
        
        return 'OTHER'
    
    def analyze_query_for_highlighting(self, query: str) -> Dict[str, Any]:
        """
        Comprehensive query analysis using sqlparse for intelligent highlighting
        Returns structured data for table, column, row, and cell highlighting
        """
        result = {
            'highlighted_tables': set(),
            'highlighted_columns': {},  # table -> set of columns
            'highlighted_rows': {},     # table -> set of row identifiers
            'highlighted_cells': {},    # table -> {row_id: set of columns}
            'explanation': '',
            'query_type': 'UNKNOWN',
            'is_select_all': False,
            'has_where': False
        }
        
        try:
            if not query.strip():
                result['explanation'] = "Enter a SQL query to see highlighting"
                return result
                
            # Parse the query with sqlparse
            parsed = sqlparse.parse(query)
            if not parsed:
                result['explanation'] = "Unable to parse query"
                return result
                
            statement = parsed[0]
            
            # Extract query type
            result['query_type'] = self._get_query_type(statement)
            
            # Known database tables for validation
            known_tables = {'customers', 'products', 'orders'}
            
            # Analyze tokens to extract information
            tokens = list(statement.flatten())
            
            # Extract tables
            tables = self._extract_tables_from_tokens(tokens, known_tables)
            result['highlighted_tables'] = tables
            
            # For SELECT queries, analyze columns and conditions
            if result['query_type'] == 'SELECT':
                # Check if SELECT *
                result['is_select_all'] = self._is_select_all(tokens)
                
                # Extract columns
                if not result['is_select_all']:
                    columns = self._extract_columns_from_tokens(tokens, tables, known_tables)
                    result['highlighted_columns'] = columns
                
                # Extract WHERE conditions
                where_conditions = self._extract_where_conditions_from_tokens(tokens)
                result['has_where'] = bool(where_conditions)
                
                if where_conditions:
                    # Determine which rows to highlight based on WHERE conditions
                    result['highlighted_rows'] = self._determine_highlighted_rows(where_conditions, tables)
                    
                    # Determine specific cells (combination of columns and rows)
                    if not result['is_select_all'] and result['highlighted_columns']:
                        result['highlighted_cells'] = self._determine_highlighted_cells(
                            result['highlighted_columns'], 
                            result['highlighted_rows']
                        )
                else:
                    # If no WHERE clause, highlight all rows for selected tables
                    result['highlighted_rows'] = {table: {'all_rows': True} for table in tables}
            
            # Generate explanation
            result['explanation'] = self._generate_explanation(result)
            
            return result
            
        except Exception as e:
            result['explanation'] = f"Error analyzing query: {str(e)}"
            return result
    
    def _extract_tables_from_tokens(self, tokens, known_tables):
        """Extract table names from SQL tokens"""
        tables = set()
        in_from = False
        in_join = False
        
        for i, token in enumerate(tokens):
            if token.ttype is Keyword:
                keyword = token.value.upper()
                if keyword == 'FROM':
                    in_from = True
                elif keyword in ['JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL']:
                    in_join = True
                elif keyword in ['WHERE', 'GROUP', 'ORDER', 'HAVING', 'LIMIT']:
                    in_from = False
                    in_join = False
            elif token.ttype is Name and (in_from or in_join):
                table_name = token.value.lower()
                if table_name in known_tables:
                    tables.add(table_name)
                    in_from = False
                    in_join = False
        
        return tables
    
    def _is_select_all(self, tokens):
        """Check if query has SELECT *"""
        in_select = False
        for token in tokens:
            if token.ttype is DML and token.value.upper() == 'SELECT':
                in_select = True
            elif in_select and token.ttype is Keyword and token.value.upper() == 'FROM':
                break
            elif in_select and token.value.strip() == '*':
                return True
        return False
    
    def _extract_columns_from_tokens(self, tokens, tables, known_tables):
        """Extract column names from SELECT clause"""
        columns = {}
        in_select = False
        select_part = []
        
        for token in tokens:
            if token.ttype is DML and token.value.upper() == 'SELECT':
                in_select = True
            elif token.ttype is Keyword and token.value.upper() == 'FROM':
                in_select = False
                break
            elif in_select and token.value.strip():
                select_part.append(token.value)
        
        # Parse the select part
        select_text = ' '.join(select_part).strip()
        if select_text and select_text != '*':
            # Split by comma to get individual columns
            column_specs = [col.strip() for col in select_text.split(',')]
            
            for col_spec in column_specs:
                # Handle table.column format
                if '.' in col_spec:
                    parts = col_spec.split('.')
                    if len(parts) >= 2:
                        table_part = parts[0].strip().lower()
                        column_part = parts[1].split()[0].strip().lower()  # Remove aliases
                        
                        # Map table aliases to actual table names
                        actual_table = self._resolve_table_alias(table_part, tables)
                        if actual_table in known_tables:
                            if actual_table not in columns:
                                columns[actual_table] = set()
                            columns[actual_table].add(column_part)
                else:
                    # Unqualified column - associate with first table
                    column_name = col_spec.split()[0].strip().lower()
                    if column_name and tables:
                        first_table = next(iter(tables))
                        if first_table not in columns:
                            columns[first_table] = set()
                        columns[first_table].add(column_name)
        
        return columns
    
    def _extract_where_conditions_from_tokens(self, tokens):
        """Extract WHERE clause conditions with support for various operators"""
        conditions = {}
        in_where = False
        condition_tokens = []
        
        for token in tokens:
            if token.ttype is Keyword and token.value.upper() == 'WHERE':
                in_where = True
            elif in_where and token.ttype is Keyword and token.value.upper() in ['GROUP', 'ORDER', 'LIMIT', 'HAVING']:
                break
            elif in_where and token.value.strip():
                condition_tokens.append(token.value)
        
        # Parse conditions with various operators
        if condition_tokens:
            condition_text = ' '.join(condition_tokens).strip()
            import re
            
            # Match patterns: column operator value
            patterns = [
                (r'(\w+)\s*>\s*([^\s\)]+)', ' > '),  # Greater than
                (r'(\w+)\s*<\s*([^\s\)]+)', ' < '),  # Less than
                (r'(\w+)\s*>=\s*([^\s\)]+)', ' >= '),  # Greater than or equal
                (r'(\w+)\s*<=\s*([^\s\)]+)', ' <= '),  # Less than or equal
                (r'(\w+)\s*=\s*([^\s\)]+)', ' = '),   # Equal
                (r'(\w+)\s*!=\s*([^\s\)]+)', ' != '), # Not equal
                (r'(\w+)\s*<>\s*([^\s\)]+)', ' <> '), # Not equal (alternative)
                (r'(\w+)\s+LIKE\s+([^\s\)]+)', ' LIKE '), # LIKE
            ]
            
            for pattern, operator in patterns:
                matches = re.findall(pattern, condition_text, re.IGNORECASE)
                for column, value in matches:
                    # Clean up the value (remove quotes but preserve for strings)
                    clean_value = value.strip()
                    if clean_value.startswith("'") and clean_value.endswith("'"):
                        clean_value = clean_value[1:-1]  # Remove quotes for storage
                    elif clean_value.startswith('"') and clean_value.endswith('"'):
                        clean_value = clean_value[1:-1]  # Remove quotes for storage
                    
                    # Store condition as "column operator value" for easier parsing
                    condition_key = f"{column.lower()}{operator}{clean_value}"
                    conditions[condition_key] = True
        
        return conditions
    
    def _determine_highlighted_rows(self, where_conditions, tables):
        """Determine which rows should be highlighted based on WHERE conditions"""
        highlighted_rows = {}
        
        # For each table, determine which rows match the WHERE conditions
        for table in tables:
            if where_conditions:
                # Store the actual WHERE conditions for JavaScript evaluation
                table_conditions = {}
                for condition_key, condition_value in where_conditions.items():
                    # Parse conditions like "customer_id > 5", "city = 'New York'"
                    if ' > ' in condition_key:
                        column, value = condition_key.split(' > ')
                        table_conditions[f"{column.strip()} > {value.strip()}"] = True
                    elif ' < ' in condition_key:
                        column, value = condition_key.split(' < ')
                        table_conditions[f"{column.strip()} < {value.strip()}"] = True
                    elif ' = ' in condition_key:
                        column, value = condition_key.split(' = ')
                        table_conditions[f"{column.strip()} = {value.strip()}"] = True
                    elif ' LIKE ' in condition_key:
                        column, value = condition_key.split(' LIKE ')
                        table_conditions[f"{column.strip()} LIKE {value.strip()}"] = True
                    else:
                        # Simple column = value
                        table_conditions[f"{condition_key} = {condition_value}"] = True
                
                highlighted_rows[table] = table_conditions
        
        return highlighted_rows
    
    def _determine_highlighted_cells(self, highlighted_columns, highlighted_rows):
        """Determine specific cells that should be highlighted"""
        highlighted_cells = {}
        
        for table in highlighted_columns:
            if table in highlighted_rows:
                columns = highlighted_columns[table]
                rows = highlighted_rows[table]
                
                highlighted_cells[table] = {}
                for row_id in rows:
                    highlighted_cells[table][row_id] = columns.copy()
        
        return highlighted_cells
    
    def _resolve_table_alias(self, alias, tables):
        """Resolve table alias to actual table name"""
        # Simple mapping - in a real system, you'd track aliases from FROM clause
        alias_map = {
            'c': 'customers',
            'p': 'products', 
            'o': 'orders'
        }
        return alias_map.get(alias, alias)
    
    def _generate_explanation(self, result):
        """Generate human-readable explanation of the query"""
        explanations = []
        
        if result['query_type'] == 'SELECT':
            if result['is_select_all']:
                if len(result['highlighted_tables']) == 1:
                    table = next(iter(result['highlighted_tables']))
                    explanations.append(f"Selecting all columns from '{table}' table")
                else:
                    tables = ', '.join(result['highlighted_tables'])
                    explanations.append(f"Selecting all columns from tables: {tables}")
            else:
                # Specific columns
                for table, columns in result['highlighted_columns'].items():
                    col_list = ', '.join(columns)
                    explanations.append(f"Selecting columns '{col_list}' from '{table}' table")
            
            if result['has_where']:
                if result['highlighted_rows']:
                    explanations.append("Filtering specific rows based on WHERE conditions")
                    
                    # Show specific cell highlighting
                    if result['highlighted_cells']:
                        explanations.append("Highlighting specific cells where column and row conditions intersect")
        
        return '. '.join(explanations) if explanations else "Query analysis complete"
    
    def _has_subquery(self, statement: Statement) -> bool:
        """Check if query contains subqueries"""
        for token in statement.flatten():
            if str(token).strip().startswith('(') and 'SELECT' in str(token).upper():
                return True
        return False
    
    def _has_joins(self, statement: Statement) -> bool:
        """Check if query contains JOIN operations"""
        for token in statement.flatten():
            if token.ttype is Keyword and 'JOIN' in token.value.upper():
                return True
        return False
    
    def _has_aggregation(self, statement: Statement) -> bool:
        """Check if query contains aggregation functions"""
        agg_functions = ['COUNT', 'SUM', 'AVG', 'MAX', 'MIN', 'GROUP']
        for token in statement.flatten():
            if token.ttype is Keyword and token.value.upper() in agg_functions:
                return True
            if token.ttype is Name and token.value.upper() in agg_functions[:5]:
                return True
        return False
    
    def _has_window_functions(self, statement: Statement) -> bool:
        """Check if query contains window functions"""
        window_keywords = ['OVER', 'PARTITION', 'ROW_NUMBER', 'RANK', 'DENSE_RANK']
        for token in statement.flatten():
            if token.value.upper() in window_keywords:
                return True
        return False
    
    def _count_clauses(self, statement: Statement) -> int:
        """Count the number of major clauses in the query"""
        clauses = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY']
        count = 0
        
        query_upper = str(statement).upper()
        for clause in clauses:
            if clause in query_upper:
                count += 1
        
        return count