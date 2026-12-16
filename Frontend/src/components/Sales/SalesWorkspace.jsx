import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import '../Phase1/workspace.css';
import './sales.css';

export default function SalesWorkspace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('plans');
  const [plans, setPlans] = useState([]);
  const [approvedBatches, setApprovedBatches] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dispatch Form State
  const [batchLookupId, setBatchLookupId] = useState('');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [formState, setFormState] = useState({
    customerName: '',
    address: '',
    transportDetails: '',
    quantity: '',
  });
  const [submittingDispatch, setSubmittingDispatch] = useState(false);

  // Notification Banner
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 6000);
  };

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [plansRes, approvedRes, dispatchRes] = await Promise.all([
        api.productionPlans.list().catch(() => ({ data: [] })),
        api.sales.listApprovedBatches().catch(() => ({ data: [] })),
        api.sales.listDispatches().catch(() => ({ data: [] })),
      ]);

      setPlans(plansRes.data || []);
      const approvedList = approvedRes.data || [];
      setApprovedBatches(approvedList);
      setDispatches(dispatchRes.data || []);

      // Keep selectedBatch synced if already chosen
      setSelectedBatch((prev) => {
        if (!prev) return null;
        return approvedList.find((b) => b.batchId === prev.batchId) || prev;
      });
    } catch (err) {
      if (!silent) showNotification('error', `Error loading sales data: ${err.message}`);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => loadData(true), 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Confirm Production Plan Completed
  const handleConfirmPlanCompletion = async (plan) => {
    try {
      await api.productionPlans.confirmCompletion(plan.planId);
      showNotification(
        'success',
        `Production Plan #${plan.planId} (${plan.product?.productName || 'Garments'}) updated to COMPLETED and reflected on General Manager portal.`
      );
      loadData();
    } catch (err) {
      showNotification('error', err.message);
    }
  };

  // Select a QC-approved batch to open in the Delivery Form
  const handlePrepareDelivery = (batch) => {
    setBatchLookupId(String(batch.batchId));
    setSelectedBatch(batch);
    setLookupError('');
    setFormState({
      customerName: '',
      address: '',
      transportDetails: '',
      quantity: batch.availableQuantity > 0 ? String(batch.availableQuantity) : '',
    });