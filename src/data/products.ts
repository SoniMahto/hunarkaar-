export type ProductCategory =
  | 'All'
  | 'Florals & Gifts'
  | 'Cute & Quirky'
  | 'Home & Living'
  | 'Kids & Baby'
  | 'Customisations';

export interface Product {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'All'>;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  badge?: 'Best Seller' | 'Handmade' | 'New' | 'Custom';
  description: string;
  yarnDetails: string;
  dimensions: string;
  colors: string[];
  image: string;
  inStock: boolean;
}

export interface CategoryTile {
  title: Exclude<ProductCategory, 'All'>;
  subtitle: string;
  image: string;
}

export const CATEGORY_TILES: CategoryTile[] = [
  {
    title: 'Florals & Gifts',
    subtitle: 'Everlasting blooms & hampers',
    image: '/images/cat-bouquet.jpg',
  },
  {
    title: 'Cute & Quirky',
    subtitle: 'Plushies, charms & keychains',
    image: '/images/cat-chick.jpg',
  },
  {
    title: 'Home & Living',
    subtitle: 'Coasters, doilies & decor',
    image: '/images/prod-coaster.jpg',
  },
  {
    title: 'Kids & Baby',
    subtitle: 'Soft booties, hats & rattles',
    image: '/images/cat-booties.jpg',
  },
  {
    title: 'Customisations',
    subtitle: 'Monograms & made-to-order',
    image: '/images/prod-keychain.jpg',
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'botanical-coaster-set',
    name: 'Vintage Botanical Coaster Set',
    category: 'Home & Living',
    price: 599,
    originalPrice: 749,
    rating: 4.9,
    reviews: 64,
    badge: 'Best Seller',
    description:
      'Set of 4 hand-crocheted scalloped coasters inspired by heritage botanical motifs. Thick, absorbent combed cotton protects wooden surfaces with timeless charm.',
    yarnDetails: '100% Mercerised Combed Cotton Yarn',
    dimensions: '11 cm diameter (Set of 4)',
    colors: ['Forest & Navy', 'Sage & Cream', 'Terracotta & Ivory'],
    image: '/images/prod-coaster.jpg',
    inStock: true,
  },
  {
    id: 'bear-ear-beanie',
    name: 'Cozy Bear-Ear Baby Beanie',
    category: 'Kids & Baby',
    price: 449,
    rating: 4.8,
    reviews: 42,
    badge: 'Handmade',
    description:
      'Ultra-soft, itch-free baby beanie featuring playful bear ears and a stretchy sage-green ribbed brim that keeps little ears warm and snug.',
    yarnDetails: 'Hypoallergenic Baby Milk Cotton',
    dimensions: '0–12 Months & 1–3 Years',
    colors: ['Oatmeal & Sage', 'Blush & Cream', 'Caramel & Ivory'],
    image: '/images/prod-beanie.jpg',
    inStock: true,
  },
  {
    id: 'monogram-keychain',
    name: "Handmade 'R' Monogram Keychain",
    category: 'Customisations',
    price: 249,
    rating: 5.0,
    reviews: 89,
    badge: 'Custom',
    description:
      'Puffy, tightly stitched alphabet bag charm & keychain finished with a tarnish-resistant gold swivel clasp. Choose any letter A–Z in your favourite yarn shade.',
    yarnDetails: 'Soft Plush Velvet & Cotton Blend',
    dimensions: '7 cm × 5 cm (plus clasp)',
    colors: ['Blush Pink', 'Buttercream', 'Lavender Mist', 'Sage Green'],
    image: '/images/prod-keychain.jpg',
    inStock: true,
  },
  {
    id: 'pocket-bamboo-panda',
    name: 'Pocket Bamboo Panda Plushie',
    category: 'Cute & Quirky',
    price: 499,
    originalPrice: 599,
    rating: 4.9,
    reviews: 112,
    badge: 'Best Seller',
    description:
      'Palm-sized amigurumi panda crafted with safety eyes and cloud-soft polyfill stuffing. A comforting desk buddy or thoughtful birthday surprise.',
    yarnDetails: '4-Ply Soft Cotton + Hypoallergenic Fiberfill',
    dimensions: '13 cm tall',
    colors: ['Classic Panda', 'Blush Cheek Panda'],
    image: '/images/prod-panda.jpg',
    inStock: true,
  },
  {
    id: 'sunshine-bouquet',
    name: 'Everlasting Sunshine Bouquet',
    category: 'Florals & Gifts',
    price: 899,
    originalPrice: 1099,
    rating: 5.0,
    reviews: 78,
    badge: 'Best Seller',
    description:
      'Hand-crocheted sunflower, blush tulips, and dainty daisies wrapped in textured kraft paper with a satin ribbon—flowers that stay vibrant forever.',
    yarnDetails: '5-Ply Combed Milk Cotton',
    dimensions: '32 cm height × 22 cm width',
    colors: ['Sunflower & Blush', 'All Pink Tulips', 'Lavender & Daisy'],
    image: '/images/cat-bouquet.jpg',
    inStock: true,
  },
  {
    id: 'daisy-chick-charm',
    name: 'Daisy Chick Bag Charm',
    category: 'Cute & Quirky',
    price: 299,
    rating: 4.8,
    reviews: 51,
    badge: 'New',
    description:
      'Cheerful butter-yellow amigurumi chick topped with a tiny hand-stitched white daisy. Clips effortlessly onto tote bags, backpacks, or keys.',
    yarnDetails: 'Soft Combed Cotton Yarn',
    dimensions: '8 cm tall',
    colors: ['Butter Yellow', 'Pastel Peach'],
    image: '/images/cat-chick.jpg',
    inStock: true,
  },
  {
    id: 'coral-baby-booties',
    name: 'Coral Ribbed Baby Booties',
    category: 'Kids & Baby',
    price: 549,
    rating: 4.9,
    reviews: 37,
    badge: 'Handmade',
    description:
      'Delicate newborn booties with fold-over ribbed cuffs and tiny wooden button accents, packaged in a keepsake cotton pouch for baby showers.',
    yarnDetails: 'Organic Baby-Safe Cotton',
    dimensions: '0–6 Months (9.5 cm sole)',
    colors: ['Coral Pink', 'Warm Cream', 'Powder Blue'],
    image: '/images/cat-booties.jpg',
    inStock: true,
  },
  {
    id: 'cuddle-bunny-scarf',
    name: 'Heirloom Scarf Bunny Plush',
    category: 'Florals & Gifts',
    price: 799,
    originalPrice: 949,
    rating: 5.0,
    reviews: 95,
    badge: 'Best Seller',
    description:
      'Our signature Hunarkaar bunny with floppy blush-lined ears and a removable knitted rose scarf. Crafted over 8 hours of patient handwork.',
    yarnDetails: 'Organic Combed Cotton & Linen Blend',
    dimensions: '24 cm tall',
    colors: ['Cream & Blush Scarf', 'Oatmeal & Sage Scarf'],
    image: '/images/hero-bunny.jpg',
    inStock: true,
  },
];
