import sqlite3


def get_connection():
    connection = sqlite3.connect("inventory.db")
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def create_tables():
    connection = get_connection()
    cursor = connection.cursor()

    # Supplier table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS suppliers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            supplier_name TEXT NOT NULL,
            contact_person TEXT,
            phone TEXT,
            email TEXT,
            address TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Product table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_name TEXT NOT NULL,
            category TEXT NOT NULL,
            stock INTEGER NOT NULL,
            price REAL NOT NULL,
            expiry_date TEXT,
            supplier TEXT,
            lead_time INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            supplier_id INTEGER REFERENCES suppliers(id)
        )
    """)

    # Sales table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            sale_date TEXT NOT NULL,
            unit_price REAL NOT NULL DEFAULT 0,
            total_amount REAL NOT NULL DEFAULT 0,
            FOREIGN KEY (product_id) REFERENCES products(id)
        )
    """)

    # Purchase table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS purchases (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            supplier_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            purchase_price REAL NOT NULL DEFAULT 0,
            total_amount REAL NOT NULL DEFAULT 0,
            purchase_date TEXT NOT NULL,
            FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
        )
    """)

    # Check existing product columns
    product_columns = [
        row["name"]
        for row in cursor.execute("PRAGMA table_info(products)").fetchall()
    ]

    if "supplier_id" not in product_columns:
        cursor.execute("""
            ALTER TABLE products
            ADD COLUMN supplier_id INTEGER REFERENCES suppliers(id)
        """)

    # Check existing sales columns
    sales_columns = [
        row["name"]
        for row in cursor.execute("PRAGMA table_info(sales)").fetchall()
    ]

    if "unit_price" not in sales_columns:
        cursor.execute("""
            ALTER TABLE sales
            ADD COLUMN unit_price REAL NOT NULL DEFAULT 0
        """)

    if "total_amount" not in sales_columns:
        cursor.execute("""
            ALTER TABLE sales
            ADD COLUMN total_amount REAL NOT NULL DEFAULT 0
        """)

    connection.commit()
    connection.close()

    print("Database tables updated successfully!")
    print("Supplier Management and Purchase Management database is ready!")


if __name__ == "__main__":
    create_tables()