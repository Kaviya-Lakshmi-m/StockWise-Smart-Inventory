# StockWise – Smart Inventory and Demand Prediction System

## Project Overview
StockWise is a Smart Inventory and Demand Prediction System designed to help small retail and Kirana stores manage their inventory efficiently using Machine Learning.

The system predicts future product demand, recommends purchase quantities, identifies low-stock products, and helps reduce stockouts and expiry-related losses.

## Objectives
- Predict future product demand using Machine Learning.
- Recommend suitable purchase quantities.
- Identify products that require restocking.
- Monitor stock levels and expiry dates.
- Reduce inventory wastage and improve store management.

## Key Features
- Interactive inventory dashboard.
- Product management.
- Demand prediction.
- Low-stock notifications.
- Expiry management.
- Supplier management.
- Purchase management.
- Sales tracking.
- Daily, weekly, and monthly reports.
- Profit and loss reports.

## Machine Learning Algorithms
1. **Linear Regression** – Predicts future product demand.
2. **Decision Tree Classifier** – Classifies stock conditions as Urgent, Reorder Soon, or No Action.
3. **Random Forest Regressor** – Predicts demand using multiple decision trees.

The system uses ML predictions to recommend purchase quantities. It does not automatically place supplier orders.

## Technologies Used

**Frontend**
- React.js
- HTML
- CSS
- JavaScript
- Vite

**Backend**
- Python
- Flask
- Flask-CORS

**Machine Learning**
- Scikit-learn
- Pandas
- NumPy
- Joblib

**Database**
- SQLite

## Project Structure
- `app.py` – Flask backend application
- `database.py` – Database operations
- `dataset/` – Inventory dataset
- `models/` – Trained ML models
- `frontend/` – React frontend application

## Installation and Execution

### 1. Clone the repository
```bash
git clone https://github.com/Kaviya-Lakshmi-m/StockWise-Smart-Inventory.git
cd StockWise-Smart-Inventory
```

### 2. Install backend dependencies
```bash
pip install flask flask-cors pandas numpy scikit-learn joblib matplotlib
```

### 3. Run the Flask backend
```bash
python app.py
```

### 4. Install frontend dependencies
Open another terminal:
```bash
cd frontend
npm install
```

### 5. Run the React application
```bash
npm run dev
```

Open the local URL displayed in your terminal to access the application.

## Developer
**Kaviya Lakshmi M**

## Project Title
StockWise – Smart Inventory and Demand Prediction System
