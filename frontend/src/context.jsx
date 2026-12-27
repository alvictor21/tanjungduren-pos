import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
/* eslint-disable react-refresh/only-export-components */
import {
  categoriesApi, productsApi, ordersApi, createProduct as apiCreateProduct,
  updateProduct as apiUpdateProduct, normalizeCategory, normalizeOrder, normalizeProduct, toOrderPayload,
} from './services/api';

const POSContext = createContext(null);
export const usePOS = () => useContext(POSContext);
const unwrap = (result) => Array.isArray(result) ? result : result?.data || [];

export function POSProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrdersState] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [loading, setLoading] = useState(true);
  const ordersRef = useRef([]);
  const productsRef = useRef([]);
  const categoriesRef = useRef([]);
  const activeRef = useRef('');
  const orderQueuesRef = useRef({});
  const orderVersionsRef = useRef({});
  const assignOrders = (next) => { ordersRef.current = next; setOrdersState(next); };

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [productResult, categoryResult, orderResult] = await Promise.all([
        productsApi.list({ per_page: 100 }), categoriesApi.list({ per_page: 100 }), ordersApi.list({ per_page: 100 }),
      ]);
      const nextProducts = unwrap(productResult).map(normalizeProduct);
      const nextCategories = unwrap(categoryResult).map(normalizeCategory);
      const nextOrders = unwrap(orderResult).map(normalizeOrder);
      productsRef.current = nextProducts; categoriesRef.current = nextCategories;
      assignOrders(nextOrders);
      setProducts(nextProducts); setCategories(nextCategories);
      const savedActive = sessionStorage.getItem('td-active-order');
      const active = nextOrders.find((order) => String(order.id) === savedActive && ['active', 'saved'].includes(order.status)) || nextOrders.find((order) => order.status === 'active');
      const id = active ? active.id : '';
      activeRef.current = id; setActiveId(id);
      return true;
    } catch (error) {
      console.error('Gagal menyinkronkan data POS:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial backend hydration is intentionally started from the provider effect.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { refresh().catch(() => {}); }, [refresh]);

  const selectActive = (id) => {
    activeRef.current = id || '';
    setActiveId(id || '');
    if (id) sessionStorage.setItem('td-active-order', String(id)); else sessionStorage.removeItem('td-active-order');
  };

  const addProduct = async (data) => {
    const created = normalizeProduct(await apiCreateProduct({ name: data.name, categoryId: data.categoryId, costPrice: data.costPrice, price: data.price, image: data.image }));
    const next = [...productsRef.current, created]; productsRef.current = next; setProducts(next); return created;
  };
  const updateProduct = async (id, updates) => {
    const updated = normalizeProduct(await apiUpdateProduct(id, { name: updates.name, categoryId: updates.categoryId, costPrice: updates.costPrice, price: updates.price, image: updates.image }));
    const next = productsRef.current.map((product) => String(product.id) === String(id) ? updated : product); productsRef.current = next; setProducts(next); return updated;
  };
  const deleteProduct = async (id) => { await productsApi.remove(id); const next = productsRef.current.filter((product) => String(product.id) !== String(id)); productsRef.current = next; setProducts(next); };
  const addCategory = async (name) => {
    const category = normalizeCategory(await categoriesApi.create({ name }));
    const next = [...categoriesRef.current, category]; categoriesRef.current = next; setCategories(next); return category;
  };
  const updateCategory = async (id, name) => {
    const category = normalizeCategory(await categoriesApi.update(id, { name }));
    const next = categoriesRef.current.map((entry) => String(entry.id) === String(id) ? category : entry); categoriesRef.current = next; setCategories(next); return category;
  };
  const deleteCategory = async (id) => { await categoriesApi.remove(id); const next = categoriesRef.current.filter((category) => String(category.id) !== String(id)); categoriesRef.current = next; setCategories(next); };

  const create = async () => {
    const order = normalizeOrder(await ordersApi.create({ customer_name: 'Umum', items: [] }));
    assignOrders([order, ...ordersRef.current]); selectActive(order.id); return order.id;
  };
  const saveOrder = async (id, nextOrder) => {
    const optimistic = { ...nextOrder, id, items: [...(nextOrder.items || [])] };
    assignOrders(ordersRef.current.map((order) => String(order.id) === String(id) ? optimistic : order));
    const version = (orderVersionsRef.current[id] || 0) + 1;
    orderVersionsRef.current[id] = version;
    const previous = orderQueuesRef.current[id] || Promise.resolve();
    const request = previous.catch(() => {}).then(() => ordersApi.update(id, toOrderPayload(optimistic)));
    orderQueuesRef.current[id] = request;
    try {
      const updated = normalizeOrder(await request);
      if (orderVersionsRef.current[id] === version) {
        assignOrders(ordersRef.current.map((order) => String(order.id) === String(id) ? updated : order));
      }
      return updated;
    } finally {
      if (orderQueuesRef.current[id] === request) delete orderQueuesRef.current[id];
    }
  };
  const add = async (product) => {
    let order = ordersRef.current.find((entry) => String(entry.id) === String(activeRef.current) && ['active', 'saved'].includes(entry.status));
    if (!order) {
      const created = normalizeOrder(await ordersApi.create({
        customer_name: 'Umum', status: 'active', discount_percent: 0, tax_percent: 0,
        items: [{ product_id: product.id, quantity: 1, discount_type: 'percent', discount_value: 0 }],
      }));
      assignOrders([created, ...ordersRef.current]); selectActive(created.id);
      return created;
    }
    const existing = order.items.find((item) => String(item.productId) === String(product.id));
    const items = existing ? order.items.map((item) => String(item.productId) === String(product.id) ? { ...item, quantity: item.quantity + 1 } : item) : [...order.items, { productId: product.id, productName: product.name, categoryId: product.categoryId, categoryName: categoriesRef.current.find((category) => String(category.id) === String(product.categoryId))?.name, quantity: 1, unitPrice: Number(product.price) || 0, costPrice: Number(product.costPrice) || 0 }];
    await saveOrder(order.id, { ...order, status: 'active', items });
  };
  const update = async (id, productId, delta) => {
    const order = ordersRef.current.find((entry) => String(entry.id) === String(id)); if (!order) return;
    const items = order.items.map((item) => String(item.productId) === String(productId) ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0);
    await saveOrder(id, { ...order, items });
  };
  const remove = async (id, productId) => {
    const order = ordersRef.current.find((entry) => String(entry.id) === String(id)); if (!order) return;
    await saveOrder(id, { ...order, items: order.items.filter((item) => String(item.productId) !== String(productId)) });
  };
  const clear = async (id) => {
    const order = ordersRef.current.find((entry) => String(entry.id) === String(id));
    if (!order) return;
    const saved = await saveOrder(id, { ...order, status: 'saved' });
    if (String(activeRef.current) === String(id)) selectActive('');
    return saved;
  };
  const deleteOrder = async (id) => {
    await ordersApi.remove(id);
    const next = ordersRef.current.filter((order) => String(order.id) !== String(id)); assignOrders(next);
    if (String(activeRef.current) === String(id)) selectActive(next.find((order) => order.status === 'active')?.id || '');
  };
  const setOrders = (updater) => {
    const next = typeof updater === 'function' ? updater(ordersRef.current) : updater;
    const previous = ordersRef.current;
    assignOrders(next);
    next.forEach((order) => {
      const old = previous.find((entry) => String(entry.id) === String(order.id));
      if (old && JSON.stringify(old) !== JSON.stringify(order) && order.status === 'active') saveOrder(order.id, order).catch((error) => console.error('Gagal menyimpan order:', error));
    });
  };
  const subtotal = (order) => order?.items.reduce((sum, item) => {
    const discount = Number(item.itemDiscount) || 0;
    const unit = item.discountType === 'idr' ? Math.max(0, item.unitPrice - discount) : Math.max(0, item.unitPrice * (1 - discount / 100));
    return sum + unit * item.quantity;
  }, 0) || 0;
  const total = (order) => {
    const afterDiscount = Math.max(0, subtotal(order) * (1 - (Number(order?.discount) || 0) / 100));
    return Math.round(afterDiscount * (1 + (Number(order?.tax) || 0) / 100));
  };
  const pay = async (id) => {
    const pendingSave = orderQueuesRef.current[id];
    if (pendingSave) await pendingSave;
    await ordersApi.pay(id);
    const next = ordersRef.current.map((order) => String(order.id) === String(id) ? { ...order, status: 'completed', completedAt: new Date().toISOString() } : order);
    assignOrders(next); selectActive(next.find((order) => order.status === 'active')?.id || '');
  };

  const value = { products, categories, orders, activeId, setActiveId: selectActive, loading, refresh, create, add, update, remove, clear, deleteOrder, subtotal, total, pay, setOrders, addProduct, updateProduct, deleteProduct, addCategory, updateCategory, deleteCategory };
  return <POSContext.Provider value={value}>{children}</POSContext.Provider>;
}
