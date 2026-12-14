
import pandas as pd
import numpy as np
import os

# Create sample inventory data
np.random.seed(42)

products = [
    "Rice", "Milk", "Cooking Oil", "Sugar", "Wheat",
    "Tea", "Coffee", "Biscuits", "Soap", "Toothpaste",
    "Bread", "Eggs", "Salt", "Flour", "Juice"
]

data = []

for i in range(500):
    product = np.random.choice(products)

    stock = np.random.randint(5, 101)
    price = round(np.random.uniform(10, 200), 2)

    sales = [
        np.random.randint(1, 21)
        for _ in range(7)
    ]

    days_to_expiry = np.random.randint(1, 91)
    festival = np.random.randint(0, 2)
    lead_time = np.random.randint(1, 8)

    average_sales = np.mean(sales)

    next_day_sales = max(
        0,
        round(average_sales + np.random.normal(0, 2))
    )

    data.append([
        product,
        stock,
        price,
        *sales,
        days_to_expiry,
        festival,
        lead_time,
        next_day_sales
    ])

columns = [
    "Item_Name",
    "Stock",
    "Price",
    "Sales_Day1",
    "Sales_Day2",
    "Sales_Day3",
    "Sales_Day4",
    "Sales_Day5",
    "Sales_Day6",
    "Sales_Day7",
    "Days_To_Expiry",
    "Festival",
    "Lead_Time",
    "Next_Day_Sales"
]

df = pd.DataFrame(data, columns=columns)

# Save dataset
os.makedirs("dataset", exist_ok=True)
df.to_csv("dataset/inventory_data.csv", index=False)

print("Inventory dataset created successfully!")
print("Total records:", len(df))
print(df.head())
