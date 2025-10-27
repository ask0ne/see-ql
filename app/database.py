"""
Database management module for SQL Visualizer
Handles SQLite in-memory database setup and operations
"""

import sqlite3
import json
from typing import Dict, List, Any, Optional


class DatabaseManager:
    """Manages SQLite database operations and schema"""
    
    def __init__(self):
        # Use in-memory database for demo purposes
        self.connection = sqlite3.connect(':memory:', check_same_thread=False)
        self.connection.row_factory = sqlite3.Row  # Enable column access by name
        
    def setup_database(self):
        """Create tables and populate with sample data"""
        cursor = self.connection.cursor()
        
        # Create customers table
        cursor.execute('''
            CREATE TABLE customers (
                customer_id INTEGER PRIMARY KEY,
                first_name TEXT NOT NULL,
                last_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                city TEXT NOT NULL,
                country TEXT NOT NULL,
                registration_date DATE NOT NULL,
                is_premium BOOLEAN DEFAULT 0
            )
        ''')
        
        # Create products table
        cursor.execute('''
            CREATE TABLE products (
                product_id INTEGER PRIMARY KEY,
                product_name TEXT NOT NULL,
                category TEXT NOT NULL,
                price DECIMAL(10,2) NOT NULL,
                stock_quantity INTEGER NOT NULL,
                supplier TEXT NOT NULL,
                created_date DATE NOT NULL,
                is_active BOOLEAN DEFAULT 1
            )
        ''')
        
        # Create orders table
        cursor.execute('''
            CREATE TABLE orders (
                order_id INTEGER PRIMARY KEY,
                customer_id INTEGER NOT NULL,
                product_id INTEGER NOT NULL,
                quantity INTEGER NOT NULL,
                unit_price DECIMAL(10,2) NOT NULL,
                order_date DATE NOT NULL,
                status TEXT NOT NULL,
                shipping_cost DECIMAL(8,2) DEFAULT 0,
                FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
                FOREIGN KEY (product_id) REFERENCES products(product_id)
            )
        ''')
        
        # Insert sample customers
        customers_data = [
            (1, 'John', 'Smith', 'john.smith@email.com', 'New York', 'USA', '2023-01-15', 1),
            (2, 'Sarah', 'Johnson', 'sarah.j@email.com', 'London', 'UK', '2023-02-20', 0),
            (3, 'Miguel', 'Rodriguez', 'miguel.r@email.com', 'Madrid', 'Spain', '2023-01-30', 1),
            (4, 'Anna', 'Mueller', 'anna.m@email.com', 'Berlin', 'Germany', '2023-03-10', 0),
            (5, 'David', 'Chen', 'david.chen@email.com', 'Toronto', 'Canada', '2023-02-05', 1),
            (6, 'Emma', 'Wilson', 'emma.w@email.com', 'Sydney', 'Australia', '2023-01-25', 0),
            (7, 'Pierre', 'Dubois', 'pierre.d@email.com', 'Paris', 'France', '2023-03-15', 1),
            (8, 'Lisa', 'Anderson', 'lisa.a@email.com', 'Stockholm', 'Sweden', '2023-02-12', 0),
            (9, 'Carlos', 'Santos', 'carlos.s@email.com', 'Rio de Janeiro', 'Brazil', '2023-01-18', 1),
            (10, 'Yuki', 'Tanaka', 'yuki.t@email.com', 'Tokyo', 'Japan', '2023-03-08', 0)
        ]
        
        cursor.executemany('''
            INSERT INTO customers 
            (customer_id, first_name, last_name, email, city, country, registration_date, is_premium)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', customers_data)
        
        # Insert sample products
        products_data = [
            (1, 'Wireless Headphones', 'Electronics', 99.99, 50, 'AudioTech Inc', '2023-01-10', 1),
            (2, 'Coffee Mug', 'Home & Kitchen', 12.50, 200, 'Kitchen Co', '2023-01-12', 1),
            (3, 'Running Shoes', 'Sports', 89.95, 75, 'SportGear Ltd', '2023-01-15', 1),
            (4, 'Notebook Set', 'Office Supplies', 15.99, 120, 'Paper Plus', '2023-01-20', 1),
            (5, 'Smartphone Case', 'Electronics', 24.99, 300, 'TechProtect', '2023-01-25', 1),
            (6, 'Yoga Mat', 'Sports', 35.00, 45, 'FitLife', '2023-02-01', 1),
            (7, 'LED Desk Lamp', 'Home & Kitchen', 42.99, 80, 'BrightHome', '2023-02-05', 1),
            (8, 'Protein Powder', 'Health', 49.99, 60, 'NutriMax', '2023-02-10', 1),
            (9, 'Board Game', 'Toys & Games', 29.95, 25, 'FunTime Games', '2023-02-15', 1),
            (10, 'Bluetooth Speaker', 'Electronics', 79.99, 40, 'SoundWave', '2023-02-20', 1)
        ]
        
        cursor.executemany('''
            INSERT INTO products 
            (product_id, product_name, category, price, stock_quantity, supplier, created_date, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', products_data)
        
        # Insert sample orders
        orders_data = [
            (1, 1, 1, 1, 99.99, '2023-03-20', 'Shipped', 9.99),
            (2, 2, 3, 2, 89.95, '2023-03-21', 'Processing', 15.00),
            (3, 3, 2, 4, 12.50, '2023-03-22', 'Delivered', 5.99),
            (4, 1, 5, 1, 24.99, '2023-03-23', 'Delivered', 3.99),
            (5, 4, 7, 1, 42.99, '2023-03-24', 'Shipped', 8.50),
            (6, 5, 8, 2, 49.99, '2023-03-25', 'Processing', 12.00),
            (7, 6, 4, 3, 15.99, '2023-03-26', 'Cancelled', 0.00),
            (8, 7, 10, 1, 79.99, '2023-03-27', 'Delivered', 7.99),
            (9, 8, 6, 1, 35.00, '2023-03-28', 'Shipped', 6.50),
            (10, 9, 9, 2, 29.95, '2023-03-29', 'Processing', 10.00),
            (11, 2, 1, 1, 99.99, '2023-03-30', 'Delivered', 9.99),
            (12, 10, 2, 6, 12.50, '2023-03-31', 'Shipped', 8.99)
        ]
        
        cursor.executemany('''
            INSERT INTO orders 
            (order_id, customer_id, product_id, quantity, unit_price, order_date, status, shipping_cost)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', orders_data)
        
        self.connection.commit()
        
    def get_schema_info(self) -> Dict[str, Any]:
        """Get comprehensive schema information for all tables"""
        cursor = self.connection.cursor()
        
        # Get all table names
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [row[0] for row in cursor.fetchall()]
        
        schema_info = {}
        
        for table in tables:
            # Get column information
            cursor.execute(f"PRAGMA table_info({table})")
            columns = []
            for row in cursor.fetchall():
                columns.append({
                    'name': row[1],
                    'type': row[2],
                    'not_null': bool(row[3]),
                    'default_value': row[4],
                    'primary_key': bool(row[5])
                })
            
            # Get foreign key information
            cursor.execute(f"PRAGMA foreign_key_list({table})")
            foreign_keys = []
            for row in cursor.fetchall():
                foreign_keys.append({
                    'column': row[3],
                    'references_table': row[2],
                    'references_column': row[4]
                })
            
            # Get row count
            cursor.execute(f"SELECT COUNT(*) FROM {table}")
            row_count = cursor.fetchone()[0]
            
            schema_info[table] = {
                'columns': columns,
                'foreign_keys': foreign_keys,
                'row_count': row_count
            }
        
        return schema_info
    
    def get_table_data(self, table_name: str, limit: int = 100) -> List[Dict[str, Any]]:
        """Get data from a specific table"""
        cursor = self.connection.cursor()
        
        # Validate table name to prevent SQL injection
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name=?", (table_name,))
        if not cursor.fetchone():
            raise ValueError(f"Table '{table_name}' does not exist")
        
        cursor.execute(f"SELECT * FROM {table_name} LIMIT ?", (limit,))
        columns = [description[0] for description in cursor.description]
        
        rows = []
        for row in cursor.fetchall():
            row_dict = {}
            for i, value in enumerate(row):
                row_dict[columns[i]] = value
            rows.append(row_dict)
        
        return rows
    
    def execute_query(self, query: str) -> List[Dict[str, Any]]:
        """Execute a SQL query and return results"""
        cursor = self.connection.cursor()
        cursor.execute(query)
        
        # Get column names
        columns = [description[0] for description in cursor.description] if cursor.description else []
        
        # Fetch all results
        rows = []
        for row in cursor.fetchall():
            row_dict = {}
            for i, value in enumerate(row):
                row_dict[columns[i]] = value
            rows.append(row_dict)
        
        return rows
    
    def get_execution_plan(self, query: str) -> Optional[List[Dict[str, Any]]]:
        """Get query execution plan using EXPLAIN QUERY PLAN"""
        try:
            cursor = self.connection.cursor()
            explain_query = f"EXPLAIN QUERY PLAN {query}"
            cursor.execute(explain_query)
            
            columns = [description[0] for description in cursor.description]
            plan_steps = []
            
            for row in cursor.fetchall():
                step = {}
                for i, value in enumerate(row):
                    step[columns[i]] = value
                plan_steps.append(step)
            
            return plan_steps
        except Exception:
            return None
    
    def validate_query_syntax(self, query: str) -> bool:
        """Validate query syntax without executing it"""
        try:
            cursor = self.connection.cursor()
            # Use EXPLAIN to validate syntax without executing
            cursor.execute(f"EXPLAIN {query}")
            return True
        except Exception:
            return False