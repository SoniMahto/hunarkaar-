import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  CATEGORY_TILES,
  PRODUCTS,
  type CategoryTile,
  type Product,
} from './products';

const STORAGE_KEYS = {
  categories: 'hunarkaar_categories_v1',
  products: 'hunarkaar_products_v1',
};

interface SupabaseCategoryRow {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  sort_order: number;
}

interface SupabaseProductRow {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price: number | null;
  rating: number;
  reviews: number;
  badge: Product['badge'] | null;
  description: string;
  yarn_details: string;
  dimensions: string;
  colors: string[];
  image: string;
  in_stock: boolean;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getCategoryId(cat: CategoryTile): string {
  return cat.id || `cat-${slugify(cat.title)}`;
}

function mapCategoryRow(row: SupabaseCategoryRow): CategoryTile {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    image: row.image,
  };
}

function mapProductRow(row: SupabaseProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    originalPrice: row.original_price ? Number(row.original_price) : undefined,
    rating: Number(row.rating ?? 5),
    reviews: Number(row.reviews ?? 0),
    badge: row.badge ?? undefined,
    description: row.description,
    yarnDetails: row.yarn_details,
    dimensions: row.dimensions,
    colors: Array.isArray(row.colors) && row.colors.length > 0 ? row.colors : ['Classic'],
    image: row.image,
    inStock: row.in_stock,
  };
}

export function loadLocalCategories(): CategoryTile[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.categories);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(CATEGORY_TILES));
      return CATEGORY_TILES;
    }
    const parsed = JSON.parse(raw) as CategoryTile[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : CATEGORY_TILES;
  } catch {
    return CATEGORY_TILES;
  }
}

export function saveLocalCategories(categories: CategoryTile[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalProducts(): Product[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.products);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(PRODUCTS));
      return PRODUCTS;
    }
    const parsed = JSON.parse(raw) as Product[];
    return Array.isArray(parsed) ? parsed : PRODUCTS;
  } catch {
    return PRODUCTS;
  }
}

export function saveLocalProducts(products: Product[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchCatalog(): Promise<{
  categories: CategoryTile[];
  products: Product[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      categories: loadLocalCategories(),
      products: loadLocalProducts(),
    };
  }

  const [catRes, prodRes] = await Promise.all([
    supabase.from('categories').select('*').order('sort_order', { ascending: true }),
    supabase.from('products').select('*').order('created_at', { ascending: false }),
  ]);

  if (catRes.error || prodRes.error) {
    return {
      categories: loadLocalCategories(),
      products: loadLocalProducts(),
    };
  }

  const remoteCategories = (catRes.data as SupabaseCategoryRow[]).map(mapCategoryRow);
  const remoteProducts = (prodRes.data as SupabaseProductRow[]).map(mapProductRow);

  // If Supabase tables exist but are empty on first setup, fall back to built-in defaults
  return {
    categories: remoteCategories.length > 0 ? remoteCategories : CATEGORY_TILES,
    products: remoteProducts.length > 0 ? remoteProducts : PRODUCTS,
  };
}

export async function upsertCategoryInStore(
  category: CategoryTile,
  sortOrder = 0
): Promise<CategoryTile> {
  const normalized: CategoryTile = {
    id: getCategoryId(category),
    title: category.title.trim(),
    subtitle: category.subtitle.trim() || 'Handmade crochet collection',
    image: category.image,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('categories')
      .upsert(
        {
          id: normalized.id,
          title: normalized.title,
          subtitle: normalized.subtitle,
          image: normalized.image,
          sort_order: sortOrder,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error) {
      if (error.message.includes('schema cache') || error.message.includes('does not exist')) {
        throw new Error(
          'Supabase table "public.categories" not found. Please run supabase/schema.sql in your Supabase SQL Editor.'
        );
      }
      throw new Error(error.message);
    }

    return mapCategoryRow(data as SupabaseCategoryRow);
  }

  const current = loadLocalCategories();
  const exists = current.some((c) => getCategoryId(c) === normalized.id);
  const updated = exists
    ? current.map((c) => (getCategoryId(c) === normalized.id ? normalized : c))
    : [...current, normalized];
  saveLocalCategories(updated);
  return normalized;
}

export async function deleteCategoryFromStore(categoryId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('categories').delete().eq('id', categoryId);
    if (error) {
      throw new Error(error.message);
    }
    return;
  }

  const current = loadLocalCategories();
  saveLocalCategories(current.filter((c) => getCategoryId(c) !== categoryId));
}

export async function upsertProductInStore(product: Product): Promise<Product> {
  const normalized: Product = {
    ...product,
    id: product.id || `prod-${slugify(product.name)}-${Date.now().toString(36)}`,
    name: product.name.trim(),
    category: product.category.trim(),
    description: product.description.trim(),
    yarnDetails: product.yarnDetails.trim() || '100% Soft Combed Cotton Yarn',
    dimensions: product.dimensions.trim() || 'Standard Handmade Size',
    colors: product.colors.length > 0 ? product.colors : ['Classic'],
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('products')
      .upsert(
        {
          id: normalized.id,
          name: normalized.name,
          category: normalized.category,
          price: normalized.price,
          original_price: normalized.originalPrice ?? null,
          rating: normalized.rating,
          reviews: normalized.reviews,
          badge: normalized.badge ?? null,
          description: normalized.description,
          yarn_details: normalized.yarnDetails,
          dimensions: normalized.dimensions,
          colors: normalized.colors,
          image: normalized.image,
          in_stock: normalized.inStock,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error) {
      if (error.message.includes('schema cache') || error.message.includes('does not exist')) {
        throw new Error(
          'Supabase table "public.products" not found. Please run supabase/schema.sql in your Supabase SQL Editor.'
        );
      }
      throw new Error(error.message);
    }

    return mapProductRow(data as SupabaseProductRow);
  }

  const current = loadLocalProducts();
  const exists = current.some((p) => p.id === normalized.id);
  const updated = exists
    ? current.map((p) => (p.id === normalized.id ? normalized : p))
    : [normalized, ...current];
  saveLocalProducts(updated);
  return normalized;
}

export async function deleteProductFromStore(productId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) {
      throw new Error(error.message);
    }
    return;
  }

  const current = loadLocalProducts();
  saveLocalProducts(current.filter((p) => p.id !== productId));
}

export async function seedDefaultCatalogToSupabase(): Promise<{
  categories: CategoryTile[];
  products: Product[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { categories: CATEGORY_TILES, products: PRODUCTS };
  }

  const catPayload = CATEGORY_TILES.map((c, idx) => ({
    id: getCategoryId(c),
    title: c.title,
    subtitle: c.subtitle,
    image: c.image,
    sort_order: idx,
  }));

  const prodPayload = PRODUCTS.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    original_price: p.originalPrice ?? null,
    rating: p.rating,
    reviews: p.reviews,
    badge: p.badge ?? null,
    description: p.description,
    yarn_details: p.yarnDetails,
    dimensions: p.dimensions,
    colors: p.colors,
    image: p.image,
    in_stock: p.inStock,
  }));

  const [catRes, prodRes] = await Promise.all([
    supabase.from('categories').upsert(catPayload, { onConflict: 'id' }).select('*'),
    supabase.from('products').upsert(prodPayload, { onConflict: 'id' }).select('*'),
  ]);

  if (catRes.error) throw new Error(catRes.error.message);
  if (prodRes.error) throw new Error(prodRes.error.message);

  return {
    categories: (catRes.data as SupabaseCategoryRow[]).map(mapCategoryRow),
    products: (prodRes.data as SupabaseProductRow[]).map(mapProductRow),
  };
}

/**
 * Compresses an uploaded image in the browser (max 960px, JPEG quality 0.84)
 * and uploads it to Supabase Storage (`product-images` bucket) if available,
 * falling back to a compact Data URL if storage is not configured.
 */
async function compressImageToBlob(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file selected.'));
      img.onload = () => {
        const maxSide = 960;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to process image.'));
              return;
            }
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          0.84
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadCatalogImage(
  file: File,
  folder: 'products' | 'categories'
): Promise<string> {
  const { blob, dataUrl } = await compressImageToBlob(file);

  if (isSupabaseConfigured && supabase) {
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await supabase.storage
      .from('product-images')
      .upload(fileName, blob, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (!error) {
      const { data } = supabase.storage.from('product-images').getPublicUrl(fileName);
      if (data?.publicUrl) {
        return data.publicUrl;
      }
    }
  }

  return dataUrl;
}
