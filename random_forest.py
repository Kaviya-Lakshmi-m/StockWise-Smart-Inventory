
import pandas as pd
import numpy as np
import joblib
import os

from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
from sklearn.metrics import mean_squared_error
from sklearn.metrics import r2_score

# Load dataset
df = pd.read_csv("dataset/inventory_data.csv")

# Select input features
features = [
    "Stock", "Price",
    "Sales_Day1", "Sales_Day2", "Sales_Day3",
    "Sales_Day4", "Sales_Day5", "Sales_Day6",
    "Sales_Day7", "Days_To_Expiry", "Festival", "Lead_Time"
]

X = df[features]
y = df["Next_Day_Sales"]

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# Create Random Forest model
model = RandomForestRegressor(
    n_estimators=100,
    random_state=42
)

# Train model
model.fit(X_train, y_train)

# Make predictions
predictions = model.predict(X_test)

# Evaluate model
mae = mean_absolute_error(y_test, predictions)
rmse = np.sqrt(mean_squared_error(y_test, predictions))
r2 = r2_score(y_test, predictions)

print("RANDOM FOREST MODEL RESULTS")
print("---------------------------")
print("Training records:", len(X_train))
print("Testing records:", len(X_test))
print("MAE:", round(mae, 2))
print("RMSE:", round(rmse, 2))
print("R2 Score:", round(r2, 2))

# Save model
os.makedirs("models", exist_ok=True)
joblib.dump(model, "models/random_forest_demand_model.pkl")

print("\nRandom Forest model saved successfully!")
