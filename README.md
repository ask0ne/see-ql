# SQL Visualizer

An interactive SQL query visualizer web application built with FastAPI, Jinja2, and Tailwind CSS. This tool helps users learn and debug SQL by providing real-time visual feedback on query structure, execution, and results.

## Features

### 🎯 Core Functionality
- **Interactive SQL Editor** with syntax highlighting and real-time analysis
- **Schema Explorer** with clickable tables and columns
- **Query Parsing** using sqlparse to identify keywords, tables, and clauses
- **Visual Highlighting** of relevant schema elements based on query analysis
- **Query Execution** against demo SQLite database with comprehensive results display
- **Execution Plan Analysis** using SQLite's EXPLAIN QUERY PLAN

### 🎨 User Interface
- **Responsive Design** using Tailwind CSS
- **Real-time Query Validation** with syntax error reporting
- **Interactive Tooltips** for SQL keywords and functions
- **Dynamic Highlighting** of tables, columns, and rows
- **Sample Queries** for quick learning and testing
- **Loading States** and error handling

### 📊 Database & Demo Data
- **In-memory SQLite** database with three demo tables:
  - `customers` (10 rows) - Customer information with demographics
  - `products` (10 rows) - Product catalog with categories and pricing
  - `orders` (12 rows) - Order transactions linking customers and products
- **Rich Sample Data** covering various SQL scenarios (JOINs, aggregations, filtering)

### 🔍 Query Analysis
- **Keyword Recognition** with explanations and categorization
- **Table and Column Identification** from SELECT, FROM, and JOIN clauses
- **Condition Extraction** from WHERE and HAVING clauses
- **JOIN Analysis** with type detection and condition parsing
- **Aggregation Detection** (COUNT, SUM, AVG, etc.)
- **Query Complexity Scoring** based on structural elements

## Project Structure

```
see-ql/
├── main.py                 # FastAPI application entry point
├── requirements.txt        # Python dependencies
├── app/
│   ├── __init__.py
│   ├── database.py         # Database management and sample data
│   ├── sql_parser.py       # SQL parsing using sqlparse
│   └── query_executor.py   # Query execution and result processing
├── templates/
│   └── index.html          # Main HTML template with Jinja2
├── static/
│   ├── css/
│   │   └── enhancements.css # Additional CSS styling
│   └── js/
│       └── main.js         # Frontend JavaScript functionality
└── README.md
```

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd see-ql
```

### 2. Create Virtual Environment (Recommended)
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the Application
```bash
python main.py
```

The application will start on `http://localhost:8000`

## Usage Guide

### Getting Started
1. Open your web browser and navigate to `http://localhost:8000`
2. Explore the schema on the left sidebar - click tables to expand column lists
3. Try the sample queries or write your own SQL in the editor
4. Use **Ctrl+Enter** to execute queries quickly

### Sample Queries to Try

#### Basic SELECT
```sql
SELECT * FROM customers;
```

#### JOIN Operations
```sql
SELECT c.first_name, c.last_name, o.order_date 
FROM customers c 
JOIN orders o ON c.customer_id = o.customer_id;
```

#### Aggregations
```sql
SELECT country, COUNT(*) as customer_count 
FROM customers 
GROUP BY country 
ORDER BY customer_count DESC;
```

#### Complex Query with Multiple JOINs
```sql
SELECT 
    p.product_name, 
    SUM(o.quantity * o.unit_price) as total_revenue,
    COUNT(o.order_id) as order_count
FROM products p 
JOIN orders o ON p.product_id = o.product_id 
JOIN customers c ON o.customer_id = c.customer_id
WHERE c.is_premium = 1
GROUP BY p.product_id, p.product_name 
ORDER BY total_revenue DESC;
```

### Interactive Features

#### Schema Explorer
- **Click table names** to expand/collapse column lists
- **Click column names** to insert them into the query editor
- **View data types** and constraints (PRIMARY KEY, NOT NULL, Foreign Keys)
- **See row counts** for each table

#### Query Analysis
- **Real-time parsing** as you type (with 500ms debounce)
- **Keyword highlighting** in the analysis panel
- **Table and column identification** with visual highlighting
- **Query complexity scoring** (1-10 scale)
- **Execution plan display** (when available)

#### Visual Feedback
- **Golden highlighting** for tables referenced in the query
- **Blue highlighting** for columns used in SELECT clauses
- **Green highlighting** for rows matching WHERE conditions
- **Interactive tooltips** explaining SQL keywords and functions

## API Endpoints

### GET `/`
Main application interface

### POST `/api/execute-query`
Execute SQL query and return results with parsing information
- **Body**: `query` (form data)
- **Returns**: JSON with execution results, parsing data, and execution plan

### POST `/api/validate-query`
Validate SQL syntax without execution
- **Body**: `query` (form data)
- **Returns**: JSON with validation status and parsing information

### GET `/api/schema`
Get database schema information
- **Returns**: JSON with table structures, columns, and relationships

### GET `/api/table-data/{table_name}`
Get data from specific table
- **Parameters**: `limit` (optional, default 100)
- **Returns**: JSON with table data

## Technical Architecture

### Backend (FastAPI)
- **FastAPI Framework** for REST API and web serving
- **SQLite** in-memory database for demo data
- **sqlparse** library for SQL parsing and tokenization
- **Jinja2** templating for server-side rendering

### Frontend (Vanilla JavaScript + Tailwind CSS)
- **ES6 Classes** for organized JavaScript architecture
- **Fetch API** for AJAX communication
- **Tailwind CSS** for responsive, utility-first styling
- **Real-time Analysis** with debounced input handling

### Database Schema
```sql
-- Customers table (10 rows)
CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    registration_date DATE NOT NULL,
    is_premium BOOLEAN DEFAULT 0
);

-- Products table (10 rows)
CREATE TABLE products (
    product_id INTEGER PRIMARY KEY,
    product_name TEXT NOT NULL,
    category TEXT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    stock_quantity INTEGER NOT NULL,
    supplier TEXT NOT NULL,
    created_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT 1
);

-- Orders table (12 rows)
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
);
```

## Supported SQL Features

### ✅ Fully Supported
- **SELECT** statements with column selection
- **FROM** clause with single and multiple tables
- **JOIN** operations (INNER, LEFT, RIGHT, FULL)
- **WHERE** conditions with comparison operators
- **GROUP BY** and **HAVING** clauses
- **ORDER BY** with ASC/DESC
- **LIMIT** for result pagination
- **Aggregate functions** (COUNT, SUM, AVG, MIN, MAX)
- **Common functions** (COALESCE, CASE, etc.)

### ⚠️ Partially Supported
- **Subqueries** (parsing only, limited execution)
- **Window functions** (basic detection)
- **Complex expressions** in SELECT clauses

### ❌ Not Supported (SQLite Limitations)
- **CROSSTAB** (PostgreSQL-specific)
- **PARTITION BY** (limited SQLite support)
- **Advanced analytical functions**
- **Recursive CTEs** (basic CTE support only)

## Development

### Adding New Features
1. **Backend**: Extend classes in `app/` directory
2. **Frontend**: Add methods to `SQLVisualizer` class in `main.js`
3. **UI**: Update `index.html` template and CSS as needed

### Extending SQL Parsing
- Modify `SQLParser` class in `app/sql_parser.py`
- Add new keyword descriptions to `keywords_info` dictionary
- Implement additional extraction methods for new SQL constructs

### Database Extensions
- Add tables in `DatabaseManager.setup_database()` method
- Update schema introspection methods as needed
- Modify sample data to cover new scenarios

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is open source and available under the [MIT License](LICENSE).

## Future Enhancements

- [ ] **Advanced Syntax Highlighting** with CodeMirror or Monaco Editor
- [ ] **Query History** and saved queries functionality
- [ ] **Export Results** to CSV/JSON formats
- [ ] **Multiple Database Support** (PostgreSQL, MySQL)
- [ ] **Advanced Visualization** with D3.js for execution plans
- [ ] **Collaborative Features** with real-time sharing
- [ ] **Performance Metrics** and optimization suggestions
- [ ] **Custom Dataset Upload** functionality