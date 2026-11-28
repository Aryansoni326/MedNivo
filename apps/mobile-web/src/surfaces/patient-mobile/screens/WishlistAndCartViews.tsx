import React from 'react';
import {
  ArrowLeft,
  Heart,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { ALL_CATALOG_PRODUCTS, WellnessProduct } from '../../../data/wellnessCatalog';
import { ProductRecommendationCard } from '../components/ProductRecommendationCard';

export interface CartItemEntry {
  product: WellnessProduct;
  quantity: number;
}

interface WishlistViewProps {
  wishlistIds: string[];
  onBack: () => void;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({
  wishlistIds,
  onBack,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const wishlistedProducts = ALL_CATALOG_PRODUCTS.filter(p => wishlistIds.includes(p.id));

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white p-4 space-y-4">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="w-9 h-9 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] flex items-center justify-center text-purple-600 dark:text-purple-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-base font-black text-slate-900 dark:text-white flex items-center space-x-1.5">
            <span>My Wishlist</span>
            <Heart className="w-4 h-4 text-purple-600 dark:text-purple-400 fill-current" />
          </h1>
          <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
            {wishlistedProducts.length} saved medicines &amp; wellness items
          </p>
        </div>
      </div>

      {wishlistedProducts.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] text-center space-y-3 mt-6">
          <div className="w-14 h-14 rounded-3xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-300 flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Your Wishlist is Empty
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tap the heart icon on any medicine, soap, supplement, or skincare item to save it here.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-2xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 text-xs font-extrabold"
          >
            Explore Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {wishlistedProducts.map(product => (
            <ProductRecommendationCard
              key={`wish_${product.id}`}
              product={product}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface CartViewProps {
  cartItems: CartItemEntry[];
  onBack: () => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
}

export const CartView: React.FC<CartViewProps> = ({
  cartItems,
  onBack,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalMrp = cartItems.reduce((sum, item) => sum + item.product.mrp * item.quantity, 0);
  const savings = Math.max(0, totalMrp - subtotal);
  const deliveryFee = subtotal >= 299 || subtotal === 0 ? 0 : 25;
  const grandTotal = subtotal + deliveryFee;

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white p-4 space-y-4">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="w-9 h-9 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] flex items-center justify-center text-purple-600 dark:text-purple-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-base font-black text-slate-900 dark:text-white">
            Your Cart
          </h1>
          <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
            {cartItems.reduce((acc, i) => acc + i.quantity, 0)} items ready for express delivery
          </p>
        </div>
      </div>

      {cartItems.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] text-center space-y-3 mt-6">
          <div className="w-14 h-14 rounded-3xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-300 flex items-center justify-center mx-auto">
            <ShoppingCart className="w-7 h-7" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Your Cart is Empty
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add medicines, wellness products, or daily essentials from nearby pharmacies.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-2xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 text-xs font-extrabold"
          >
            Browse Wellness &amp; Medicines
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            {cartItems.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="p-3.5 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] flex items-center justify-between gap-3 shadow-xs"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-14 h-14 rounded-2xl object-cover bg-purple-50 dark:bg-[#1A1528] shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {product.name}
                    </h3>
                    <p className="text-[10px] text-purple-600 dark:text-purple-300 truncate">
                      {product.providerPharmacyName}
                    </p>
                    <div className="flex items-baseline space-x-1.5 pt-0.5">
                      <span className="text-xs font-black text-slate-900 dark:text-white">
                        ₹{product.price * quantity}
                      </span>
                      <span className="text-[10px] text-slate-400 line-through">
                        ₹{product.mrp * quantity}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end space-y-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRemoveItem(product.id)}
                    aria-label={`Remove ${product.name}`}
                    className="text-slate-400 hover:text-rose-500 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center space-x-1.5 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-500/30 rounded-xl px-1.5 py-1">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(product.id, -1)}
                      aria-label="Decrease quantity"
                      className="w-6 h-6 rounded-lg bg-white dark:bg-[#120F1D] text-purple-700 dark:text-purple-300 flex items-center justify-center shadow-xs"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-black px-1.5 min-w-[20px] text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(product.id, 1)}
                      aria-label="Increase quantity"
                      className="w-6 h-6 rounded-lg bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 flex items-center justify-center shadow-xs"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bill Breakdown */}
          <div className="p-4 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] space-y-2.5 text-xs">
            <div className="flex items-center space-x-1.5 font-extrabold text-purple-700 dark:text-purple-300">
              <Sparkles className="w-4 h-4" />
              <span>Transparent Bill Summary</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Item Total (MRP)</span>
              <span>₹{totalMrp.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
              <span>MedNivo Discount Savings</span>
              <span>- ₹{savings.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Express Cold-Chain Delivery</span>
              <span>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee.toFixed(2)}`}</span>
            </div>
            <div className="pt-2 border-t border-purple-100 dark:border-[#27203D] flex justify-between text-sm font-black text-slate-900 dark:text-white">
              <span>Total Payable</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onProceedToCheckout}
            className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition"
          >
            <span>Proceed to Checkout (₹{grandTotal.toFixed(0)})</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center space-x-1.5 text-[10px] text-slate-500 dark:text-slate-400 pb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
            <span>100% Genuine Products • Verified Form 20/21 Pharmacies</span>
          </div>
        </>
      )}
    </div>
  );
};
