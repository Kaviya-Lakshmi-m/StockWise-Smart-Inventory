
import joblib
import os
from sklearn.tree import export_text

model = joblib.load(
    os.path.join("models", "decision_tree.pkl")
)

print("\n========== DECISION TREE MODEL ==========")

print("\nModel type:")
print(type(model))

print("\nClasses learned by the model:")
print(model.classes_)

print("\nTree depth:")
print(model.get_depth())

print("\nNumber of leaves:")
print(model.get_n_leaves())

print("\n========== TREE RULES ==========")

rules = export_text(
    model,
    feature_names=[
        "Stock", "Price",
        "Sales_Day1", "Sales_Day2", "Sales_Day3",
        "Sales_Day4", "Sales_Day5", "Sales_Day6",
        "Sales_Day7", "Days_To_Expiry",
        "Festival", "Lead_Time"
    ]
)

print(rules)
