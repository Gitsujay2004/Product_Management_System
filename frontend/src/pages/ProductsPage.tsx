import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Star,
  Eye,
} from 'lucide-react';
import { categoriesApi, productImagesApi, productsApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import type { Category, Pagination, Product } from '../types/api';

interface ProductFormState {
  name: string;
  price: string;
  stock: string;
  status: string;
  description: string;
  sku: string;
  category_id: string;
  initialImageUrl: string;
}

const emptyForm: ProductFormState = {
  name: '',
  price: '0.00',
  stock: '0',
  status: 'active',
  description: '',
  sku: '',
  category_id: '',
  initialImageUrl: '',
};

export function ProductsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
    has_next: false,
    has_previous: false,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'created_at' | 'name' | 'price' | 'stock'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  // Detail & Images Modal
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImagePrimary, setNewImagePrimary] = useState(false);
  const [imageSubmitting, setImageSubmitting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const list = await categoriesApi.list();
      setCategories(list);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load categories'), 'error');
    }
  }, [showToast]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productsApi.list({
        page,
        limit: 10,
        search: search.trim() || undefined,
        category_id: categoryId || undefined,
        status: statusFilter || undefined,
        min_price: minPrice || undefined,
        max_price: maxPrice || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setProducts(res.data);
      setPagination(res.pagination);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load products'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, statusFilter, minPrice, maxPrice, sortBy, sortOrder, showToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categoryNameById = (id: string) =>
    categories.find((c) => c.id === id)?.name || 'Uncategorized';

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...emptyForm,
      category_id: categories[0]?.id || '',
    });
    setFormOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      price: String(product.price),
      stock: String(product.stock),
      status: product.status,
      description: product.description || '',
      sku: product.sku,
      category_id: product.category_id,
      initialImageUrl: '',
    });
    setFormOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingProduct) {
        await productsApi.update(editingProduct.id, {
          name: form.name,
          price: Number(form.price),
          stock: Number(form.stock),
          status: form.status,
          description: form.description,
          sku: form.sku,
          category_id: form.category_id,
        });
        showToast('Product updated successfully', 'success');
      } else {
        await productsApi.create({
          name: form.name,
          price: Number(form.price),
          stock: Number(form.stock),
          status: form.status,
          description: form.description,
          sku: form.sku,
          category_id: form.category_id,
          images: form.initialImageUrl.trim()
            ? [{ url: form.initialImageUrl.trim(), is_primary: true }]
            : [],
        });
        showToast('Product created successfully', 'success');
      }
      setFormOpen(false);
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save product'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete product "${product.name}"?`)) return;
    try {
      await productsApi.remove(product.id);
      showToast('Product deleted', 'success');
      if (selectedProduct?.id === product.id) {
        setSelectedProduct(null);
      }
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete product'), 'error');
    }
  };

  const refreshSelectedProduct = async (id: string) => {
    const fresh = await productsApi.getById(id);
    setSelectedProduct(fresh);
    await loadProducts();
  };

  const handleAddImage = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !newImageUrl.trim()) return;
    setImageSubmitting(true);
    try {
      await productImagesApi.create({
        product_id: selectedProduct.id,
        url: newImageUrl.trim(),
        is_primary: newImagePrimary,
      });
      setNewImageUrl('');
      setNewImagePrimary(false);
      showToast('Image added', 'success');
      await refreshSelectedProduct(selectedProduct.id);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add image'), 'error');
    } finally {
      setImageSubmitting(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!selectedProduct) return;
    try {
      await productImagesApi.remove(imageId);
      showToast('Image removed', 'success');
      await refreshSelectedProduct(selectedProduct.id);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to remove image'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Products</h1>
          <p className="text-sm text-slate-400 mt-1">
            Search, filter, sort, and manage product inventory
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition self-start"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by product name..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setPage(1);
            setCategoryId(e.target.value);
          }}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="draft">Draft</option>
        </select>

        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            step="0.01"
            value={minPrice}
            onChange={(e) => {
              setPage(1);
              setMinPrice(e.target.value);
            }}
            placeholder="Min $"
            className="w-1/2 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={maxPrice}
            onChange={(e) => {
              setPage(1);
              setMaxPrice(e.target.value);
            }}
            placeholder="Max $"
            className="w-1/2 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="w-2/3 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="created_at">Newest</option>
            <option value="name">Name</option>
            <option value="price">Price</option>
            <option value="stock">Stock</option>
          </select>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
            className="w-1/3 rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="desc">Desc</option>
            <option value="asc">Asc</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-6 py-3.5 font-medium">Product</th>
                <th className="px-6 py-3.5 font-medium">Category</th>
                <th className="px-6 py-3.5 font-medium">SKU</th>
                <th className="px-6 py-3.5 font-medium">Price</th>
                <th className="px-6 py-3.5 font-medium">Stock</th>
                <th className="px-6 py-3.5 font-medium">Status</th>
                <th className="px-6 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    Loading products...
                  </td>
                </tr>
              )}
              {!loading && products.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    No matching products found.
                  </td>
                </tr>
              )}
              {!loading &&
                products.map((product) => {
                  const thumb =
                    product.images.find((i) => i.is_primary)?.url || product.images[0]?.url;
                  return (
                    <tr key={product.id} className="hover:bg-slate-800/40 transition">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg border border-slate-700 bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="h-4 w-4 text-slate-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-white">{product.name}</p>
                            <p className="text-xs text-slate-400 line-clamp-1 max-w-xs">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-slate-300">
                        {categoryNameById(product.category_id)}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-400">
                        {product.sku}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-white">${product.price}</td>
                      <td className="px-6 py-3.5 text-slate-300">{product.stock}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            product.status.toLowerCase() === 'active'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedProduct(product)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                            title="View details & images"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => openEditModal(product)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-indigo-300 transition"
                                title="Edit product"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition"
                                title="Delete product"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-800 px-6 py-3.5 text-sm text-slate-400">
          <span>
            Showing page {pagination.page} of {Math.max(pagination.total_pages, 1)} ({pagination.total}{' '}
            total)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={!pagination.has_previous}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <button
              disabled={!pagination.has_next}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProduct ? 'Edit Product' : 'Create Product'}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">SKU</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Price ($)</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Stock</label>
              <input
                type="number"
                required
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
              <select
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="" disabled>
                  Select category
                </option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Status</label>
              <select
                required
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
                <option value="draft">draft</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {!editingProduct && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Primary Image URL (optional)
              </label>
              <input
                type="url"
                value={form.initialImageUrl}
                onChange={(e) => setForm({ ...form, initialImageUrl: e.target.value })}
                placeholder="https://example.com/product.jpg"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
            >
              {submitting ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Product Details & Image Manager Modal */}
      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.name || 'Product Details'}
        maxWidthClass="max-w-2xl"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-slate-950 p-4 border border-slate-800 text-sm">
              <div>
                <p className="text-xs text-slate-400">Price</p>
                <p className="font-semibold text-white mt-0.5">${selectedProduct.price}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Stock</p>
                <p className="font-semibold text-white mt-0.5">{selectedProduct.stock}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">SKU</p>
                <p className="font-mono text-xs text-slate-200 mt-1">{selectedProduct.sku}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Category</p>
                <p className="text-slate-200 mt-0.5">
                  {categoryNameById(selectedProduct.category_id)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Description
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed">
                {selectedProduct.description || 'No description'}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Images ({selectedProduct.images.length})
              </h4>

              {selectedProduct.images.length === 0 ? (
                <p className="text-sm text-slate-500">No images attached to this product.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedProduct.images.map((img) => (
                    <div
                      key={img.id}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-3 flex items-center gap-3"
                    >
                      <img
                        src={img.url}
                        alt={selectedProduct.name}
                        className="h-14 w-14 rounded-lg object-cover border border-slate-800 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-300 truncate">{img.url}</p>
                        {img.is_primary && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 mt-1">
                            <Star className="h-3 w-3 fill-amber-300" />
                            Primary
                          </span>
                        )}
                      </div>
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteImage(img.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition"
                          title="Delete image"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isAdmin && (
                <form
                  onSubmit={handleAddImage}
                  className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
                >
                  <input
                    type="url"
                    required
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="https://example.com/new-image.jpg"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-300 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newImagePrimary}
                      onChange={(e) => setNewImagePrimary(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950"
                    />
                    Primary
                  </label>
                  <button
                    type="submit"
                    disabled={imageSubmitting}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition shrink-0"
                  >
                    {imageSubmitting ? 'Adding...' : 'Add Image'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
