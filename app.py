from flask import Flask, jsonify, request
from flask_cors import CORS
import joblib
import os
import math
import pandas as pd

from datetime import datetime, date, timedelta
from database import get_connection

app = Flask(__name__)
CORS(app)

# ================= MACHINE LEARNING MODELS =================

MODEL_FOLDER = "models"

demand_model = joblib.load(
    os.path.join(MODEL_FOLDER, "demand_model.pkl")
)

decision_model = joblib.load(
    os.path.join(MODEL_FOLDER, "decision_tree.pkl")
)

forest_model = joblib.load(
    os.path.join(MODEL_FOLDER, "random_forest_demand_model.pkl")
)


# ================= HOME AND MODEL APIs =================

@app.route("/")
def home():
    return jsonify({
        "message": "Smart Inventory Management API is running!",
        "status": "success"
    })


@app.route("/api/models")
def model_status():
    return jsonify({
        "demand_model": "Loaded",
        "decision_tree": "Loaded",
        "random_forest": "Loaded"
    })


# ================= PRODUCT MANAGEMENT =================

@app.route("/api/products", methods=["GET"])
def get_products():
    connection = get_connection()

    products = connection.execute(
        "SELECT * FROM products ORDER BY id DESC"
    ).fetchall()

    connection.close()

    return jsonify([dict(product) for product in products])


@app.route("/api/products", methods=["POST"])
def add_product():
    data = request.get_json(silent=True) or {}

    required = ["product_name", "category", "stock", "price"]

    for field in required:
        if field not in data or data[field] == "":
            return jsonify({"error": f"{field} is required"}), 400

    try:
        stock = int(data["stock"])
        price = float(data["price"])
        lead_time = int(data.get("lead_time", 1))

        if stock < 0 or price < 0 or lead_time < 0:
            return jsonify({
                "error": "Stock, price and lead time cannot be negative"
            }), 400

        connection = get_connection()

        cursor = connection.execute("""
            INSERT INTO products
            (product_name, category, stock, price,
             expiry_date, supplier, lead_time)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            data["product_name"],
            data["category"],
            stock,
            price,
            data.get("expiry_date") or None,
            data.get("supplier"),
            lead_time
        ))

        connection.commit()
        product_id = cursor.lastrowid
        connection.close()

        return jsonify({
            "message": "Product added successfully!",
            "product_id": product_id
        }), 201

    except (ValueError, TypeError):
        return jsonify({
            "error": "Stock, price and lead time must be valid numbers"
        }), 400


@app.route("/api/products/<int:product_id>", methods=["PUT"])
def update_product(product_id):
    data = request.get_json(silent=True) or {}

    required = ["product_name", "category", "stock", "price"]

    for field in required:
        if field not in data or data[field] == "":
            return jsonify({"error": f"{field} is required"}), 400

    try:
        stock = int(data["stock"])
        price = float(data["price"])
        lead_time = int(data.get("lead_time", 1))

        if stock < 0 or price < 0 or lead_time < 0:
            return jsonify({"error": "Values cannot be negative"}), 400

        connection = get_connection()

        cursor = connection.execute("""
            UPDATE products
            SET product_name = ?, category = ?, stock = ?,
                price = ?, expiry_date = ?, supplier = ?,
                lead_time = ?
            WHERE id = ?
        """, (
            data["product_name"],
            data["category"],
            stock,
            price,
            data.get("expiry_date") or None,
            data.get("supplier"),
            lead_time,
            product_id
        ))

        connection.commit()
        updated = cursor.rowcount
        connection.close()

        if updated == 0:
            return jsonify({"error": "Product not found"}), 404

        return jsonify({"message": "Product updated successfully!"})

    except (ValueError, TypeError):
        return jsonify({
            "error": "Please enter valid numeric values"
        }), 400


@app.route("/api/products/<int:product_id>", methods=["DELETE"])
def delete_product(product_id):
    connection = get_connection()

    try:
        cursor = connection.execute(
            "DELETE FROM products WHERE id = ?",
            (product_id,)
        )

        connection.commit()
        deleted = cursor.rowcount

        if deleted == 0:
            return jsonify({"error": "Product not found"}), 404

        return jsonify({"message": "Product deleted successfully!"})

    except Exception:
        connection.rollback()
        return jsonify({
            "error": "This product may be linked to existing sales or purchases."
        }), 400

    finally:
        connection.close()


# ================= AI DEMAND PREDICTION =================

@app.route("/api/predict", methods=["POST"])
def predict_demand():
    data = request.get_json(silent=True) or {}
    product_id = data.get("product_id")

    if product_id is None:
        return jsonify({"error": "Please select a product"}), 400

    connection = get_connection()

    product = connection.execute(
        "SELECT * FROM products WHERE id = ?",
        (product_id,)
    ).fetchone()

    connection.close()

    if product is None:
        return jsonify({"error": "Product not found"}), 404

    product = dict(product)

    stock = float(product["stock"])
    price = float(product["price"])
    lead_time = float(product.get("lead_time") or 1)

    if product.get("expiry_date"):
        try:
            expiry_date = date.fromisoformat(product["expiry_date"])
            days_to_expiry = max(
                0, (expiry_date - date.today()).days
            )
        except ValueError:
            return jsonify({"error": "Invalid product expiry date"}), 400
    else:
        days_to_expiry = data.get("Days_To_Expiry")

    required_fields = [
        "Sales_Day1", "Sales_Day2", "Sales_Day3",
        "Sales_Day4", "Sales_Day5", "Sales_Day6",
        "Sales_Day7", "Festival"
    ]

    missing = [
        field for field in required_fields
        if field not in data or data[field] == ""
    ]

    if days_to_expiry is None or days_to_expiry == "":
        missing.append("Days_To_Expiry")

    if missing:
        return jsonify({
            "error": "Missing input fields",
            "fields": missing
        }), 400

    features = [
        "Stock", "Price",
        "Sales_Day1", "Sales_Day2", "Sales_Day3",
        "Sales_Day4", "Sales_Day5", "Sales_Day6",
        "Sales_Day7", "Days_To_Expiry", "Festival",
        "Lead_Time"
    ]

    try:
        values = [
            stock,
            price,
            float(data["Sales_Day1"]),
            float(data["Sales_Day2"]),
            float(data["Sales_Day3"]),
            float(data["Sales_Day4"]),
            float(data["Sales_Day5"]),
            float(data["Sales_Day6"]),
            float(data["Sales_Day7"]),
            float(days_to_expiry),
            float(data["Festival"]),
            lead_time
        ]

        if any(value < 0 for value in values):
            return jsonify({"error": "Input values cannot be negative"}), 400

        if float(data["Festival"]) not in [0, 1]:
            return jsonify({"error": "Festival must be 0 or 1"}), 400

        input_data = pd.DataFrame([values], columns=features)

        linear_demand = max(
            0, float(demand_model.predict(input_data)[0])
        )

        forest_demand = max(
            0, float(forest_model.predict(input_data)[0])
        )

        decision_action = str(
            decision_model.predict(input_data)[0]
        )

        predicted_demand = round(
            (linear_demand + forest_demand) / 2, 2
        )

        required_stock = math.ceil(predicted_demand * lead_time)

        recommended_quantity = max(
            0, required_stock - int(stock)
        )

        return jsonify({
            "product_id": product["id"],
            "product_name": product["product_name"],
            "algorithm_results": {
                "linear_regression": {
                    "algorithm": "Linear Regression",
                    "predicted_demand": round(linear_demand, 2)
                },
                "random_forest": {
                    "algorithm": "Random Forest",
                    "predicted_demand": round(forest_demand, 2)
                },
                "decision_tree": {
                    "algorithm": "Decision Tree",
                    "recommendation": decision_action
                }
            },
            "predicted_demand": predicted_demand,
            "recommended_quantity": recommended_quantity,
            "decision_tree_action": decision_action,
            "current_stock": int(stock),
            "lead_time": int(lead_time),
            "status": "Prediction successful"
        })

    except (ValueError, TypeError, KeyError):
        return jsonify({
            "error": "Please provide valid prediction inputs"
        }), 400


# ================= DASHBOARD =================

@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    connection = get_connection()

    try:
        products = connection.execute(
            "SELECT * FROM products"
        ).fetchall()

        # Get sales from the last 7 days
        today = date.today()
        start_date = today - timedelta(days=6)

        sales = connection.execute("""
            SELECT
                date(sale_date) AS sale_day,
                SUM(quantity) AS total_quantity,
                SUM(total_amount) AS total_sales
            FROM sales
            WHERE date(sale_date) BETWEEN ? AND ?
            GROUP BY date(sale_date)
            ORDER BY sale_day ASC
        """, (
            start_date.isoformat(),
            today.isoformat()
        )).fetchall()

        products = [dict(product) for product in products]

        total_products = len(products)

        total_stock = sum(
            int(product.get("stock") or 0)
            for product in products
        )

        inventory_value = sum(
            float(product.get("stock") or 0) *
            float(product.get("price") or 0)
            for product in products
        )

        low_stock_products = sum(
            1 for product in products
            if int(product.get("stock") or 0) <= 10
        )

        expiring_products = 0

        for product in products:
            expiry_date = product.get("expiry_date")

            if expiry_date:
                try:
                    days = (
                        date.fromisoformat(expiry_date) - today
                    ).days

                    if 0 <= days <= 30:
                        expiring_products += 1

                except ValueError:
                    pass

        weekly_sales = []

        # Include all seven days, even days without sales
        sales_by_date = {
            row["sale_day"]: dict(row)
            for row in sales
        }

        for i in range(7):
            current_day = start_date + timedelta(days=i)
            day_key = current_day.isoformat()

            sale = sales_by_date.get(day_key, {})

            weekly_sales.append({
                "date": day_key,
                "day": current_day.strftime("%a"),
                "total_quantity": int(
                    sale.get("total_quantity") or 0
                ),
                "total_sales": round(
                    float(sale.get("total_sales") or 0), 2
                )
            })

        return jsonify({
            "total_products": total_products,
            "total_stock": total_stock,
            "inventory_value": round(inventory_value, 2),
            "low_stock_products": low_stock_products,
            "expiring_products": expiring_products,
            "weekly_sales": weekly_sales
        })

    finally:
        connection.close()

# ================= SALES MANAGEMENT =================

@app.route("/api/sales", methods=["POST"])
def record_sale():
    data = request.get_json(silent=True) or {}
    connection = None

    try:
        product_id = int(data.get("product_id"))
        raw_quantity = data.get("quantity")

        if isinstance(raw_quantity, bool):
            raise ValueError

        quantity = int(raw_quantity)

        if str(raw_quantity).strip() != str(quantity):
            raise ValueError

        if product_id <= 0 or quantity <= 0:
            return jsonify({
                "error": "Select a product and enter a valid quantity"
            }), 400

        connection = get_connection()

        product = connection.execute(
            "SELECT * FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

        if product is None:
            return jsonify({"error": "Product not found"}), 404

        if quantity > int(product["stock"]):
            return jsonify({"error": "Not enough stock available"}), 400

        unit_price = float(product["price"])
        total_amount = round(unit_price * quantity, 2)
        sale_date = datetime.now().isoformat(timespec="seconds")

        connection.execute(
            "UPDATE products SET stock = stock - ? WHERE id = ?",
            (quantity, product_id)
        )

        connection.execute("""
            INSERT INTO sales
            (product_id, quantity, sale_date, unit_price, total_amount)
            VALUES (?, ?, ?, ?, ?)
        """, (
            product_id,
            quantity,
            sale_date,
            unit_price,
            total_amount
        ))

        connection.commit()

        return jsonify({
            "message": "Sale recorded successfully!",
            "product_name": product["product_name"],
            "quantity": quantity,
            "total_amount": total_amount
        }), 201

    except (ValueError, TypeError):
        if connection:
            connection.rollback()

        return jsonify({
            "error": "Please enter valid product and quantity values"
        }), 400

    except Exception as error:
        if connection:
            connection.rollback()

        print("Sale recording error:", error)

        return jsonify({
            "error": "Unable to record sale. Please check the database."
        }), 500

    finally:
        if connection:
            connection.close()


@app.route("/api/reports/<period>", methods=["GET"])
def get_sales_report(period):
    today = date.today()

    if period == "daily":
        start_date = today
    elif period == "weekly":
        start_date = today - timedelta(days=today.weekday())
    elif period == "monthly":
        start_date = today.replace(day=1)
    else:
        return jsonify({"error": "Invalid report period"}), 400

    connection = get_connection()

    sales = connection.execute("""
        SELECT
            sales.id,
            products.product_name,
            sales.quantity,
            sales.unit_price,
            sales.total_amount,
            sales.sale_date
        FROM sales
        JOIN products ON sales.product_id = products.id
        WHERE date(sales.sale_date) BETWEEN ? AND ?
        ORDER BY sales.sale_date DESC
    """, (
        start_date.isoformat(),
        today.isoformat()
    )).fetchall()

    connection.close()

    sales_list = [dict(row) for row in sales]

    return jsonify({
        "period": period,
        "start_date": start_date.isoformat(),
        "end_date": today.isoformat(),
        "total_transactions": len(sales_list),
        "total_quantity": sum(
            int(row["quantity"] or 0) for row in sales_list
        ),
        "total_sales": round(sum(
            float(row["total_amount"] or 0) for row in sales_list
        ), 2),
        "sales": sales_list
    })


# ================= SUPPLIER MANAGEMENT =================

@app.route("/api/suppliers", methods=["GET"])
def get_suppliers():
    connection = get_connection()

    suppliers = connection.execute(
        "SELECT * FROM suppliers ORDER BY id DESC"
    ).fetchall()

    connection.close()

    return jsonify([dict(row) for row in suppliers])


@app.route("/api/suppliers", methods=["POST"])
def add_supplier():
    data = request.get_json(silent=True) or {}

    supplier_name = data.get("supplier_name", "").strip()

    if not supplier_name:
        return jsonify({"error": "Supplier name is required"}), 400

    connection = get_connection()

    cursor = connection.execute("""
        INSERT INTO suppliers
        (supplier_name, contact_person, phone, email, address)
        VALUES (?, ?, ?, ?, ?)
    """, (
        supplier_name,
        data.get("contact_person", "").strip(),
        data.get("phone", "").strip(),
        data.get("email", "").strip(),
        data.get("address", "").strip()
    ))

    connection.commit()
    supplier_id = cursor.lastrowid
    connection.close()

    return jsonify({
        "message": "Supplier added successfully!",
        "supplier_id": supplier_id
    }), 201


@app.route("/api/suppliers/<int:supplier_id>", methods=["PUT"])
def update_supplier(supplier_id):
    data = request.get_json(silent=True) or {}

    supplier_name = data.get("supplier_name", "").strip()

    if not supplier_name:
        return jsonify({"error": "Supplier name is required"}), 400

    connection = get_connection()

    supplier = connection.execute(
        "SELECT id FROM suppliers WHERE id = ?",
        (supplier_id,)
    ).fetchone()

    if supplier is None:
        connection.close()
        return jsonify({"error": "Supplier not found"}), 404

    connection.execute("""
        UPDATE suppliers
        SET supplier_name = ?,
            contact_person = ?,
            phone = ?,
            email = ?,
            address = ?
        WHERE id = ?
    """, (
        supplier_name,
        data.get("contact_person", "").strip(),
        data.get("phone", "").strip(),
        data.get("email", "").strip(),
        data.get("address", "").strip(),
        supplier_id
    ))

    connection.commit()
    connection.close()

    return jsonify({"message": "Supplier updated successfully!"})


@app.route("/api/suppliers/<int:supplier_id>", methods=["DELETE"])
def delete_supplier(supplier_id):
    connection = get_connection()

    supplier = connection.execute(
        "SELECT id FROM suppliers WHERE id = ?",
        (supplier_id,)
    ).fetchone()

    if supplier is None:
        connection.close()
        return jsonify({"error": "Supplier not found"}), 404

    linked_products = connection.execute(
        "SELECT COUNT(*) FROM products WHERE supplier_id = ?",
        (supplier_id,)
    ).fetchone()[0]

    if linked_products > 0:
        connection.close()
        return jsonify({
            "error": "This supplier is linked to products. Reassign those products before deleting."
        }), 400

    connection.execute(
        "DELETE FROM suppliers WHERE id = ?",
        (supplier_id,)
    )

    connection.commit()
    connection.close()

    return jsonify({"message": "Supplier deleted successfully!"})


# ================= PURCHASE MANAGEMENT =================

@app.route("/api/purchases", methods=["GET"])
def get_purchases():
    connection = get_connection()

    purchases = connection.execute("""
        SELECT
            purchases.id,
            purchases.supplier_id,
            suppliers.supplier_name,
            purchases.product_id,
            products.product_name,
            purchases.quantity,
            purchases.purchase_price,
            purchases.total_amount,
            purchases.purchase_date
        FROM purchases
        JOIN suppliers ON purchases.supplier_id = suppliers.id
        JOIN products ON purchases.product_id = products.id
        ORDER BY purchases.purchase_date DESC, purchases.id DESC
    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in purchases])


@app.route("/api/purchases", methods=["POST"])
def add_purchase():
    data = request.get_json(silent=True) or {}
    connection = None

    try:
        supplier_id = int(data.get("supplier_id"))
        product_id = int(data.get("product_id"))

        raw_quantity = data.get("quantity")
        raw_price = data.get("purchase_price")

        if isinstance(raw_quantity, bool) or isinstance(raw_price, bool):
            raise ValueError

        quantity = int(raw_quantity)
        purchase_price = float(raw_price)

        if str(raw_quantity).strip() != str(quantity):
            raise ValueError

        if supplier_id <= 0 or product_id <= 0:
            return jsonify({
                "error": "Please select a valid supplier and product"
            }), 400

        if quantity <= 0 or purchase_price < 0:
            return jsonify({
                "error": "Quantity must be greater than zero and purchase price cannot be negative"
            }), 400

        connection = get_connection()

        supplier = connection.execute(
            "SELECT id FROM suppliers WHERE id = ?",
            (supplier_id,)
        ).fetchone()

        if supplier is None:
            return jsonify({"error": "Supplier not found"}), 404

        product = connection.execute(
            "SELECT id, product_name FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

        if product is None:
            return jsonify({"error": "Product not found"}), 404

        total_amount = round(quantity * purchase_price, 2)
        purchase_date = datetime.now().isoformat(timespec="seconds")

        connection.execute("""
            INSERT INTO purchases
            (supplier_id, product_id, quantity, purchase_price,
             total_amount, purchase_date)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            supplier_id,
            product_id,
            quantity,
            purchase_price,
            total_amount,
            purchase_date
        ))

        connection.execute("""
            UPDATE products
            SET stock = stock + ?
            WHERE id = ?
        """, (quantity, product_id))

        connection.commit()

        updated_product = connection.execute(
            "SELECT stock FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

        return jsonify({
            "message": "Purchase recorded successfully! Product stock has been updated.",
            "product_name": product["product_name"],
            "quantity_added": quantity,
            "new_stock": int(updated_product["stock"]),
            "total_amount": total_amount
        }), 201

    except (ValueError, TypeError):
        if connection:
            connection.rollback()

        return jsonify({
            "error": "Enter valid supplier, product, quantity and purchase price values"
        }), 400

    except Exception as error:
        if connection:
            connection.rollback()

        print("Purchase recording error:", error)

        return jsonify({
            "error": "Unable to record purchase. Please check the database."
        }), 500

    finally:
        if connection:
            connection.close()


# ================= EXPIRY MANAGEMENT =================

@app.route("/api/expiry", methods=["GET"])
def get_expiry_products():
    connection = get_connection()

    products = connection.execute("""
        SELECT
            id,
            product_name,
            category,
            stock,
            price,
            expiry_date
        FROM products
        ORDER BY expiry_date ASC
    """).fetchall()

    connection.close()

    today = date.today()
    expiry_list = []

    for row in products:
        product = dict(row)
        expiry_date = product.get("expiry_date")

        if not expiry_date:
            product["days_to_expiry"] = None
            product["expiry_status"] = "No Expiry Date"

        else:
            try:
                expiry = date.fromisoformat(expiry_date)
                days = (expiry - today).days

                product["days_to_expiry"] = days

                if days < 0:
                    product["expiry_status"] = "Expired"
                elif days <= 7:
                    product["expiry_status"] = "Expiring in 7 Days"
                elif days <= 30:
                    product["expiry_status"] = "Expiring in 30 Days"
                else:
                    product["expiry_status"] = "Safe"

            except ValueError:
                product["days_to_expiry"] = None
                product["expiry_status"] = "Invalid Date"

        expiry_list.append(product)

    return jsonify(expiry_list)


# ================= PROFIT AND LOSS REPORT =================

@app.route("/api/profit-loss/<period>", methods=["GET"])
def get_profit_loss(period):
    today = date.today()

    if period == "daily":
        start_date = today
    elif period == "weekly":
        start_date = today - timedelta(days=today.weekday())
    elif period == "monthly":
        start_date = today.replace(day=1)
    else:
        return jsonify({"error": "Invalid report period"}), 400

    connection = get_connection()

    try:
        # Sales in selected period
        sales = connection.execute("""
            SELECT
                sales.id,
                sales.product_id,
                products.product_name,
                sales.quantity,
                sales.unit_price,
                sales.total_amount,
                sales.sale_date
            FROM sales
            JOIN products ON sales.product_id = products.id
            WHERE date(sales.sale_date) BETWEEN ? AND ?
            ORDER BY sales.sale_date DESC
        """, (
            start_date.isoformat(),
            today.isoformat()
        )).fetchall()

        # Purchases in selected period
        purchases = connection.execute("""
            SELECT
                purchases.id,
                purchases.product_id,
                products.product_name,
                purchases.quantity,
                purchases.purchase_price,
                purchases.total_amount,
                purchases.purchase_date
            FROM purchases
            JOIN products ON purchases.product_id = products.id
            WHERE date(purchases.purchase_date) BETWEEN ? AND ?
            ORDER BY purchases.purchase_date DESC
        """, (
            start_date.isoformat(),
            today.isoformat()
        )).fetchall()

        # Average purchase cost for every product.
        # This uses all available purchase records, not just this period.
        average_cost_rows = connection.execute("""
            SELECT
                product_id,
                SUM(quantity * purchase_price) AS purchase_value,
                SUM(quantity) AS purchased_quantity
            FROM purchases
            GROUP BY product_id
        """).fetchall()

        average_costs = {}

        for row in average_cost_rows:
            quantity = int(row["purchased_quantity"] or 0)

            if quantity > 0:
                average_costs[row["product_id"]] = (
                    float(row["purchase_value"] or 0) / quantity
                )

        sales_list = [dict(row) for row in sales]
        purchases_list = [dict(row) for row in purchases]

        total_sales = sum(
            float(row["total_amount"] or 0)
            for row in sales_list
        )

        total_purchase_expenditure = sum(
            float(row["total_amount"] or 0)
            for row in purchases_list
        )

        total_quantity = sum(
            int(row["quantity"] or 0)
            for row in sales_list
        )

        product_summary = {}

        total_cost = 0
        cost_available = True

        for sale in sales_list:
            product_id = sale["product_id"]
            product_name = sale["product_name"]
            quantity = int(sale["quantity"] or 0)
            revenue = float(sale["total_amount"] or 0)

            if product_id not in product_summary:
                product_summary[product_id] = {
                    "product_id": product_id,
                    "product_name": product_name,
                    "quantity_sold": 0,
                    "revenue": 0,
                    "estimated_cost": 0,
                    "estimated_profit": None,
                    "average_purchase_price": None,
                    "cost_available": False
                }

            item = product_summary[product_id]
            item["quantity_sold"] += quantity
            item["revenue"] += revenue

            if product_id in average_costs:
                average_cost = average_costs[product_id]
                cost = quantity * average_cost

                item["estimated_cost"] += cost
                item["average_purchase_price"] = round(average_cost, 2)
                item["cost_available"] = True

                total_cost += cost

            else:
                cost_available = False

        for item in product_summary.values():
            if item["cost_available"]:
                item["estimated_cost"] = round(
                    item["estimated_cost"], 2
                )
                item["estimated_profit"] = round(
                    item["revenue"] - item["estimated_cost"], 2
                )

            item["revenue"] = round(item["revenue"], 2)

        gross_profit = (
            round(total_sales - total_cost, 2)
            if cost_available else None
        )

        return jsonify({
            "period": period,
            "start_date": start_date.isoformat(),
            "end_date": today.isoformat(),
            "total_sales": round(total_sales, 2),
            "total_cost": round(total_cost, 2),
            "gross_profit": gross_profit,
            "total_purchases": round(total_purchase_expenditure, 2),
            "total_transactions": len(sales_list),
            "total_quantity": total_quantity,
            "cost_available": cost_available,
            "products": list(product_summary.values()),
            "purchases": purchases_list
        })

    finally:
        connection.close()


# ================= RUN APPLICATION =================

if __name__ == "__main__":
    app.run(debug=True, port=5000)