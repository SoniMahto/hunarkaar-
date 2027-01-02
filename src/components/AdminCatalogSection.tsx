import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Edit3,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { CategoryTile, Product } from '../data/products';
import {
  deleteCategoryFromStore,
  deleteProductFromStore,
  getCategoryId,
  seedDefaultCatalogToSupabase,
  uploadCatalogImage,
  upsertCategoryInStore,
  upsertProductInStore,
} from '../data/catalogStore';
import { isSupabaseConfigured } from '../lib/supabase';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface AdminCatalogSectionProps {
  mode: 'products' | 'categories';
  products: Product[];
  categories: CategoryTile[];
  onCatalogUpdated: (next: { categories?: CategoryTile[]; products?: Product[] }) => void;
}

interface ProductFormState {
  id?: string;
  name: string;
  category: string;
  customCategory: string;
  price: string;
  originalPrice: string;
  badge: '' | NonNullable<Product['badge']>;
  description: string;
  yarnDetails: string;
  dimensions: string;
  colorsText: string;
  image: string;
  inStock: boolean;
  rating: number;
  reviews: number;
}

interface CategoryFormState {
  id?: string;
  title: string;
  subtitle: string;
  image: string;
}

const EMPTY_PRODUCT_FORM = (defaultCategory: string): ProductFormState => ({
  name: '',
  category: defaultCategory,
  customCategory: '',
  price: '',
  originalPrice: '',
  badge: 'Handmade',
  description: '',
  yarnDetails: '100% Soft Combed Cotton Yarn',
  dimensions: 'Standard Handmade Size',
  colorsText: 'Blush Pink, Warm Cream',
  image: '',
  inStock: true,
  rating: 5.0,
  reviews: 1,
});

const EMPTY_CATEGORY_FORM: CategoryFormState = {
  title: '',
  subtitle: '',
  image: '',
};

export function AdminCatalogSection({
  mode,
  products,
  categories,
  onCatalogUpdated,
}: AdminCatalogSectionProps) {
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(() =>
    EMPTY_PRODUCT_FORM(categories[0]?.title ?? 'Florals & Gifts')
  );
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(EMPTY_CATEGORY_FORM);

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEscapeKey(isProductModalOpen, () => setIsProductModalOpen(false));
  useEscapeKey(isCategoryModalOpen, () => setIsCategoryModalOpen(false));

  const handleImageFileChange = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'product' | 'category'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsUploadingImage(true);
    try {
      const url = await uploadCatalogImage(
        file,
        target === 'product' ? 'products' : 'categories'
      );
      if (target === 'product') {
        setProductForm((prev) => ({ ...prev, image: url }));
      } else {
        setCategoryForm((prev) => ({ ...prev, image: url }));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const openAddProduct = () => {
    setErrorMsg(null);
    setProductForm(EMPTY_PRODUCT_FORM(categories[0]?.title ?? 'Florals & Gifts'));
    setIsProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setErrorMsg(null);
    const hasCat = categories.some((c) => c.title === product.category);
    setProductForm({
      id: product.id,
      name: product.name,
      category: hasCat ? product.category : '__new__',
      customCategory: hasCat ? '' : product.category,
      price: String(product.price),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      badge: product.badge ?? '',
      description: product.description,
      yarnDetails: product.yarnDetails,
      dimensions: product.dimensions,
      colorsText: product.colors.join(', '),
      image: product.image,
      inStock: product.inStock,
      rating: product.rating,
      reviews: product.reviews,
    });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const chosenCategory =
      productForm.category === '__new__'
        ? productForm.customCategory.trim()
        : productForm.category.trim();

    if (!chosenCategory) {
      setErrorMsg('Please select or enter a category name.');
      return;
    }
    if (!productForm.image) {
      setErrorMsg('Please upload a product photo from your device.');
      return;
    }

    const parsedPrice = Math.max(1, Math.round(Number(productForm.price)));
    const parsedOriginal = productForm.originalPrice.trim()
      ? Math.round(Number(productForm.originalPrice))
      : undefined;

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg('Please enter a valid price.');
      return;
    }

    const colors = productForm.colorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setIsSaving(true);
    try {
      // If user typed a brand-new category inline, also add it to categories if missing
      const categoryExists = categories.some(
        (c) => c.title.toLowerCase() === chosenCategory.toLowerCase()
      );
      let updatedCategories = categories;
      if (!categoryExists) {
        const createdCat = await upsertCategoryInStore(
          {
            title: chosenCategory,
            subtitle: 'Handmade crochet collection',
            image: productForm.image,
          },
          categories.length
        );
        updatedCategories = [...categories, createdCat];
      }

      const saved = await upsertProductInStore({
        id: productForm.id ?? '',
        name: productForm.name,
        category: chosenCategory,
        price: parsedPrice,
        originalPrice:
          parsedOriginal && parsedOriginal > parsedPrice ? parsedOriginal : undefined,
        rating: productForm.rating,
        reviews: productForm.reviews,
        badge: productForm.badge || undefined,
        description: productForm.description,
        yarnDetails: productForm.yarnDetails,
        dimensions: productForm.dimensions,
        colors: colors.length > 0 ? colors : ['Classic'],
        image: productForm.image,
        inStock: productForm.inStock,
      });

      const exists = products.some((p) => p.id === saved.id);
      const updatedProducts = exists
        ? products.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...products];

      onCatalogUpdated({
        categories: updatedCategories,
        products: updatedProducts,
      });
      setIsProductModalOpen(false);
      setSuccessMsg(
        exists ? `"${saved.name}" updated!` : `"${saved.name}" added to your store!`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}" from your store?`)) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await deleteProductFromStore(product.id);
      onCatalogUpdated({
        products: products.filter((p) => p.id !== product.id),
      });
      setSuccessMsg(`"${product.name}" deleted.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const openAddCategory = () => {
    setErrorMsg(null);
    setCategoryForm(EMPTY_CATEGORY_FORM);
    setIsCategoryModalOpen(true);
  };

  const openEditCategory = (cat: CategoryTile) => {
    setErrorMsg(null);
    setCategoryForm({
      id: getCategoryId(cat),
      title: cat.title,
      subtitle: cat.subtitle,
      image: cat.image,
    });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!categoryForm.title.trim()) {
      setErrorMsg('Please enter a category name.');
      return;
    }
    if (!categoryForm.image) {
      setErrorMsg('Please upload a category image from your device.');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await upsertCategoryInStore(
        {
          id: categoryForm.id,
          title: categoryForm.title.trim(),
          subtitle: categoryForm.subtitle.trim() || 'Handmade crochet collection',
          image: categoryForm.image,
        },
        categories.length
      );

      const exists = categories.some((c) => getCategoryId(c) === getCategoryId(saved));
      const updatedCategories = exists
        ? categories.map((c) => (getCategoryId(c) === getCategoryId(saved) ? saved : c))
        : [...categories, saved];

      onCatalogUpdated({ categories: updatedCategories });
      setIsCategoryModalOpen(false);
      setSuccessMsg(
        exists ? `Category "${saved.title}" updated!` : `Category "${saved.title}" added!`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: CategoryTile) => {
    if (!window.confirm(`Delete category "${cat.title}"?`)) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const id = getCategoryId(cat);
      await deleteCategoryFromStore(id);
      onCatalogUpdated({
        categories: categories.filter((c) => getCategoryId(c) !== id),
      });
      setSuccessMsg(`Category "${cat.title}" deleted.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  const handleSeedToSupabase = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSeeding(true);
    try {
      const seeded = await seedDefaultCatalogToSupabase();
      onCatalogUpdated(seeded);
      setSuccessMsg('Starter products & categories synced to Supabase!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to sync starter catalog.');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <section className="admin-catalog-wrap">
      <div className="admin-catalog-header">
        <div>
          <h2>
            {mode === 'products'
              ? `Store Products (${products.length})`
              : `Shop Categories (${categories.length})`}
          </h2>
          <p className="admin-sub-note">
            {mode === 'products'
              ? 'Add new crochet creations, upload photos from your device, and edit prices or descriptions.'
              : 'Create or update categories — changes appear immediately in "Shop Our Categories" and filter tabs.'}
          </p>
        </div>

        <div className="admin-catalog-actions">
          {isSupabaseConfigured && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleSeedToSupabase}
              disabled={isSeeding}
            >
              {isSeeding ? 'Syncing...' : 'Sync Starter Catalog'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-brown"
            onClick={mode === 'products' ? openAddProduct : openAddCategory}
          >
            <Plus size={16} /> {mode === 'products' ? 'Add New Product' : 'Add New Category'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="admin-error-banner" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="admin-success-banner" role="status">
          <span>{successMsg}</span>
        </div>
      )}

      {mode === 'products' ? (
        <div className="admin-catalog-grid">
          {products.map((product) => (
            <article className="admin-catalog-card" key={product.id}>
              <div className="admin-catalog-thumb">
                <img src={product.image} alt={product.name} />
                {product.badge && <span className="product-badge">{product.badge}</span>}
              </div>
              <div className="admin-catalog-body">
                <span className="admin-muted-small">{product.category}</span>
                <h3>{product.name}</h3>
                <p className="admin-catalog-desc">{product.description}</p>
                <div className="admin-catalog-price-row">
                  <strong>₹{product.price}</strong>
                  {product.originalPrice && (
                    <span className="price-old">₹{product.originalPrice}</span>
                  )}
                  <span className={`admin-stock-pill ${product.inStock ? 'in' : 'out'}`}>
                    {product.inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>
                <div className="admin-catalog-card-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => openEditProduct(product)}
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline admin-delete-btn"
                    onClick={() => void handleDeleteProduct(product)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-catalog-grid">
          {categories.map((cat) => (
            <article className="admin-catalog-card" key={getCategoryId(cat)}>
              <div className="admin-catalog-thumb">
                <img src={cat.image} alt={cat.title} />
              </div>
              <div className="admin-catalog-body">
                <h3>{cat.title}</h3>
                <p className="admin-catalog-desc">{cat.subtitle}</p>
                <div className="admin-catalog-card-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => openEditCategory(cat)}
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline admin-delete-btn"
                    onClick={() => void handleDeleteCategory(cat)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {isProductModalOpen && (
        <div className="modal-overlay" onClick={() => setIsProductModalOpen(false)}>
          <div
            className="modal-card admin-form-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={productForm.id ? 'Edit Product' : 'Add New Product'}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setIsProductModalOpen(false)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--brown)' }}>
              {productForm.id ? 'Edit Product' : 'Add New Product'}
            </h2>

            <form onSubmit={handleSaveProduct} className="form-grid" style={{ marginTop: '14px' }}>
              <div className="field">
                <label>Product Photo (Upload from Device)</label>
                <div className="admin-upload-row">
                  <div className="admin-upload-preview">
                    {productForm.image ? (
                      <img src={productForm.image} alt="Product preview" />
                    ) : (
                      <ImagePlus size={26} color="#9B7A6F" />
                    )}
                  </div>
                  <label className="btn btn-outline admin-upload-btn">
                    {isUploadingImage ? (
                      <>
                        <Loader2 size={15} className="spin" /> Uploading...
                      </>
                    ) : (
                      <>
                        <Upload size={15} /> Choose Photo from Device
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={isUploadingImage}
                      onChange={(e) => void handleImageFileChange(e, 'product')}
                    />
                  </label>
                </div>
              </div>

              <div className="field">
                <label htmlFor="prod-name">Product Name</label>
                <input
                  id="prod-name"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Lavender Crochet Tote Bag"
                />
              </div>

              <div className="admin-two-col">
                <div className="field">
                  <label htmlFor="prod-category">Category</label>
                  <select
                    id="prod-category"
                    value={productForm.category}
                    onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {categories.map((cat) => (
                      <option key={getCategoryId(cat)} value={cat.title}>
                        {cat.title}
                      </option>
                    ))}
                    <option value="__new__">+ Add New Category...</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="prod-badge">Badge (Optional)</label>
                  <select
                    id="prod-badge"
                    value={productForm.badge}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        badge: e.target.value as ProductFormState['badge'],
                      }))
                    }
                  >
                    <option value="">None</option>
                    <option value="Best Seller">Best Seller</option>
                    <option value="Handmade">Handmade</option>
                    <option value="New">New</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
              </div>

              {productForm.category === '__new__' && (
                <div className="field">
                  <label htmlFor="prod-new-cat">New Category Name</label>
                  <input
                    id="prod-new-cat"
                    required
                    value={productForm.customCategory}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, customCategory: e.target.value }))
                    }
                    placeholder="e.g. Bags & Totes"
                  />
                </div>
              )}

              <div className="admin-two-col">
                <div className="field">
                  <label htmlFor="prod-price">Price (₹)</label>
                  <input
                    id="prod-price"
                    type="number"
                    min={1}
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="e.g. 599"
                  />
                </div>

                <div className="field">
                  <label htmlFor="prod-orig-price">Original / MRP Price (₹, optional)</label>
                  <input
                    id="prod-orig-price"
                    type="number"
                    min={1}
                    value={productForm.originalPrice}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, originalPrice: e.target.value }))
                    }
                    placeholder="e.g. 749"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="prod-desc">Product Description</label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  required
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Describe the yarn, craftsmanship, and gift appeal..."
                />
              </div>

              <div className="admin-two-col">
                <div className="field">
                  <label htmlFor="prod-yarn">Yarn / Material Details</label>
                  <input
                    id="prod-yarn"
                    value={productForm.yarnDetails}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, yarnDetails: e.target.value }))
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="prod-size">Dimensions / Size</label>
                  <input
                    id="prod-size"
                    value={productForm.dimensions}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, dimensions: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="prod-colors">Available Shades (comma separated)</label>
                <input
                  id="prod-colors"
                  value={productForm.colorsText}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, colorsText: e.target.value }))
                  }
                  placeholder="e.g. Blush Pink, Warm Cream, Sage Green"
                />
              </div>

              <label className="admin-checkbox-row">
                <input
                  type="checkbox"
                  checked={productForm.inStock}
                  onChange={(e) =>
                    setProductForm((p) => ({ ...p, inStock: e.target.checked }))
                  }
                />
                <span>Available in stock (visible for customers to order)</span>
              </label>

              {errorMsg && <p className="admin-auth-error">{errorMsg}</p>}

              <div className="admin-detail-actions">
                <button
                  type="submit"
                  className="btn btn-brown"
                  disabled={isSaving || isUploadingImage}
                >
                  {isSaving
                    ? 'Saving...'
                    : productForm.id
                      ? 'Save Changes'
                      : 'Add Product to Store'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsProductModalOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {isCategoryModalOpen && (
        <div className="modal-overlay" onClick={() => setIsCategoryModalOpen(false)}>
          <div
            className="modal-card admin-form-modal"
            style={{ width: 'min(520px, 100%)' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={categoryForm.id ? 'Edit Category' : 'Add New Category'}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setIsCategoryModalOpen(false)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--brown)' }}>
              {categoryForm.id ? 'Edit Category' : 'Add New Category'}
            </h2>

            <form
              onSubmit={handleSaveCategory}
              className="form-grid"
              style={{ marginTop: '14px' }}
            >
              <div className="field">
                <label>Category Photo (Upload from Device)</label>
                <div className="admin-upload-row">
                  <div className="admin-upload-preview">
                    {categoryForm.image ? (
                      <img src={categoryForm.image} alt="Category preview" />
                    ) : (
                      <ImagePlus size={26} color="#9B7A6F" />
                    )}
                  </div>
                  <label className="btn btn-outline admin-upload-btn">
                    {isUploadingImage ? (
                      <>
                        <Loader2 size={15} className="spin" /> Uploading...
                      </>
                    ) : (
                      <>
                        <Upload size={15} /> Choose Photo from Device
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={isUploadingImage}
                      onChange={(e) => void handleImageFileChange(e, 'category')}
                    />
                  </label>
                </div>
              </div>

              <div className="field">
                <label htmlFor="cat-title">Category Name</label>
                <input
                  id="cat-title"
                  required
                  value={categoryForm.title}
                  onChange={(e) => setCategoryForm((c) => ({ ...c, title: e.target.value }))}
                  placeholder="e.g. Bags & Totes"
                />
              </div>

              <div className="field">
                <label htmlFor="cat-subtitle">Short Subtitle</label>
                <input
                  id="cat-subtitle"
                  value={categoryForm.subtitle}
                  onChange={(e) => setCategoryForm((c) => ({ ...c, subtitle: e.target.value }))}
                  placeholder="e.g. Everyday handmade crochet totes"
                />
              </div>

              {errorMsg && <p className="admin-auth-error">{errorMsg}</p>}

              <div className="admin-detail-actions">
                <button
                  type="submit"
                  className="btn btn-brown"
                  disabled={isSaving || isUploadingImage}
                >
                  {isSaving
                    ? 'Saving...'
                    : categoryForm.id
                      ? 'Save Category'
                      : 'Add Category'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setIsCategoryModalOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
