import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import './workspace.css';

import CreateOrderModal from './CreateOrderModal';
import RecordReceiptModal from './RecordReceiptModal';
import CreatePlanModal from './CreatePlanModal';
import CreateSupplierModal from './CreateSupplierModal';
import CreateMaterialModal from './CreateMaterialModal';
import CreateProductModal from './CreateProductModal';
import InitialSetupModal from './InitialSetupModal';

export default function Phase1Workspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Active view tab
  const [activeTab, setActiveTab] = useState('dashboard');
  const [orderFilter, setOrderFilter] = useState('ALL');

  // Data states
  const [suppliers, setSuppliers] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [stockSummary, setStockSummary] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [plans, setPlans] = useState([]);
  const [reworks, setReworks] = useState([]);
const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [modalOpen, setModalOpen] = useState({
    createOrder: false,
    recordReceipt: null, // holds order object
    createPlan: false,
    createSupplier: false,
    createMaterial: false,
    createProduct: false,
    initialSetup: false,
  });

  // Notification Banner
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 6000);
  };

  // Fetch all Phase 1 resources
  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [suppRes, matRes, stockRes, ordRes, prodRes, planRes, reworkRes, dispRes] = await Promise.all([
        api.suppliers.list().catch(() => ({ data: [] })),
        api.rawMaterials.list().catch(() => ({ data: [] })),
        api.rawMaterials.getStockSummary().catch(() => ({ data: [] })),
        api.materialOrders.list().catch(() => ({ data: [] })),
        api.products.list().catch(() => ({ data: [] })),
        api.productionPlans.list().catch(() => ({ data: [] })),
        api.qc.listReworks().catch(() => ({ data: [] })),
api.sales.listDispatches().catch(() => ({ data: [] })),
      ]);

      setSuppliers(suppRes.data || []);
      setRawMaterials(matRes.data || []);
      setStockSummary(stockRes.data || []);
      setOrders(ordRes.data || []);
      setProducts(prodRes.data || []);
      setPlans(planRes.data || []);
      setReworks(reworkRes.data || []);
setDispatches(dispRes.data || []);
    } catch (err) {
      if (!silent) showNotification('error', `Error loading factory data: ${err.message}`);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => loadData(true), 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Handle Mark as Ordered
  const handleMarkOrdered = async (orderId) => {
    try {
      await api.materialOrders.updateStatus(orderId, 'Ordered');
      showNotification('success', `Order #${orderId} marked as 'Ordered'. Awaiting supplier shipment.`);
      loadData();