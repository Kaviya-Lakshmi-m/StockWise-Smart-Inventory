import React, { useState, useEffect } from "react";

import {
  LayoutDashboard,
  Package,
  ChartNoAxesCombined,
  FileText,
  Settings,
  Bell,
  Search,
  AlertTriangle,
  IndianRupee,
  Boxes,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  TrendingUp,
  Activity,
  BrainCircuit,
  RefreshCw,
  Truck,
  ShoppingCart,
  CalendarDays,
  Wallet,
  Clock3
} from "lucide-react";

import "./App.css";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

const API = "http://127.0.0.1:5000";

function App() {
  // ================= STATE =================

  const [stats, setStats] = useState({
    total_products: 0,
    total_stock: 0,
    low_stock_products: 0,
    inventory_value: 0,
    expiring_products: 0
  });

  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);

  const [activePage, setActivePage] = useState("Dashboard");
  const [dashboardDetail, setDashboardDetail] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [notification, setNotification] = useState(null);

  // Product management
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [productForm, setProductForm] = useState({
    product_name: "",
    category: "",
    stock: "",
    price: "",
    expiry_date: "",
    supplier: "",
    lead_time: 1
  });

  // Supplier management
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const [supplierForm, setSupplierForm] = useState({
    supplier_name: "",
    contact_person: "",
    phone: "",
    email: "",
    address: ""
  });

  // Purchase management
  const [purchaseForm, setPurchaseForm] = useState({
    supplier_id: "",
    product_id: "",
    quantity: 1,
    purchase_price: ""
  });

  const [savingPurchase, setSavingPurchase] = useState(false);
  const [loadingPurchases, setLoadingPurchases] = useState(false);

  // Sales management
  const [reportPeriod, setReportPeriod] = useState("daily");

  const [salesReport, setSalesReport] = useState({
    total_transactions: 0,
    total_quantity: 0,
    total_sales: 0,
    sales: []
  });

  const [saleProductId, setSaleProductId] = useState("");
  const [saleQuantity, setSaleQuantity] = useState(1);
  const [savingSale, setSavingSale] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);

  // AI prediction
  const [prediction, setPrediction] = useState(null);
  const [predictionHistory, setPredictionHistory] = useState([]);
  const [loadingPrediction, setLoadingPrediction] = useState(false);
  const [showPredictionDialog, setShowPredictionDialog] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");

  const [predictionInput, setPredictionInput] = useState({
    Sales_Day1: 5,
    Sales_Day2: 6,
    Sales_Day3: 4,
    Sales_Day4: 7,
    Sales_Day5: 5,
    Sales_Day6: 8,
    Sales_Day7: 6,
    Days_To_Expiry: 30,
    Festival: 0
  });

  // Expiry management
  const [expiryProducts, setExpiryProducts] = useState([]);
  const [expiryFilter, setExpiryFilter] = useState("All");
  const [loadingExpiry, setLoadingExpiry] = useState(false);

  // Profit and loss
  const [profitLossPeriod, setProfitLossPeriod] = useState("monthly");

  const [profitLoss, setProfitLoss] = useState({
    total_sales: 0,
    total_cost: 0,
    gross_profit: 0,
    total_purchases: 0,
    total_transactions: 0,
    total_quantity: 0,
    cost_available: true,
    products: [],
    purchases: []
  });

  const [loadingProfitLoss, setLoadingProfitLoss] = useState(false);

  // ================= COMMON FUNCTIONS =================

  const formatMoney = value =>
    Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });

    window.setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // ================= LOAD DATA =================

  useEffect(() => {
    refreshAll();
  }, []);

  const refreshProducts = async () => {
    try {
      const response = await fetch(`${API}/api/products`);

      if (!response.ok) {
        throw new Error("Unable to load products");
      }

      setProducts(await response.json());
    } catch (error) {
      console.error("Products loading error:", error);
    }
  };

  const refreshDashboard = async () => {
    try {
      const response = await fetch(`${API}/api/dashboard`);

      if (!response.ok) {
        throw new Error("Unable to load dashboard");
      }

      setStats(await response.json());
    } catch (error) {
      console.error("Dashboard loading error:", error);
    }
  };

  const refreshAll = async () => {
    await Promise.all([
      refreshProducts(),
      refreshDashboard()
    ]);
  };

  // ================= SALES REPORTS =================

  const refreshSalesReport = async (period = reportPeriod) => {
    try {
      setLoadingReport(true);

      const response = await fetch(
        `${API}/api/reports/${period}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load sales report");
      }

      setSalesReport(data);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    if (activePage === "Weekly Reports") {
      refreshSalesReport(reportPeriod);
    }
  }, [activePage, reportPeriod]);

  const handleRecordSale = async e => {
    e.preventDefault();

    if (!saleProductId) {
      showNotification("Please select a product.", "error");
      return;
    }

    try {
      setSavingSale(true);

      const response = await fetch(`${API}/api/sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: Number(saleProductId),
          quantity: Number(saleQuantity)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to record sale");
      }

      showNotification(
        `${data.product_name}: sale recorded successfully. Total ₹${formatMoney(data.total_amount)}.`
      );

      setSaleProductId("");
      setSaleQuantity(1);

      await refreshAll();
      await refreshSalesReport(reportPeriod);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setSavingSale(false);
    }
  };

  const downloadSalesReport = () => {
    try {
      const doc = new jsPDF();

      const periodName =
        reportPeriod.charAt(0).toUpperCase() +
        reportPeriod.slice(1);

      doc.setFontSize(20);
      doc.text(`SmartStock ${periodName} Sales Report`, 14, 20);

      doc.setFontSize(11);
      doc.text(
        `Period: ${salesReport.start_date || ""} to ${salesReport.end_date || ""}`,
        14,
        30
      );

      doc.text(
        `Total Transactions: ${salesReport.total_transactions}`,
        14,
        42
      );

      doc.text(
        `Total Items Sold: ${salesReport.total_quantity}`,
        14,
        50
      );

      doc.text(
        `Total Sales: Rs. ${formatMoney(salesReport.total_sales)}`,
        14,
        58
      );

      autoTable(doc, {
        startY: 68,
        head: [[
          "Date",
          "Product",
          "Quantity",
          "Unit Price",
          "Total Amount"
        ]],
        body: (salesReport.sales || []).map(sale => [
          new Date(sale.sale_date).toLocaleString("en-IN"),
          sale.product_name,
          sale.quantity,
          `Rs. ${formatMoney(sale.unit_price)}`,
          `Rs. ${formatMoney(sale.total_amount)}`
        ])
      });

      doc.save(`SmartStock_${periodName}_Sales_Report.pdf`);
      showNotification("Sales report PDF downloaded successfully.");
    } catch (error) {
      console.error(error);
      showNotification("Unable to download sales report.", "error");
    }
  };

  // ================= SUPPLIER MANAGEMENT =================

  const refreshSuppliers = async () => {
    try {
      const response = await fetch(`${API}/api/suppliers`);

      if (!response.ok) {
        throw new Error("Unable to load suppliers");
      }

      setSuppliers(await response.json());
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  useEffect(() => {
    if (
      activePage === "Supplier Management" ||
      activePage === "Purchase Management"
    ) {
      refreshSuppliers();
    }
  }, [activePage]);

  const handleSupplierSubmit = async e => {
    e.preventDefault();

    try {
      const url = editingSupplier
        ? `${API}/api/suppliers/${editingSupplier.id}`
        : `${API}/api/suppliers`;

      const response = await fetch(url, {
        method: editingSupplier ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(supplierForm)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save supplier");
      }

      showNotification(data.message);

      setShowSupplierForm(false);
      setEditingSupplier(null);

      setSupplierForm({
        supplier_name: "",
        contact_person: "",
        phone: "",
        email: "",
        address: ""
      });

      await refreshSuppliers();
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  const handleEditSupplier = supplier => {
    setEditingSupplier(supplier);

    setSupplierForm({
      supplier_name: supplier.supplier_name || "",
      contact_person: supplier.contact_person || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || ""
    });

    setShowSupplierForm(true);
  };

  const handleDeleteSupplier = async supplierId => {
    if (!window.confirm("Are you sure you want to delete this supplier?")) {
      return;
    }

    try {
      const response = await fetch(
        `${API}/api/suppliers/${supplierId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete supplier");
      }

      showNotification(data.message);
      await refreshSuppliers();
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  // ================= PURCHASE MANAGEMENT =================

  const refreshPurchases = async () => {
    try {
      setLoadingPurchases(true);

      const response = await fetch(`${API}/api/purchases`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load purchases");
      }

      setPurchases(data);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoadingPurchases(false);
    }
  };

  useEffect(() => {
    if (activePage === "Purchase Management") {
      refreshPurchases();
      refreshSuppliers();
    }
  }, [activePage]);

  const handlePurchaseSubmit = async e => {
    e.preventDefault();

    if (!purchaseForm.supplier_id || !purchaseForm.product_id) {
      showNotification("Please select a supplier and product.", "error");
      return;
    }

    if (
      Number(purchaseForm.quantity) <= 0 ||
      purchaseForm.purchase_price === "" ||
      Number(purchaseForm.purchase_price) < 0
    ) {
      showNotification("Enter a valid quantity and purchase price.", "error");
      return;
    }

    try {
      setSavingPurchase(true);

      const response = await fetch(`${API}/api/purchases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplier_id: Number(purchaseForm.supplier_id),
          product_id: Number(purchaseForm.product_id),
          quantity: Number(purchaseForm.quantity),
          purchase_price: Number(purchaseForm.purchase_price)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save purchase");
      }

      showNotification(
        `${data.product_name}: ${data.quantity_added} units added. New stock: ${data.new_stock}.`
      );

      setPurchaseForm({
        supplier_id: "",
        product_id: "",
        quantity: 1,
        purchase_price: ""
      });

      await Promise.all([
        refreshAll(),
        refreshPurchases()
      ]);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setSavingPurchase(false);
    }
  };

  // ================= PRODUCT MANAGEMENT =================

  const handleAddProduct = () => {
    setEditingProduct(null);

    setProductForm({
      product_name: "",
      category: "",
      stock: "",
      price: "",
      expiry_date: "",
      supplier: "",
      lead_time: 1
    });

    setShowProductForm(true);
  };

  const handleEditProduct = product => {
    setEditingProduct(product);

    setProductForm({
      product_name: product.product_name || "",
      category: product.category || "",
      stock: product.stock ?? "",
      price: product.price ?? "",
      expiry_date: product.expiry_date || "",
      supplier: product.supplier || "",
      lead_time: product.lead_time ?? 1
    });

    setShowProductForm(true);
  };

  const handleProductSubmit = async e => {
    e.preventDefault();

    try {
      const url = editingProduct
        ? `${API}/api/products/${editingProduct.id}`
        : `${API}/api/products`;

      const response = await fetch(url, {
        method: editingProduct ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...productForm,
          stock: Number(productForm.stock),
          price: Number(productForm.price),
          lead_time: Number(productForm.lead_time)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save product");
      }

      showNotification(data.message);

      setShowProductForm(false);
      setEditingProduct(null);

      await refreshAll();

      if (activePage === "Expiry Management") {
        await refreshExpiry();
      }
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  const handleDeleteProduct = async productId => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const response = await fetch(
        `${API}/api/products/${productId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete product");
      }

      showNotification(data.message);
      await refreshAll();
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  // ================= EXPIRY MANAGEMENT =================

  const refreshExpiry = async () => {
    try {
      setLoadingExpiry(true);

      const response = await fetch(`${API}/api/expiry`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load expiry information");
      }

      setExpiryProducts(data);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoadingExpiry(false);
    }
  };

  useEffect(() => {
    if (activePage === "Expiry Management") {
      refreshExpiry();
    }
  }, [activePage]);

  const getExpiryStatusClass = status => {
    if (status === "Expired") return "expired";
    if (status === "Expiring in 7 Days") return "urgent";
    if (status === "Expiring in 30 Days") return "warning";
    if (status === "Safe") return "safe";
    return "neutral";
  };

  const filteredExpiryProducts = expiryProducts.filter(product => {
    if (expiryFilter === "All") return true;
    return product.expiry_status === expiryFilter;
  });

  const expiredCount = expiryProducts.filter(
    p => p.expiry_status === "Expired"
  ).length;

  const expiringSevenCount = expiryProducts.filter(
    p => p.expiry_status === "Expiring in 7 Days"
  ).length;

  const expiringThirtyCount = expiryProducts.filter(
    p => p.expiry_status === "Expiring in 30 Days"
  ).length;

  const safeCount = expiryProducts.filter(
    p => p.expiry_status === "Safe"
  ).length;

  // ================= PROFIT AND LOSS =================

  const refreshProfitLoss = async (period = profitLossPeriod) => {
    try {
      setLoadingProfitLoss(true);

      const response = await fetch(
        `${API}/api/profit-loss/${period}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load Profit & Loss report");
      }

      setProfitLoss(data);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoadingProfitLoss(false);
    }
  };

  useEffect(() => {
    if (activePage === "Profit & Loss Reports") {
      refreshProfitLoss(profitLossPeriod);
    }
  }, [activePage, profitLossPeriod]);

  const downloadProfitLossReport = () => {
    try {
      const doc = new jsPDF();

      const periodName =
        profitLossPeriod.charAt(0).toUpperCase() +
        profitLossPeriod.slice(1);

      doc.setFontSize(20);
      doc.text("SmartStock Profit & Loss Report", 14, 20);

      doc.setFontSize(11);
      doc.text(`Report Period: ${profitLoss.start_date || ""} to ${profitLoss.end_date || ""}`, 14, 30);
      doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, 14, 38);

      doc.text(`Total Sales Revenue: Rs. ${formatMoney(profitLoss.total_sales)}`, 14, 50);
      doc.text(`Estimated Cost of Goods Sold: Rs. ${formatMoney(profitLoss.total_cost)}`, 14, 58);
      doc.text(
        `Estimated Gross Profit: ${profitLoss.gross_profit === null ? "Cost unavailable" : "Rs. " + formatMoney(profitLoss.gross_profit)}`,
        14,
        66
      );
      doc.text(`Purchase Expenditure: Rs. ${formatMoney(profitLoss.total_purchases)}`, 14, 74);
      doc.text(`Transactions: ${profitLoss.total_transactions || 0}`, 14, 82);

      autoTable(doc, {
        startY: 92,
        head: [[
          "Product",
          "Quantity Sold",
          "Revenue",
          "Estimated Cost",
          "Estimated Profit"
        ]],
        body: (profitLoss.products || []).map(item => [
          item.product_name,
          item.quantity_sold,
          `Rs. ${formatMoney(item.revenue)}`,
          item.cost_available
            ? `Rs. ${formatMoney(item.estimated_cost)}`
            : "Unavailable",
          item.estimated_profit === null
            ? "Unavailable"
            : `Rs. ${formatMoney(item.estimated_profit)}`
        ])
      });

      doc.save(`SmartStock_${periodName}_Profit_Loss_Report.pdf`);
      showNotification("Profit & Loss PDF downloaded successfully.");
    } catch (error) {
      console.error(error);
      showNotification("Unable to download Profit & Loss PDF.", "error");
    }
  };

  // ================= AI DEMAND PREDICTION =================

  const openPredictionDialog = () => {
    setPrediction(null);
    setSelectedProductId("");

    setPredictionInput({
      Sales_Day1: 5,
      Sales_Day2: 6,
      Sales_Day3: 4,
      Sales_Day4: 7,
      Sales_Day5: 5,
      Sales_Day6: 8,
      Sales_Day7: 6,
      Days_To_Expiry: 30,
      Festival: 0
    });

    setShowPredictionDialog(true);
  };

  const handlePredict = async e => {
    e.preventDefault();

    if (!selectedProductId) {
      showNotification("Please select a product.", "error");
      return;
    }

    try {
      setLoadingPrediction(true);

      const response = await fetch(`${API}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: Number(selectedProductId),
          ...predictionInput
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Prediction failed");
      }

      setPrediction(data);

      setPredictionHistory(previous => [
        {
          id: Date.now(),
          date: new Date().toLocaleString("en-IN"),
          product_id: data.product_id,
          product_name: data.product_name,
          linear: data.algorithm_results?.linear_regression?.predicted_demand ?? "N/A",
          forest: data.algorithm_results?.random_forest?.predicted_demand ?? "N/A",
          action: data.algorithm_results?.decision_tree?.recommendation ?? data.decision_tree_action ?? "N/A",
          predicted: data.predicted_demand,
          quantity: data.recommended_quantity
        },
        ...previous
      ]);

      setShowPredictionDialog(false);
      showNotification(`Prediction generated successfully for ${data.product_name}.`);
    } catch (error) {
      showNotification(error.message, "error");
    } finally {
      setLoadingPrediction(false);
    }
  };

  // ================= INVENTORY PDF =================

  const downloadReport = async () => {
    try {
      const response = await fetch(`${API}/api/products`);

      if (!response.ok) {
        throw new Error("Unable to fetch products");
      }

      const productData = await response.json();
      const doc = new jsPDF();

      doc.setFontSize(20);
      doc.text("SmartStock Inventory Report", 14, 20);

      doc.setFontSize(11);
      doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 14, 30);
      doc.text(`Total Products: ${stats.total_products}`, 14, 42);
      doc.text(`Total Stock: ${stats.total_stock}`, 14, 50);
      doc.text(`Low Stock Products: ${stats.low_stock_products}`, 14, 58);
      doc.text(`Inventory Value: Rs. ${formatMoney(stats.inventory_value)}`, 14, 66);
      doc.text(`Expiring Products: ${stats.expiring_products}`, 14, 74);

      autoTable(doc, {
        startY: 85,
        head: [[
          "ID",
          "Product",
          "Category",
          "Stock",
          "Price",
          "Expiry Date"
        ]],
        body: productData.map(product => [
          product.id,
          product.product_name,
          product.category,
          product.stock,
          `Rs. ${formatMoney(product.price)}`,
          product.expiry_date || "N/A"
        ])
      });

      doc.save("SmartStock_Inventory_Report.pdf");
      showNotification("Inventory report downloaded.");
    } catch (error) {
      showNotification(error.message, "error");
    }
  };

  // ================= DASHBOARD DATA =================

  const inventoryHealth = [
    {
      name: "Healthy",
      value: products.filter(p => Number(p.stock) > 10).length,
      color: "#26966b"
    },
    {
      name: "Low Stock",
      value: products.filter(p => Number(p.stock) > 0 && Number(p.stock) <= 10).length,
      color: "#f5a623"
    },
    {
      name: "Out of Stock",
      value: products.filter(p => Number(p.stock) === 0).length,
      color: "#e45b5b"
    }
  ];

  const categoryData = Object.entries(
    products.reduce((result, product) => {
      const category = product.category || "Other";
      result[category] = (result[category] || 0) + Number(product.stock || 0);
      return result;
    }, {})
  ).map(([category, stock]) => ({ category, stock }));

  const categoryValueData = Object.entries(
    products.reduce((result, product) => {
      const category = product.category || "Other";
      result[category] =
        (result[category] || 0) +
        Number(product.stock || 0) * Number(product.price || 0);
      return result;
    }, {})
  ).map(([category, value]) => ({ category, value }));

  const lowStockProducts = products.filter(
    p => Number(p.stock) <= 10
  );

  const expiringProducts = products.filter(product => {
    if (!product.expiry_date) return false;

    const days =
      (new Date(product.expiry_date) - new Date()) /
      (1000 * 60 * 60 * 24);

    return days >= 0 && days <= 30;
  });

  // ================= NAVIGATION =================

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Products", icon: Package },
    { name: "Demand Prediction", icon: ChartNoAxesCombined },
    { name: "Weekly Reports", icon: FileText },
    { name: "Supplier Management", icon: Truck },
    { name: "Purchase Management", icon: ShoppingCart },
    { name: "Expiry Management", icon: CalendarDays },
    { name: "Profit & Loss Reports", icon: Wallet }
  ];

  // ================= PAGE DESIGN =================

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">
        <h2>Smart<span>Stock.</span></h2>

        <p className="menu-title">WORKSPACE</p>

        <nav>
          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <a
                key={item.name}
                className={activePage === item.name ? "active" : ""}
                onClick={() => {
                  setActivePage(item.name);
                  setDashboardDetail(null);
                }}
              >
                <Icon size={19} />
                {item.name}
              </a>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <a>
            <Settings size={19} />
            Settings
          </a>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main">

        {/* TOP BAR */}

        <header className="topbar">
          <div>
            <h1>
              {activePage === "Dashboard" && "Dashboard Overview"}
              {activePage === "Products" && "Product Management"}
              {activePage === "Demand Prediction" && "AI Demand Prediction"}
              {activePage === "Weekly Reports" && "Inventory Reports"}
              {activePage === "Supplier Management" && "Supplier Management"}
              {activePage === "Purchase Management" && "Purchase Management"}
              {activePage === "Expiry Management" && "Expiry Management"}
              {activePage === "Profit & Loss Reports" && "Profit & Loss Reports"}
            </h1>

            <p>
              Monitor inventory, understand stock levels and make smarter decisions.
            </p>
          </div>

          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={() => {
                refreshAll();

                if (activePage === "Expiry Management") refreshExpiry();
                if (activePage === "Profit & Loss Reports") refreshProfitLoss();
                if (activePage === "Weekly Reports") refreshSalesReport();
              }}
              title="Refresh data"
            >
              <RefreshCw size={19} />
            </button>

            <button className="icon-btn">
              <Bell size={19} />
            </button>

            <div className="profile">KL</div>
          </div>
        </header>

        <div className="page-content">

          {/* ================= DASHBOARD ================= */}

          {activePage === "Dashboard" && (
            <>
              <section className="welcome-banner">
                <div>
                  <h2>Welcome to SmartStock</h2>
                  <p>
                    Your intelligent inventory monitoring and demand prediction system.
                  </p>
                </div>

                <button onClick={() => setActivePage("Demand Prediction")}>
                  <BrainCircuit size={18} />
                  Explore AI Prediction
                </button>
              </section>

              <section className="stats-grid">
                <div
                  className="stat-card clickable"
                  onClick={() => setDashboardDetail("products")}
                >
                  <div className="stat-icon green"><Package /></div>
                  <p>Total Products</p>
                  <h2>{stats.total_products}</h2>
                  <small>View product details</small>
                </div>

                <div
                  className="stat-card clickable"
                  onClick={() => setDashboardDetail("stock")}
                >
                  <div className="stat-icon blue"><Boxes /></div>
                  <p>Total Stock</p>
                  <h2>{stats.total_stock}</h2>
                  <small>Available stock units</small>
                </div>

                <div
                  className="stat-card clickable"
                  onClick={() => setDashboardDetail("lowStock")}
                >
                  <div className="stat-icon orange"><AlertTriangle /></div>
                  <p>Low Stock</p>
                  <h2>{stats.low_stock_products}</h2>
                  <small>Products needing attention</small>
                </div>

                <div
                  className="stat-card clickable"
                  onClick={() => setDashboardDetail("inventoryValue")}
                >
                  <div className="stat-icon green"><IndianRupee /></div>
                  <p>Inventory Value</p>
                  <h2>₹{formatMoney(stats.inventory_value)}</h2>
                  <small>Estimated stock value</small>
                </div>
              </section>

              {dashboardDetail && (
                <section className="detail-panel">
                  <div className="detail-heading">
                    <h2>
                      {dashboardDetail === "products" && "All Products"}
                      {dashboardDetail === "stock" && "Stock Details"}
                      {dashboardDetail === "lowStock" && "Low Stock Products"}
                      {dashboardDetail === "inventoryValue" && "Inventory Value Details"}
                    </h2>

                    <button
                      className="close-detail"
                      onClick={() => setDashboardDetail(null)}
                    >
                      <X />
                    </button>
                  </div>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Stock</th>
                          <th>Price</th>
                          <th>Status / Value</th>
                        </tr>
                      </thead>

                      <tbody>
                        {products
                          .filter(product =>
                            dashboardDetail === "lowStock"
                              ? Number(product.stock) <= 10
                              : true
                          )
                          .map(product => (
                            <tr key={product.id}>
                              <td>{product.product_name}</td>
                              <td>{product.category}</td>
                              <td>{product.stock}</td>
                              <td>₹{formatMoney(product.price)}</td>
                              <td>
                                {dashboardDetail === "inventoryValue"
                                  ? `₹${formatMoney(Number(product.stock) * Number(product.price))}`
                                  : Number(product.stock) <= 10
                                    ? "Low Stock"
                                    : "Available"}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <section className="dashboard-grid">

                <div className="panel chart-panel">
                  <h3>Inventory Analytics</h3>
                  <p>Available stock across product categories.</p>

                  {categoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={270}>
                      <BarChart data={categoryData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="category" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="stock" fill="#26966b" radius={[7, 7, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>No product data available yet.</p>
                  )}
                </div>

                <div className="panel">
                  <h3>Inventory Health</h3>
                  <p>Product distribution by current stock level.</p>

                  {products.length > 0 ? (
                    <ResponsiveContainer width="100%" height={270}>
                      <PieChart>
                        <Pie
                          data={inventoryHealth}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={65}
                          outerRadius={95}
                          paddingAngle={4}
                        >
                          {inventoryHealth.map((entry, index) => (
                            <Cell key={index} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>Add products to view inventory health.</p>
                  )}
                </div>

                <div className="panel">
                  <h3>AI Intelligence Center</h3>
                  <p>Machine learning models available in the system.</p>

                  <div className="alert-item">
                    <BrainCircuit color="#26966b" />
                    <div>
                      <strong>Linear Regression</strong>
                      <small>Demand prediction model</small>
                    </div>
                  </div>

                  <div className="alert-item">
                    <Activity color="#26966b" />
                    <div>
                      <strong>Random Forest</strong>
                      <small>Demand prediction model</small>
                    </div>
                  </div>

                  <div className="alert-item">
                    <TrendingUp color="#26966b" />
                    <div>
                      <strong>Decision Tree</strong>
                      <small>Inventory action classification</small>
                    </div>
                  </div>

                  <button
                    className="primary-btn"
                    onClick={() => setActivePage("Demand Prediction")}
                  >
                    Open Prediction
                  </button>
                </div>

                <div className="panel">
  <h3>Weekly Sales Trend</h3>
  <p>Sales history visualization for the last 7 days.</p>

  {Array.isArray(stats.weekly_sales) &&
  stats.weekly_sales.length > 0 ? (
    <ResponsiveContainer width="100%" height={270}>
      <BarChart data={stats.weekly_sales}>
        <CartesianGrid strokeDasharray="3 3" />

        <XAxis
          dataKey="day"
          tick={{ fontSize: 12 }}
        />

        <YAxis
          tickFormatter={(value) => `₹${value}`}
        />

        <Tooltip
          formatter={(value, name) => [
            name === "total_sales"
              ? `₹${formatMoney(value)}`
              : value,
            name === "total_sales" ? "Sales Amount" : "Items Sold"
          ]}
        />

        <Legend />

        <Bar
          dataKey="total_sales"
          name="Sales Amount"
          fill="#26966b"
          radius={[7, 7, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  ) : (
    <div className="empty-chart">
      <TrendingUp size={38} />
      <strong>Sales data is loading or unavailable</strong>
      <span>Please refresh the Dashboard.</span>
    </div>
  )}
</div>

                <div className="panel alert-panel">
                  <h3>Low Stock Alerts</h3>
                  <p>Products requiring attention.</p>

                  {lowStockProducts.length === 0 ? (
                    <p className="success-message">No low stock products!</p>
                  ) : (
                    lowStockProducts.map(product => (
                      <div
                        className="alert-item clickable"
                        key={product.id}
                        onClick={() => setDashboardDetail("lowStock")}
                      >
                        <AlertTriangle color="#e49b25" />
                        <div>
                          <strong>{product.product_name}</strong>
                          <small>{product.category}</small>
                        </div>
                        <b>{product.stock} left</b>
                      </div>
                    ))
                  )}
                </div>

                <div className="panel">
                  <h3>Expiring Products</h3>
                  <p>Products expiring within 30 days.</p>

                  {expiringProducts.length === 0 ? (
                    <p className="success-message">
                      No products expiring within 30 days.
                    </p>
                  ) : (
                    expiringProducts.map(product => (
                      <div className="expiry-item" key={product.id}>
                        <strong>{product.product_name}</strong>
                        <span>{product.expiry_date}</span>
                      </div>
                    ))
                  )}

                  <button
                    className="primary-btn"
                    onClick={() => setActivePage("Expiry Management")}
                  >
                    View Expiry Management
                  </button>
                </div>

                <div className="panel">
                  <h3>Category-wise Inventory Value</h3>
                  <p>Estimated value of stock by category.</p>

                  {categoryValueData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={categoryValueData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="category" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="#26966b" radius={[7, 7, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>No inventory value data available.</p>
                  )}
                </div>

              </section>
            </>
          )}

          {/* ================= PRODUCTS ================= */}

          {activePage === "Products" && (
            <section className="panel products-page">

              <div className="section-heading">
                <div>
                  <h2>Product Management</h2>
                  <p>Add, update, search and manage inventory products.</p>
                </div>

                <button className="primary-btn" onClick={handleAddProduct}>
                  <Plus size={18} />
                  Add Product
                </button>
              </div>

              <div className="search-box">
                <Search />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>

              {showProductForm && (
                <form className="product-form" onSubmit={handleProductSubmit}>
                  <div className="form-heading">
                    <h3>{editingProduct ? "Edit Product" : "Add New Product"}</h3>
                    <button type="button" onClick={() => setShowProductForm(false)}>
                      <X />
                    </button>
                  </div>

                  <div className="form-grid">
                    <label>
                      Product Name
                      <input
                        required
                        value={productForm.product_name}
                        onChange={e => setProductForm({
                          ...productForm,
                          product_name: e.target.value
                        })}
                      />
                    </label>

                    <label>
                      Category
                      <input
                        required
                        value={productForm.category}
                        onChange={e => setProductForm({
                          ...productForm,
                          category: e.target.value
                        })}
                      />
                    </label>

                    <label>
                      Stock
                      <input
                        required
                        type="number"
                        min="0"
                        value={productForm.stock}
                        onChange={e => setProductForm({
                          ...productForm,
                          stock: e.target.value
                        })}
                      />
                    </label>

                    <label>
                      Price
                      <input
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={productForm.price}
                        onChange={e => setProductForm({
                          ...productForm,
                          price: e.target.value
                        })}
                      />
                    </label>

                    <label>
                      Expiry Date
                      <input
                        type="date"
                        value={productForm.expiry_date}
                        onChange={e => setProductForm({
                          ...productForm,
                          expiry_date: e.target.value
                        })}
                      />
                    </label>

                    <label>
                      Supplier
                      <input
                        value={productForm.supplier}
                        onChange={e => setProductForm({
                          ...productForm,
                          supplier: e.target.value
                        })}
                      />
                    </label>

                    <label>
                      Lead Time (days)
                      <input
                        type="number"
                        min="1"
                        value={productForm.lead_time}
                        onChange={e => setProductForm({
                          ...productForm,
                          lead_time: e.target.value
                        })}
                      />
                    </label>
                  </div>

                  <button className="primary-btn" type="submit">
                    <Save size={17} />
                    {editingProduct ? "Update Product" : "Save Product"}
                  </button>
                </form>
              )}

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Stock</th>
                      <th>Price</th>
                      <th>Expiry Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products
                      .filter(product =>
                        (product.product_name || "")
                          .toLowerCase()
                          .includes(searchTerm.toLowerCase())
                      )
                      .map(product => (
                        <tr key={product.id}>
                          <td>{product.product_name}</td>
                          <td>{product.category}</td>
                          <td>{product.stock}</td>
                          <td>₹{formatMoney(product.price)}</td>
                          <td>{product.expiry_date || "N/A"}</td>

                          <td className="action-buttons">
                            <button onClick={() => handleEditProduct(product)}>
                              <Pencil size={17} />
                            </button>
                            <button onClick={() => handleDeleteProduct(product.id)}>
                              <Trash2 size={17} />
                            </button>
                          </td>
                        </tr>
                      ))}

                    {products.filter(product =>
                      (product.product_name || "")
                        .toLowerCase()
                        .includes(searchTerm.toLowerCase())
                    ).length === 0 && (
                      <tr>
                        <td colSpan="6">No products found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ================= DEMAND PREDICTION ================= */}

          {activePage === "Demand Prediction" && (
            <section className="panel prediction-page">

              <div className="section-heading">
                <div>
                  <span className="prediction-eyebrow">SMARTSTOCK INTELLIGENCE</span>
                  <h2>AI Demand Prediction</h2>
                  <p>
                    Analyse product sales, forecast upcoming demand and receive
                    intelligent inventory recommendations.
                  </p>
                </div>

                <button
                  type="button"
                  className="primary-btn"
                  onClick={openPredictionDialog}
                >
                  <BrainCircuit size={18} />
                  Generate Prediction
                </button>
              </div>

              {!prediction && (
                <div className="prediction-empty">
                  <div className="empty-ai-icon">
                    <BrainCircuit size={35} />
                  </div>

                  <h3>Ready to analyse your inventory?</h3>
                  <p>
                    Generate an AI prediction to compare three machine learning
                    algorithms and receive stock recommendations.
                  </p>

                  <button
                    type="button"
                    className="empty-prediction-btn"
                    onClick={openPredictionDialog}
                  >
                    Start AI Analysis
                  </button>
                </div>
              )}

              {prediction && (
                <div className="prediction-results">

                  <div className="prediction-result-heading">
                    <div>
                      <span className="prediction-eyebrow">ANALYSIS COMPLETED</span>
                      <h3>Prediction Results</h3>
                      <p>AI analysis for {prediction.product_name}</p>
                    </div>

                    <span className="prediction-complete-badge">
                      <Activity size={14} />
                      Completed
                    </span>
                  </div>

                  <div className="prediction-summary-grid">
                    <div className="prediction-summary-card">
                      <div className="summary-icon product-icon"><Package size={21} /></div>
                      <p>Selected Product</p>
                      <h3>{prediction.product_name}</h3>
                      <small>Product ID: {prediction.product_id}</small>
                    </div>

                    <div className="prediction-summary-card">
                      <div className="summary-icon demand-icon"><TrendingUp size={21} /></div>
                      <p>Predicted Demand</p>
                      <h3>{prediction.predicted_demand} units</h3>
                      <small>Expected demand</small>
                    </div>

                    <div className="prediction-summary-card">
                      <div className="summary-icon reorder-icon"><Boxes size={21} /></div>
                      <p>Recommended Quantity</p>
                      <h3>{prediction.recommended_quantity} units</h3>
                      <small>Suggested reorder quantity</small>
                    </div>

                    <div className="prediction-summary-card">
                      <div className="summary-icon stock-icon"><Activity size={21} /></div>
                      <p>Current Stock</p>
                      <h3>{prediction.current_stock} units</h3>
                      <small>Available inventory</small>
                    </div>
                  </div>

                  <div className="model-section-heading">
                    <div>
                      <h3>Machine Learning Analysis</h3>
                      <p>Compare the results produced by the three trained models.</p>
                    </div>
                  </div>

                  <div className="prediction-model-grid">

                    <div className="prediction-model-card linear-card">
                      <div className="model-card-top">
                        <span className="model-icon">LR</span>
                        <span className="model-tag">REGRESSION</span>
                      </div>
                      <p className="model-name">Linear Regression</p>
                      <h2 className="model-result">
                        {prediction.algorithm_results?.linear_regression?.predicted_demand ?? "N/A"}
                        <small> units</small>
                      </h2>
                      <p className="model-description">
                        Estimates future product demand using historical sales.
                      </p>
                    </div>

                    <div className="prediction-model-card forest-card">
                      <div className="model-card-top">
                        <span className="model-icon">RF</span>
                        <span className="model-tag">ENSEMBLE</span>
                      </div>
                      <p className="model-name">Random Forest</p>
                      <h2 className="model-result">
                        {prediction.algorithm_results?.random_forest?.predicted_demand ?? "N/A"}
                        <small> units</small>
                      </h2>
                      <p className="model-description">
                        Combines multiple decision trees to estimate demand.
                      </p>
                    </div>

                    <div className="prediction-model-card tree-card">
                      <div className="model-card-top">
                        <span className="model-icon">DT</span>
                        <span className="model-tag">CLASSIFIER</span>
                      </div>
                      <p className="model-name">Decision Tree</p>
                      <h2 className="model-result model-action">
                        {prediction.algorithm_results?.decision_tree?.recommendation ??
                          prediction.decision_tree_action ?? "N/A"}
                      </h2>
                      <p className="model-description">
                        Classifies inventory condition and suggests a stock action.
                      </p>
                    </div>

                  </div>

                  <div className="recommendation-panel">
                    <div className="recommendation-heading">
                      <div>
                        <span className="recommendation-eyebrow">SMART STOCK INSIGHT</span>
                        <h3>Final Inventory Recommendation</h3>
                      </div>
                      <span className="recommendation-status">Analysis Complete</span>
                    </div>

                    <div className="recommendation-details">
                      <div>
                        <span>Product Name</span>
                        <strong>{prediction.product_name}</strong>
                      </div>
                      <div>
                        <span>Current Stock</span>
                        <strong>{prediction.current_stock} units</strong>
                      </div>
                      <div>
                        <span>Expected Demand</span>
                        <strong>{prediction.predicted_demand} units</strong>
                      </div>
                      <div>
                        <span>Lead Time</span>
                        <strong>{prediction.lead_time} days</strong>
                      </div>
                      <div>
                        <span>Recommended Quantity</span>
                        <strong className="recommended-value">
                          {prediction.recommended_quantity} units
                        </strong>
                      </div>
                      <div>
                        <span>Decision Tree Action</span>
                        <strong>{prediction.decision_tree_action || "N/A"}</strong>
                      </div>
                    </div>

                    <div className="recommendation-note">
                      <BrainCircuit size={19} />
                      <p>
                        This is an AI-generated stock recommendation. Review the
                        suggested quantity before making a purchasing decision.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="prediction-history-panel">
                <div className="history-heading">
                  <div>
                    <h3>Prediction History</h3>
                    <p>Review your previously generated demand predictions.</p>
                  </div>

                  <div className="history-actions">
                    <span className="history-count">
                      {predictionHistory.length} records
                    </span>

                    {predictionHistory.length > 0 && (
                      <button
                        type="button"
                        className="clear-history-btn"
                        onClick={() => {
                          setPredictionHistory([]);
                          showNotification("Prediction history cleared.");
                        }}
                      >
                        Clear History
                      </button>
                    )}
                  </div>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Product ID</th>
                        <th>Product</th>
                        <th>Linear Regression</th>
                        <th>Random Forest</th>
                        <th>Decision Tree</th>
                        <th>Predicted Demand</th>
                        <th>Recommended Quantity</th>
                      </tr>
                    </thead>

                    <tbody>
                      {predictionHistory.map(item => (
                        <tr key={item.id}>
                          <td>{item.date}</td>
                          <td>{item.product_id}</td>
                          <td>{item.product_name}</td>
                          <td>{item.linear}</td>
                          <td>{item.forest}</td>
                          <td>{item.action}</td>
                          <td>{item.predicted}</td>
                          <td>{item.quantity}</td>
                        </tr>
                      ))}

                      {predictionHistory.length === 0 && (
                        <tr>
                          <td colSpan="8" className="empty-history">
                            No predictions generated yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ================= SUPPLIER MANAGEMENT ================= */}

          {activePage === "Supplier Management" && (
            <section className="panel products-page">

              <div className="section-heading">
                <div>
                  <h2>Supplier Management</h2>
                  <p>Manage your suppliers and their contact information.</p>
                </div>

                <button
                  className="primary-btn"
                  type="button"
                  onClick={() => {
                    setEditingSupplier(null);
                    setSupplierForm({
                      supplier_name: "",
                      contact_person: "",
                      phone: "",
                      email: "",
                      address: ""
                    });
                    setShowSupplierForm(true);
                  }}
                >
                  <Plus size={18} /> Add Supplier
                </button>
              </div>

              <div className="report-summary">
                <div className="report-card">
                  <span>Total Suppliers</span>
                  <strong>{suppliers.length}</strong>
                </div>
              </div>

              {showSupplierForm && (
                <form className="product-form" onSubmit={handleSupplierSubmit}>
                  <div className="form-heading">
                    <h3>{editingSupplier ? "Edit Supplier" : "Add New Supplier"}</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSupplierForm(false);
                        setEditingSupplier(null);
                      }}
                    >
                      <X />
                    </button>
                  </div>

                  <div className="form-grid">
                    <label>
                      Supplier Name
                      <input
                        required
                        value={supplierForm.supplier_name}
                        onChange={e => setSupplierForm({
                          ...supplierForm,
                          supplier_name: e.target.value
                        })}
                        placeholder="Enter supplier name"
                      />
                    </label>

                    <label>
                      Contact Person
                      <input
                        value={supplierForm.contact_person}
                        onChange={e => setSupplierForm({
                          ...supplierForm,
                          contact_person: e.target.value
                        })}
                        placeholder="Enter contact person"
                      />
                    </label>

                    <label>
                      Phone Number
                      <input
                        type="tel"
                        value={supplierForm.phone}
                        onChange={e => setSupplierForm({
                          ...supplierForm,
                          phone: e.target.value
                        })}
                        placeholder="Enter phone number"
                      />
                    </label>

                    <label>
                      Email Address
                      <input
                        type="email"
                        value={supplierForm.email}
                        onChange={e => setSupplierForm({
                          ...supplierForm,
                          email: e.target.value
                        })}
                        placeholder="Enter email address"
                      />
                    </label>

                    <label>
                      Address
                      <input
                        value={supplierForm.address}
                        onChange={e => setSupplierForm({
                          ...supplierForm,
                          address: e.target.value
                        })}
                        placeholder="Enter supplier address"
                      />
                    </label>
                  </div>

                  <button type="submit" className="primary-btn">
                    <Save size={17} />
                    {editingSupplier ? "Update Supplier" : "Save Supplier"}
                  </button>
                </form>
              )}

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Supplier Name</th>
                      <th>Contact Person</th>
                      <th>Phone</th>
                      <th>Email</th>
                      <th>Address</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {suppliers.map(supplier => (
                      <tr key={supplier.id}>
                        <td>{supplier.supplier_name}</td>
                        <td>{supplier.contact_person || "N/A"}</td>
                        <td>{supplier.phone || "N/A"}</td>
                        <td>{supplier.email || "N/A"}</td>
                        <td>{supplier.address || "N/A"}</td>

                        <td className="action-buttons">
                          <button onClick={() => handleEditSupplier(supplier)}>
                            <Pencil size={17} />
                          </button>
                          <button onClick={() => handleDeleteSupplier(supplier.id)}>
                            <Trash2 size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {suppliers.length === 0 && (
                      <tr>
                        <td colSpan="6">No suppliers found. Add your first supplier.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ================= PURCHASE MANAGEMENT ================= */}

          {activePage === "Purchase Management" && (
            <section className="panel products-page">

              <div className="section-heading">
                <div>
                  <h2>Purchase Management</h2>
                  <p>Record stock purchases from suppliers and automatically update inventory.</p>
                </div>
              </div>

              <div className="report-summary">
                <div className="report-card">
                  <span>Total Purchase Records</span>
                  <strong>{purchases.length}</strong>
                </div>

                <div className="report-card">
                  <span>Total Purchase Value</span>
                  <strong>
                    ₹{formatMoney(purchases.reduce(
                      (sum, item) => sum + Number(item.total_amount || 0), 0
                    ))}
                  </strong>
                </div>

                <div className="report-card">
                  <span>Units Purchased</span>
                  <strong>
                    {purchases.reduce(
                      (sum, item) => sum + Number(item.quantity || 0), 0
                    )}
                  </strong>
                </div>
              </div>

              <form className="product-form" onSubmit={handlePurchaseSubmit}>
                <div className="form-heading">
                  <h3>Record New Purchase</h3>
                </div>

                <div className="form-grid">
                  <label>
                    Select Supplier
                    <select
                      required
                      value={purchaseForm.supplier_id}
                      onChange={e => setPurchaseForm({
                        ...purchaseForm,
                        supplier_id: e.target.value
                      })}
                    >
                      <option value="">Choose a supplier</option>
                      {suppliers.map(supplier => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.supplier_name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Select Product
                    <select
                      required
                      value={purchaseForm.product_id}
                      onChange={e => setPurchaseForm({
                        ...purchaseForm,
                        product_id: e.target.value
                      })}
                    >
                      <option value="">Choose a product</option>
                      {products.map(product => (
                        <option key={product.id} value={product.id}>
                          {product.product_name} — Current Stock: {product.stock}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Purchase Quantity
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={purchaseForm.quantity}
                      onChange={e => setPurchaseForm({
                        ...purchaseForm,
                        quantity: e.target.value
                      })}
                    />
                  </label>

                  <label>
                    Purchase Price (per unit ₹)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={purchaseForm.purchase_price}
                      onChange={e => setPurchaseForm({
                        ...purchaseForm,
                        purchase_price: e.target.value
                      })}
                      placeholder="Enter supplier price per unit"
                    />
                  </label>
                </div>

                <p className="sales-report-date">
                  Total purchase amount: ₹{formatMoney(
                    Number(purchaseForm.quantity || 0) *
                    Number(purchaseForm.purchase_price || 0)
                  )}
                </p>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={
                    savingPurchase ||
                    suppliers.length === 0 ||
                    products.length === 0
                  }
                >
                  <Save size={17} />
                  {savingPurchase ? "Saving Purchase..." : "Save Purchase & Update Stock"}
                </button>

                {suppliers.length === 0 && (
                  <p className="sales-report-date">
                    Add a supplier in Supplier Management before recording a purchase.
                  </p>
                )}

                {products.length === 0 && (
                  <p className="sales-report-date">
                    Add a product in Product Management before recording a purchase.
                  </p>
                )}
              </form>

              <div className="sales-history-panel">
                <div className="sales-history-heading">
                  <div>
                    <h3>Purchase History</h3>
                    <p>All recorded purchases with supplier and product details.</p>
                  </div>
                  {loadingPurchases && <span>Loading...</span>}
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Supplier</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Unit Purchase Price</th>
                        <th>Total Amount</th>
                      </tr>
                    </thead>

                    <tbody>
                      {purchases.map(purchase => (
                        <tr key={purchase.id}>
                          <td>{new Date(purchase.purchase_date).toLocaleString("en-IN")}</td>
                          <td>{purchase.supplier_name}</td>
                          <td>{purchase.product_name}</td>
                          <td>{purchase.quantity}</td>
                          <td>₹{formatMoney(purchase.purchase_price)}</td>
                          <td>₹{formatMoney(purchase.total_amount)}</td>
                        </tr>
                      ))}

                      {!loadingPurchases && purchases.length === 0 && (
                        <tr>
                          <td colSpan="6">No purchases recorded yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ================= DAILY / WEEKLY / MONTHLY SALES REPORTS ================= */}

          {activePage === "Weekly Reports" && (
            <section className="panel reports-page">

              <div className="section-heading">
                <div>
                  <h2>Sales & Inventory Reports</h2>
                  <p>Record product sales and monitor your store performance.</p>
                </div>

                <button
                  className="primary-btn"
                  onClick={downloadSalesReport}
                  disabled={loadingReport}
                >
                  <FileText size={18} />
                  Download PDF
                </button>
              </div>

              <div className="sales-entry-card">
                <div className="sales-entry-heading">
                  <div>
                    <h3>Record a Sale</h3>
                    <p>Record a product sale and automatically update stock.</p>
                  </div>
                  <IndianRupee size={25} />
                </div>

                <form onSubmit={handleRecordSale} className="sales-entry-form">
                  <label>
                    Select Product
                    <select
                      value={saleProductId}
                      onChange={e => setSaleProductId(e.target.value)}
                      required
                    >
                      <option value="">Choose a product</option>
                      {products.map(product => (
                        <option
                          key={product.id}
                          value={product.id}
                          disabled={Number(product.stock) <= 0}
                        >
                          {product.product_name} — Stock: {product.stock}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Quantity Sold
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={saleQuantity}
                      onChange={e => setSaleQuantity(e.target.value)}
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={savingSale || products.length === 0}
                  >
                    {savingSale ? "Saving..." : "Record Sale"}
                  </button>
                </form>
              </div>

              <div className="sales-report-toolbar">
                <div>
                  <h3>Sales Overview</h3>
                  <p>View sales for your selected period.</p>
                </div>

                <div className="sales-period-buttons">
                  {["daily", "weekly", "monthly"].map(period => (
                    <button
                      key={period}
                      type="button"
                      className={reportPeriod === period ? "active" : ""}
                      onClick={() => setReportPeriod(period)}
                    >
                      {period.charAt(0).toUpperCase() + period.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <p className="sales-report-date">
                Period: {salesReport.start_date || "—"} to {salesReport.end_date || "—"}
              </p>

              <div className="report-summary">
                <div className="report-card">
                  <span>Total Transactions</span>
                  <strong>{salesReport.total_transactions}</strong>
                </div>

                <div className="report-card">
                  <span>Total Items Sold</span>
                  <strong>{salesReport.total_quantity}</strong>
                </div>

                <div className="report-card">
                  <span>Total Sales Amount</span>
                  <strong>₹{formatMoney(salesReport.total_sales)}</strong>
                </div>

                <div className="report-card">
                  <span>Total Products</span>
                  <strong>{stats.total_products}</strong>
                </div>

                <div className="report-card">
                  <span>Available Stock</span>
                  <strong>{stats.total_stock}</strong>
                </div>
              </div>

              <div className="panel sales-history-panel">
                <div className="sales-history-heading">
                  <div>
                    <h3>{reportPeriod.charAt(0).toUpperCase() + reportPeriod.slice(1)} Sales History</h3>
                    <p>Products sold during the selected period.</p>
                  </div>
                  {loadingReport && <span>Loading...</span>}
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Total Amount</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(salesReport.sales || []).map(sale => (
                        <tr key={sale.id}>
                          <td>{new Date(sale.sale_date).toLocaleString("en-IN")}</td>
                          <td>{sale.product_name}</td>
                          <td>{sale.quantity}</td>
                          <td>₹{formatMoney(sale.unit_price)}</td>
                          <td>₹{formatMoney(sale.total_amount)}</td>
                        </tr>
                      ))}

                      {!loadingReport && (salesReport.sales || []).length === 0 && (
                        <tr>
                          <td colSpan="5">No sales recorded for this period.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="report-details">
                <div className="panel">
                  <h3>Low Stock Product Details</h3>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Available Stock</th>
                        </tr>
                      </thead>

                      <tbody>
                        {lowStockProducts.map(product => (
                          <tr key={product.id}>
                            <td>{product.product_name}</td>
                            <td>{product.category}</td>
                            <td>{product.stock}</td>
                          </tr>
                        ))}

                        {lowStockProducts.length === 0 && (
                          <tr><td colSpan="3">No low stock products.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="panel">
                  <h3>Expiring Product Details</h3>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Expiry Date</th>
                        </tr>
                      </thead>

                      <tbody>
                        {expiringProducts.map(product => (
                          <tr key={product.id}>
                            <td>{product.product_name}</td>
                            <td>{product.category}</td>
                            <td>{product.expiry_date}</td>
                          </tr>
                        ))}

                        {expiringProducts.length === 0 && (
                          <tr><td colSpan="3">No expiring products.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================= EXPIRY MANAGEMENT ================= */}

          {activePage === "Expiry Management" && (
            <section className="panel products-page expiry-page">

              <div className="section-heading">
                <div>
                  <span className="prediction-eyebrow">INVENTORY MONITORING</span>
                  <h2>Expiry Management</h2>
                  <p>
                    Monitor product expiry dates and identify items that need
                    attention before they become a loss.
                  </p>
                </div>

                <button
                  className="primary-btn"
                  onClick={refreshExpiry}
                  disabled={loadingExpiry}
                >
                  <RefreshCw size={17} />
                  {loadingExpiry ? "Refreshing..." : "Refresh Expiry"}
                </button>
              </div>

              <div className="report-summary">
                <div className="report-card">
                  <span>Total Products</span>
                  <strong>{expiryProducts.length}</strong>
                </div>

                <div className="report-card">
                  <span>Expired Products</span>
                  <strong>{expiredCount}</strong>
                </div>

                <div className="report-card">
                  <span>Expiring Within 7 Days</span>
                  <strong>{expiringSevenCount}</strong>
                </div>

                <div className="report-card">
                  <span>Expiring Within 30 Days</span>
                  <strong>{expiringThirtyCount}</strong>
                </div>

                <div className="report-card">
                  <span>Safe Products</span>
                  <strong>{safeCount}</strong>
                </div>
              </div>

              <div className="sales-report-toolbar">
                <div>
                  <h3>Expiry Status Overview</h3>
                  <p>Filter products according to their expiry status.</p>
                </div>

                <div className="sales-period-buttons">
                  {[
                    "All",
                    "Expired",
                    "Expiring in 7 Days",
                    "Expiring in 30 Days",
                    "Safe",
                    "No Expiry Date"
                  ].map(status => (
                    <button
                      key={status}
                      type="button"
                      className={expiryFilter === status ? "active" : ""}
                      onClick={() => setExpiryFilter(status)}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sales-history-panel">
                <div className="sales-history-heading">
                  <div>
                    <h3>Product Expiry Details</h3>
                    <p>Expiry information for all inventory products.</p>
                  </div>

                  {loadingExpiry && <span>Loading...</span>}
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Available Stock</th>
                        <th>Price</th>
                        <th>Expiry Date</th>
                        <th>Days Remaining</th>
                        <th>Expiry Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredExpiryProducts.map(product => (
                        <tr key={product.id}>
                          <td>{product.product_name}</td>
                          <td>{product.category}</td>
                          <td>{product.stock}</td>
                          <td>₹{formatMoney(product.price)}</td>
                          <td>{product.expiry_date || "Not set"}</td>

                          <td>
                            {product.days_to_expiry === null
                              ? "—"
                              : product.days_to_expiry < 0
                                ? `${Math.abs(product.days_to_expiry)} days overdue`
                                : `${product.days_to_expiry} days`}
                          </td>

                          <td>
                            <span className={`expiry-status ${getExpiryStatusClass(product.expiry_status)}`}>
                              {product.expiry_status}
                            </span>
                          </td>
                        </tr>
                      ))}

                      {!loadingExpiry && filteredExpiryProducts.length === 0 && (
                        <tr>
                          <td colSpan="7">No products found for this expiry status.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="recommendation-note">
                <AlertTriangle size={19} />
                <p>
                  Check expired products before selling them. Products marked
                  as expired should be reviewed and handled according to your
                  store's safety procedures.
                </p>
              </div>

            </section>
          )}

          {/* ================= PROFIT AND LOSS REPORTS ================= */}

          {activePage === "Profit & Loss Reports" && (
            <section className="panel reports-page profit-loss-page">

              <div className="section-heading">
                <div>
                  <span className="prediction-eyebrow">BUSINESS PERFORMANCE</span>
                  <h2>Profit & Loss Reports</h2>
                  <p>
                    Understand your sales revenue, estimated product costs
                    and gross profit.
                  </p>
                </div>

                <button
                  className="primary-btn"
                  onClick={downloadProfitLossReport}
                  disabled={loadingProfitLoss}
                >
                  <FileText size={18} />
                  Download PDF
                </button>
              </div>

              <div className="sales-report-toolbar">
                <div>
                  <h3>Financial Overview</h3>
                  <p>Select a period to view your financial performance.</p>
                </div>

                <div className="sales-period-buttons">
                  {["daily", "weekly", "monthly"].map(period => (
                    <button
                      key={period}
                      type="button"
                      className={profitLossPeriod === period ? "active" : ""}
                      onClick={() => setProfitLossPeriod(period)}
                    >
                      {period.charAt(0).toUpperCase() + period.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <p className="sales-report-date">
                Period: {profitLoss.start_date || "—"} to {profitLoss.end_date || "—"}
              </p>

              {loadingProfitLoss && (
                <p className="sales-report-date">Loading Profit & Loss report...</p>
              )}

              <div className="report-summary">

                <div className="report-card">
                  <span>Total Sales Revenue</span>
                  <strong>₹{formatMoney(profitLoss.total_sales)}</strong>
                </div>

                <div className="report-card">
                  <span>Estimated Cost of Goods Sold</span>
                  <strong>₹{formatMoney(profitLoss.total_cost)}</strong>
                </div>

                <div className="report-card">
                  <span>Estimated Gross Profit</span>
                  <strong>
                    {profitLoss.gross_profit === null
                      ? "Unavailable"
                      : `₹${formatMoney(profitLoss.gross_profit)}`}
                  </strong>
                </div>

                <div className="report-card">
                  <span>Purchase Expenditure</span>
                  <strong>₹{formatMoney(profitLoss.total_purchases)}</strong>
                </div>

                <div className="report-card">
                  <span>Total Transactions</span>
                  <strong>{profitLoss.total_transactions || 0}</strong>
                </div>

                <div className="report-card">
                  <span>Total Items Sold</span>
                  <strong>{profitLoss.total_quantity || 0}</strong>
                </div>

              </div>

              {!profitLoss.cost_available && (
                <div className="recommendation-note">
                  <AlertTriangle size={19} />
                  <p>
                    Purchase cost is not available for at least one sold product.
                    The overall gross profit is therefore not displayed.
                    Record purchases for those products to calculate it.
                  </p>
                </div>
              )}

              <div className="sales-history-panel">
                <div className="sales-history-heading">
                  <div>
                    <h3>Product-wise Profit Details</h3>
                    <p>Revenue and estimated cost for products sold in this period.</p>
                  </div>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Quantity Sold</th>
                        <th>Sales Revenue</th>
                        <th>Average Purchase Cost</th>
                        <th>Estimated Cost</th>
                        <th>Estimated Profit</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(profitLoss.products || []).map(item => (
                        <tr key={item.product_id}>
                          <td>{item.product_name}</td>
                          <td>{item.quantity_sold}</td>
                          <td>₹{formatMoney(item.revenue)}</td>
                          <td>
                            {item.average_purchase_price === null
                              ? "Unavailable"
                              : `₹${formatMoney(item.average_purchase_price)}`}
                          </td>
                          <td>
                            {item.cost_available
                              ? `₹${formatMoney(item.estimated_cost)}`
                              : "Unavailable"}
                          </td>
                          <td>
                            {item.estimated_profit === null
                              ? "Unavailable"
                              : `₹${formatMoney(item.estimated_profit)}`}
                          </td>
                        </tr>
                      ))}

                      {!loadingProfitLoss &&
                        (profitLoss.products || []).length === 0 && (
                          <tr>
                            <td colSpan="6">
                              No sales recorded for this period.
                            </td>
                          </tr>
                        )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="sales-history-panel">
                <div className="sales-history-heading">
                  <div>
                    <h3>Purchase Expenditure Details</h3>
                    <p>Purchases recorded during the selected period.</p>
                  </div>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Purchase Price</th>
                        <th>Total Amount</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(profitLoss.purchases || []).map(item => (
                        <tr key={item.id}>
                          <td>{new Date(item.purchase_date).toLocaleString("en-IN")}</td>
                          <td>{item.product_name}</td>
                          <td>{item.quantity}</td>
                          <td>₹{formatMoney(item.purchase_price)}</td>
                          <td>₹{formatMoney(item.total_amount)}</td>
                        </tr>
                      ))}

                      {!loadingProfitLoss &&
                        (profitLoss.purchases || []).length === 0 && (
                          <tr>
                            <td colSpan="5">
                              No purchases recorded for this period.
                            </td>
                          </tr>
                        )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="recommendation-note">
                <Wallet size={19} />
                <p>
                  Gross profit is an estimate calculated using the average
                  recorded purchase cost per product. Purchase expenditure is
                  shown separately. This report does not include operating
                  expenses, taxes or other business costs.
                </p>
              </div>

            </section>
          )}

        </div>

        <footer className="app-footer">
          <p>© 2026 SmartStock | Smart Inventory Management System</p>
        </footer>

        {/* NOTIFICATION */}

        {notification && (
          <div
            className={`app-notification ${notification.type}`}
            role="status"
            aria-live="polite"
          >
            <div className="notification-symbol">
              {notification.type === "success" ? "✓" : "!"}
            </div>

            <div className="notification-copy">
              <strong>
                {notification.type === "success" ? "Success" : "Attention"}
              </strong>
              <p>{notification.message}</p>
            </div>

            <button
              type="button"
              onClick={() => setNotification(null)}
              aria-label="Close notification"
            >
              <X size={17} />
            </button>
          </div>
        )}

      </main>

      {/* ================= GLOBAL PREDICTION POPUP ================= */}

      {showPredictionDialog && (
        <div
          className="prediction-modal-overlay"
          onClick={() => {
            if (!loadingPrediction) setShowPredictionDialog(false);
          }}
        >
          <div
            className="prediction-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="prediction-modal-header">
              <div>
                <h2>Generate Demand Prediction</h2>
                <p>Enter product sales information for AI analysis.</p>
              </div>

              <button
                type="button"
                className="prediction-close-btn"
                disabled={loadingPrediction}
                onClick={() => setShowPredictionDialog(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handlePredict}>
              <div className="prediction-modal-body">

                <div className="prediction-field">
                  <label>Select Product</label>

                  <select
                    required
                    value={selectedProductId}
                    onChange={e => setSelectedProductId(e.target.value)}
                  >
                    <option value="">-- Select a product --</option>

                    {products.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.product_name} (Stock: {product.stock})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProductId && (
                  <div className="selected-product-info">
                    {(() => {
                      const selected = products.find(
                        p => String(p.id) === String(selectedProductId)
                      );

                      return selected ? (
                        <>
                          <span>Product: <strong>{selected.product_name}</strong></span>
                          <span>Current Stock: <strong>{selected.stock}</strong></span>
                          <span>Price: <strong>₹{selected.price}</strong></span>
                          <span>Lead Time: <strong>{selected.lead_time ?? 1} days</strong></span>
                        </>
                      ) : null;
                    })()}
                  </div>
                )}

                <h3 className="prediction-input-heading">
                  Last 7 Days Sales
                </h3>

                <div className="prediction-input-grid">
                  {[1, 2, 3, 4, 5, 6, 7].map(day => (
                    <label key={day}>
                      Day {day} Sales
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={predictionInput[`Sales_Day${day}`]}
                        onChange={e => setPredictionInput({
                          ...predictionInput,
                          [`Sales_Day${day}`]: e.target.value
                        })}
                      />
                    </label>
                  ))}
                </div>

                <div className="prediction-extra-grid">
                  <label>
                    Days To Expiry
                    <input
                      type="number"
                      min="0"
                      required
                      value={predictionInput.Days_To_Expiry}
                      onChange={e => setPredictionInput({
                        ...predictionInput,
                        Days_To_Expiry: e.target.value
                      })}
                    />
                    <small>
                      Used when the selected product has no expiry date saved.
                    </small>
                  </label>

                  <label>
                    Festival Period?
                    <select
                      value={predictionInput.Festival}
                      onChange={e => setPredictionInput({
                        ...predictionInput,
                        Festival: Number(e.target.value)
                      })}
                    >
                      <option value={0}>No</option>
                      <option value={1}>Yes</option>
                    </select>
                  </label>
                </div>

              </div>

              <div className="prediction-modal-footer">
                <button
                  type="button"
                  className="prediction-cancel-btn"
                  disabled={loadingPrediction}
                  onClick={() => setShowPredictionDialog(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={loadingPrediction || products.length === 0}
                >
                  {loadingPrediction ? (
                    <>
                      <RefreshCw size={17} className="prediction-spinner" />
                      Predicting...
                    </>
                  ) : (
                    <>
                      <BrainCircuit size={17} />
                      Generate Prediction
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;