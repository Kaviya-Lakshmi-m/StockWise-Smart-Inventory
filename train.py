
import pandas as pd
import numpy as np
import joblib
import os

from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.metrics import mean_squared_error
from sklearn.metrics import r2_score
from sklearn.model_selection import train_test_split

# 1. Load dataset
df = pd.read_csv("dataset/inventory_data.csv")

# 2. Select input features
features = [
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
    "Lead_Time"
]

X = df[features]
y = df["Next_Day_Sales"]

# 3. Split dataset into training and testing data
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# 4. Create and train Linear Regression model
model = LinearRegression()
model.fit(X_train, y_train)

# 5. Make predictions
predictions = model.predict(X_test)

# 6. Evaluate the model
mae = mean_absolute_error(y_test, predictions)
rmse = np.sqrt(mean_squared_error(y_test, predictions))
r2 = r2_score(y_test, predictions)

print("LINEAR REGRESSION MODEL RESULTS")
print("--------------------------------")
print("Training records:", len(X_train))
print("Testing records:", len(X_test))
print("MAE:", round(mae, 2))
print("RMSE:", round(rmse, 2))
print("R2 Score:", round(r2, 2))

# 7. Save trained model
os.makedirs("models", exist_ok=True)
joblib.dump(model, "models/demand_model.pkl")

print("\nDemand prediction model saved successfully!")
