
import joblib
import matplotlib.pyplot as plt
from sklearn.tree import plot_tree

# Load the trained Decision Tree model
model = joblib.load("models/decision_tree.pkl")

# Feature names
features = [
    "Stock", "Price",
    "Sales_Day1", "Sales_Day2", "Sales_Day3",
    "Sales_Day4", "Sales_Day5", "Sales_Day6",
    "Sales_Day7", "Days_To_Expiry",
    "Festival", "Lead_Time"
]

# Create the tree diagram
plt.figure(figsize=(28, 16))

plot_tree(
    model,
    feature_names=features,
    class_names=[str(c) for c in model.classes_],
    filled=True,
    rounded=True,
    fontsize=8
)

plt.title(
    "Smart Inventory - Decision Tree Visualization",
    fontsize=20
)

plt.tight_layout()

# Save the diagram
plt.savefig(
    "decision_tree_visualization.png",
    dpi=200,
    bbox_inches="tight"
)

print("Decision Tree diagram created successfully!")
print("File: decision_tree_visualization.png")



