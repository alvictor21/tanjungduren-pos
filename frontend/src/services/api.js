import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

const csrfClient = axios.create({ withCredentials: true, withXSRFToken: true, headers: { Accept: 'application/json' } });
let csrfReady = false;
const ensureCsrf = async () => {
  if (csrfReady) return;
  const origin = new URL(api.defaults.baseURL, window.location.origin).origin;
  await csrfClient.get(`${origin}/sanctum/csrf-cookie`);
  csrfReady = true;
};

api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 419) csrfReady = false;
  return Promise.reject(error);
});

export async function login(credentials) {
  await ensureCsrf();
  const { data } = await api.post('/auth/login', credentials);
  return data;
}
export async function logout() { const { data } = await api.post('/auth/logout'); csrfReady = false; return data; }
export async function getCurrentUser() { const { data } = await api.get('/auth/me'); return data.user; }

const resource = (path) => ({
  async list(params) { const { data } = await api.get(path, { params }); return data; },
  async get(id) { const { data } = await api.get(`${path}/${id}`); return data; },
  async create(payload, config) { const { data } = await api.post(path, payload, config); return data; },
  async update(id, payload, config) { const { data } = await api.put(`${path}/${id}`, payload, config); return data; },
  async remove(id) { const { data } = await api.delete(`${path}/${id}`); return data; },
});

export const categoriesApi = resource('/categories');
export const productsApi = resource('/products');
export const ordersApi = {
  ...resource('/orders'),
  async pay(id, payload = {}) { const { data } = await api.post(`/orders/${id}/pay`, payload); return data; },
};
export const transactionsApi = resource('/transactions');
export const inventoryApi = resource('/inventory-movements');
export const reportsApi = resource('/reports');
export const workSessionsApi = {
  ...resource('/work-sessions'),
  async start() { const { data } = await api.post('/work-sessions/start'); return data; },
  async stop(id, payload = {}) { const { data } = await api.post(`/work-sessions/${id}/stop`, payload); return data; },
};

const uploadConfig = { headers: { 'Content-Type': 'multipart/form-data' } };
export const createProduct = (payload) => productsApi.create(toProductForm(payload), uploadConfig);
export const updateProduct = (id, payload) => {
  const form = toProductForm(payload);
  form.append('_method', 'PUT');
  return api.post(`/products/${id}`, form, uploadConfig).then(({ data }) => data);
};
function toProductForm(payload) {
  if (payload instanceof FormData) return payload;
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null || key === 'image_url' || (key === 'image' && value === '')) return;
    if (key === 'image' && typeof value === 'string' && value.startsWith('data:')) {
      const [meta, encoded] = value.split(',');
      const mime = meta.match(/data:(.*?);base64/)?.[1] || 'image/jpeg';
      const binary = atob(encoded); const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const ext = mime.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
      form.append('image', new File([bytes], `product.${ext}`, { type: mime }));
    } else if (key === 'image' && value instanceof File) form.append('image', value);
    else form.append(key === 'categoryId' ? 'category_id' : key === 'costPrice' ? 'cost_price' : key === 'price' ? 'sale_price' : key === 'stockQuantity' ? 'stock_quantity' : key === 'isActive' ? 'is_active' : key, value);
  });
  return form;
}

export function normalizeProduct(product) {
  return { ...product, id: product.id, code: product.product_code, categoryId: product.category_id, name: product.name, costPrice: product.cost_price, price: product.sale_price, image: product.image_url || (product.image_path ? `${new URL(api.defaults.baseURL, window.location.origin).origin}/storage/${product.image_path}` : ''), stockQuantity: product.stock_quantity };
}
export function normalizeCategory(category) { return { ...category, code: category.category_code, name: category.name }; }
export function normalizeOrder(order) {
  return { ...order, id: order.id, orderNumber: order.order_number, customerName: order.customer_name, createdAt: order.created_at, completedAt: order.paid_at, discount: order.discount_percent, tax: order.tax_percent, status: order.status, items: (order.items || []).map((item) => ({ ...item, productId: item.product_id, productName: item.product_name_snapshot, categoryId: item.category_id, categoryName: item.category_name_snapshot, unitPrice: Number(item.unit_price), costPrice: Number(item.cost_price_snapshot), quantity: item.quantity, itemDiscount: item.discount_value, discountType: item.discount_type })) };
}
export function toOrderPayload(order) {
  return { customer_name: order.customerName || 'Umum', status: order.status || 'active', discount_percent: Number(order.discount) || 0, tax_percent: Number(order.tax) || 0, items: (order.items || []).map((item) => ({ product_id: item.productId, quantity: item.quantity, discount_type: item.discountType || 'percent', discount_value: Number(item.itemDiscount) || 0 })) };
}
export { api };
export default api;
