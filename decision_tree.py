
import pandas as pd
import joblib
import os

from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

# 1. Load dataset
df = pd.read_csv("dataset/inventory_data.csv")

# 2. Create inventory action labels using business rules
def recommend_action(row):
    if row["Stock"] <= row["Next_Day_Sales"]:
        return "Urgent Reorder"
    elif row["Stock"] <= row["Next_Day_Sales"] * 3:
        return "Reorder Soon"
    else:
        return "No Action"

df["Inventory_Action"] = df.apply(recommend_action, axis=1)

# 3. Select input features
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
y = df["Inventory_Action"]

# 4. Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# 5. Train Decision Tree model
model = DecisionTreeClassifier(
    max_depth=5,
    random_state=42
)
model.fit(X_train, y_train)

# 6. Evaluate model
predictions = model.predict(X_test)

print("DECISION TREE MODEL RESULTS")
print("----------------------------")
print("Accuracy:", round(accuracy_score(y_test, predictions), 2))
print("\nClassification Report:")
print(classification_report(y_test, predictions, zero_division=0))

# 7. Save model
os.makedirs("models", exist_ok=True)
joblib.dump(model, "models/decision_tree.pkl")

print("Decision Tree model saved successfully!")
