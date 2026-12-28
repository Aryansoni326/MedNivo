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
  Truck,
  Store,
} from 'lucide-react';
import {
  WellnessProduct,
  getLocalizedProduct,
  supportsUnitPurchase,
  getEffectiveUnitPricing,
  calculateFulfillmentCharges,
} from '../../../data/wellnessCatalog';
import {
  getAllConsumerStockedProducts,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';
import { ProductRecommendationCard } from '../components/ProductRecommendationCard';

export interface CartItemEntry {
  product: WellnessProduct;
  quantity: number;
  purchaseMode?: 'pack' | 'unit';
}

interface WishlistViewProps {
  langCode?: string;
  isDesktopSurface?: boolean;
  wishlistIds: string[];
  cartCount?: number;
  onBack: () => void;
  onOpenCart?: () => void;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
  onBuyNow: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
  onViewProduct?: (product: WellnessProduct) => void;
  embedded?: boolean;
}

export const WishlistView: React.FC<WishlistViewProps> = ({
  langCode = 'en',
  isDesktopSurface = false,
  wishlistIds,
  cartCount = 0,
  onBack,
  onOpenCart,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  embedded = false,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const liveProducts = getAllConsumerStockedProducts(saasDb);
  const wishlistedProducts = liveProducts.filter(p => wishlistIds.includes(p.id));

  return (
    <div className={embedded ? 'p-4 space-y-4 text-slate-900' : 'flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4'}>
      {!embedded && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base font-black text-slate-900 flex items-center space-x-1.5">
                <span>My Wishlist</span>
                <Heart className="w-4 h-4 text-purple-600 fill-current" />
              </h1>
              <p className="text-[11px] text-purple-600 font-semibold">
                {wishlistedProducts.length} saved medicines &amp; wellness items
              </p>
            </div>
          </div>

          {onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-xs hover:bg-purple-700 transition cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Cart ({cartCount})</span>
            </button>
          )}
        </div>
      )}

      {wishlistedProducts.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white border border-purple-100 text-center space-y-3 mt-6 shadow-2xs">
          <div className="w-14 h-14 rounded-3xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900">
            Your Wishlist is Empty
          </h2>
          <p className="text-xs text-slate-500">
            Tap the heart icon on any medicine, soap, supplement, or skincare item to save it here.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer"
          >
            Explore Products
          </button>
        </div>
      ) : (
        <div
          className={`grid ${
            isDesktopSurface
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
              : 'grid-cols-2 gap-3'
          } pb-4`}
        >
          {wishlistedProducts.map(product => (
            <ProductRecommendationCard
              key={`wish_${product.id}`}
              langCode={langCode}
              product={product}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={p => onAddToCart(p, 1, 'pack')}
              onBuyNow={p => onBuyNow(p, 1, 'pack')}
              onViewProduct={onViewProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface CartViewProps {
  langCode?: string;
  cartItems: CartItemEntry[];
  fulfillmentMode?: 'delivery' | 'pickup';
  onChangeFulfillmentMode?: (mode: 'delivery' | 'pickup') => void;
  onBack: () => void;
  onOpenWishlist?: () => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onChangePurchaseMode?: (productId: string, mode: 'pack' | 'unit') => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
  embedded?: boolean;
}

export const CartView: React.FC<CartViewProps> = ({
  langCode = 'en',
  cartItems,
  fulfillmentMode = 'delivery',
  onChangeFulfillmentMode,
  onBack,
  onOpenWishlist,
  onUpdateQuantity,
  onChangePurchaseMode,
  onRemoveItem,
  onProceedToCheckout,
  embedded = false,
}) => {
  const subtotal = Number(
    cartItems
      .reduce((sum, item) => {
        const eff = getEffectiveUnitPricing(item.product, item.purchaseMode || 'pack');
        return sum + eff.price * item.quantity;
      }, 0)
      .toFixed(2)
  );
  const totalMrp = Number(
    cartItems
      .reduce((sum, item) => {
        const eff = getEffectiveUnitPricing(item.product, item.purchaseMode || 'pack');
        return sum + eff.mrp * item.quantity;
      }, 0)
      .toFixed(2)
  );
  const savings = Math.max(0, Number((totalMrp - subtotal).toFixed(2)));
  const charges = calculateFulfillmentCharges(subtotal, fulfillmentMode);

  return (
    <div className={embedded ? 'p-4 space-y-4 text-slate-900' : 'flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4'}>
      {!embedded && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base font-black text-slate-900">
                Your Cart
              </h1>
              <p className="text-[11px] text-purple-600 font-semibold">
                {cartItems.reduce((acc, i) => acc + i.quantity, 0)} items • Buy full strips or loose tablets
              </p>
            </div>
          </div>

          {onOpenWishlist && (
            <button
              type="button"
              onClick={onOpenWishlist}
              className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center space-x-1 hover:bg-purple-50 transition cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 text-purple-600" />
              <span>Wishlist</span>
            </button>
          )}
        </div>
      )}

      {cartItems.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white border border-purple-100 text-center space-y-3 mt-6 shadow-2xs">
          <div className="w-14 h-14 rounded-3xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto">
            <ShoppingCart className="w-7 h-7" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900">
            Your Cart is Empty
          </h2>
          <p className="text-xs text-slate-500">
            Add medicines in strips or exact tablet counts from nearby pharmacies.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer"
          >
            Browse Wellness &amp; Medicines
          </button>
        </div>
      ) : (
        <>
          {/* Compact Delivery vs Store Pickup Selector */}
          {onChangeFulfillmentMode && (
            <div className="space-y-2">
              <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-purple-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => onChangeFulfillmentMode('delivery')}
                  className={`px-4 py-2 rounded-xl border text-left transition cursor-pointer ${
                    fulfillmentMode === 'delivery'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                      : 'bg-[#FAF8FF] text-slate-700 border-purple-100 hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center space-x-1.5 text-xs font-black whitespace-nowrap">
                    <Truck className="w-3.5 h-3.5 shrink-0" />
                    <span>Home Delivery</span>
                  </div>
                  <p className={`text-[10px] mt-0.5 whitespace-nowrap ${fulfillmentMode === 'delivery' ? 'text-purple-100' : 'text-slate-500'}`}>
                    {subtotal >= 99 ? 'FREE (>= ₹99)' : 'Free on orders ₹99+'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeFulfillmentMode('pickup')}
                  className={`px-4 py-2 rounded-xl border text-left transition cursor-pointer ${
                    fulfillmentMode === 'pickup'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-[#FAF8FF] text-slate-700 border-purple-100 hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center space-x-1.5 text-xs font-black whitespace-nowrap">
                    <Store className="w-3.5 h-3.5 shrink-0" />
                    <span>Store Pickup</span>
                  </div>
                  <p className={`text-[10px] mt-0.5 whitespace-nowrap ${fulfillmentMode === 'pickup' ? 'text-emerald-100' : 'text-emerald-700 font-bold'}`}>
                    ₹0 FREE (Any order)
                  </p>
                </button>
              </div>

              {fulfillmentMode === 'delivery' && !charges.isFreeDelivery && (
                <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900 flex items-center justify-between gap-2">
                  <span>
                    Add ₹{charges.amountNeededForFreeDelivery.toFixed(0)} more for FREE Delivery, or pick up free!
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeFulfillmentMode('pickup')}
                    className="text-emerald-700 font-black underline shrink-0 cursor-pointer"
                  >
                    Free Pickup
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            {cartItems.map(({ product, quantity, purchaseMode = 'pack' }) => {
              const loc = getLocalizedProduct(product, langCode);
              const canLoose = supportsUnitPurchase(product);
              const eff = getEffectiveUnitPricing(product, purchaseMode);

              return (
                <div
                  key={product.id}
                  className="p-3.5 rounded-3xl bg-white border border-purple-100 space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={product.images[0]}
                        alt={loc.name}
                        className="w-12 h-12 rounded-2xl object-cover bg-purple-50 shrink-0"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <h3
                          data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                          className="text-xs font-extrabold text-slate-900 truncate"
                        >
                          {loc.name}
                        </h3>
                        <p className="text-[10px] text-purple-600 truncate">
                          {product.providerPharmacyName}
                        </p>
                        <div className="flex items-baseline space-x-1.5 pt-0.5">
                          <span className="text-xs font-black text-slate-900">
                            ₹{(eff.price * quantity).toFixed(2)}
                          </span>
                          <span className="text-[10px] text-slate-400 line-through">
                            ₹{(eff.mrp * quantity).toFixed(2)}
                          </span>
                          <span className="text-[10px] font-bold text-purple-700">
                            ({quantity} {eff.label}{quantity > 1 ? 's' : ''})
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end space-y-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="text-slate-400 hover:text-rose-500 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center space-x-1.5 bg-purple-50 border border-purple-200 rounded-xl px-1.5 py-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(product.id, -1)}
                          aria-label="Decrease quantity"
                          className="w-6 h-6 rounded-lg bg-white text-purple-700 flex items-center justify-center shadow-2xs cursor-pointer"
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
                          className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center shadow-2xs cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Full Strip vs Exact Loose Tablets Toggle */}
                  {canLoose && onChangePurchaseMode && (
                    <div className="pt-2 border-t border-purple-50 flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => onChangePurchaseMode(product.id, 'pack')}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                            purchaseMode === 'pack'
                              ? 'bg-purple-600 text-white'
                              : 'bg-[#FAF8FF] text-slate-600 border border-purple-100'
                          }`}
                        >
                          Full Strip ({product.unitsPerPack})
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangePurchaseMode(product.id, 'unit')}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                            purchaseMode === 'unit'
                              ? 'bg-purple-600 text-white'
                              : 'bg-[#FAF8FF] text-slate-600 border border-purple-100'
                          }`}
                        >
                          Loose Count (₹{getEffectiveUnitPricing(product, 'unit').price}/unit)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Transparent Bill Breakdown */}
          <div className="p-4 rounded-3xl bg-white border border-purple-200 space-y-2.5 text-xs shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 font-extrabold text-purple-700">
                <Sparkles className="w-4 h-4" />
                <span>Transparent Bill Summary</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-700">
                +{charges.loyaltyCoinsEarned} Care Coins
              </span>
            </div>

            <div className="flex justify-between text-slate-500">
              <span>Total MRP</span>
              <span className="line-through">₹{totalMrp.toFixed(2)}</span>
            </div>
            {savings > 0 && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>MedNivo Instant Savings</span>
                <span>- ₹{savings.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-800 font-bold pt-1 border-t border-purple-50">
              <span>Medicines &amp; Items Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Platform Fee</span>
              <span>₹{charges.platformFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                {fulfillmentMode === 'pickup'
                  ? 'Store Counter Pickup'
                  : 'Home Delivery (Free ₹99+)'}
              </span>
              <span className={charges.deliveryFee === 0 ? 'text-emerald-600 font-extrabold' : ''}>
                {charges.deliveryFee === 0 ? 'FREE (₹0)' : `₹${charges.deliveryFee.toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>GST (5%)</span>
              <span>₹{charges.gstIncluded.toFixed(2)}</span>
            </div>
            <div className="pt-2 border-t border-purple-100 flex justify-between text-sm font-black text-slate-900">
              <span>Total Payable</span>
              <span>₹{charges.grandTotal.toFixed(2)}</span>
            </div>

            <div className="p-2.5 rounded-2xl bg-purple-50/70 border border-purple-100 text-[10px] font-bold text-purple-800 flex items-center justify-between gap-2">
              <span>Loyalty Bonus: +{charges.loyaltyCoinsEarned} Care Coins (₹{charges.loyaltyCoinsEarned} off next order)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onProceedToCheckout}
            className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition cursor-pointer"
          >
            <span>Proceed to Checkout (₹{charges.grandTotal.toFixed(2)})</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center space-x-1.5 text-[10px] text-slate-500 pb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
            <span>100% Genuine Products • Verified Form 20/21 Pharmacies</span>
          </div>
        </>
      )}
    </div>
  );
};
