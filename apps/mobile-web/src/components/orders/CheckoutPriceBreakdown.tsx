import React from 'react';
import { ShieldCheck, Info, Sparkles, Check } from 'lucide-react';
import type { PriceBreakdown } from '@mednivo/types';

interface CheckoutPriceBreakdownProps {
  priceBreakdown: PriceBreakdown;
  itemCount: number;
  careCoinsApplied?: number;
}

export const CheckoutPriceBreakdown: React.FC<CheckoutPriceBreakdownProps> = ({
  priceBreakdown,
  itemCount,
  careCoinsApplied = 0,
}) => {
  const netPayable = Math.max(0, priceBreakdown.totalPayable - careCoinsApplied);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <span>Bill Summary</span>
          <span className="text-xs font-normal text-slate-500">
            ({itemCount} {itemCount === 1 ? 'medicine' : 'medicines'})
          </span>
        </h3>
        <span className="text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          Zero Dark Patterns
        </span>
      </div>

      {/* Itemized Breakdown */}
      <div className="space-y-2 text-xs">
        {/* Total MRP */}
        <div className="flex justify-between items-center text-slate-600">
          <span>Total MRP</span>
          <span className="font-medium text-slate-700">₹{priceBreakdown.itemsTotalMrp.toFixed(2)}</span>
        </div>

        {/* Medicines Subtotal / Discount */}
        {priceBreakdown.itemsDiscount > 0 && (
          <div className="flex justify-between items-center text-emerald-700 font-medium">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Special Pharmacy Discount
            </span>
            <span>- ₹{priceBreakdown.itemsDiscount.toFixed(2)}</span>
          </div>
        )}

        {/* Item Subtotal */}
        <div className="flex justify-between items-center text-slate-700 font-semibold">
          <span>Item Total</span>
          <span>₹{priceBreakdown.itemsSubtotal.toFixed(2)}</span>
        </div>

        {/* Delivery Charges */}
        <div className="flex justify-between items-center text-slate-600">
          <span className="flex items-center gap-1">
            Delivery & Courier Fee
          </span>
          {priceBreakdown.deliveryFee === 0 ? (
            <span className="font-semibold text-emerald-700 flex items-center gap-1">
              <span className="line-through text-slate-400 font-normal">₹35</span> FREE
            </span>
          ) : (
            <span className="font-medium text-slate-700">₹{priceBreakdown.deliveryFee.toFixed(2)}</span>
          )}
        </div>

        {/* Platform Fee */}
        <div className="flex justify-between items-center text-slate-600">
          <span className="flex items-center gap-1">
            Platform Fee
          </span>
          {priceBreakdown.coldChainPackagingFee === 0 ? (
            <span className="font-semibold text-emerald-700">FREE</span>
          ) : (
            <span className="font-medium text-slate-700">₹{priceBreakdown.coldChainPackagingFee.toFixed(2)}</span>
          )}
        </div>

        {/* GST Breakdown */}
        <div className="flex justify-between items-center text-slate-500 pt-1 border-t border-slate-100">
          <span className="flex items-center gap-1 text-[11px]">
            <Info className="w-3 h-3 text-slate-400" />
            GST (5%)
          </span>
          <span className="text-[11px]">₹{priceBreakdown.gstTaxes.toFixed(2)}</span>
        </div>

        {careCoinsApplied > 0 && (
          <div className="flex justify-between items-center text-purple-700 font-bold">
            <span>Care Coins Applied</span>
            <span>- ₹{careCoinsApplied.toFixed(2)}</span>
          </div>
        )}
      </div>

      {/* Net Payable */}
      <div className="border-t-2 border-slate-100 pt-3 flex justify-between items-center">
        <div>
          <span className="text-xs text-slate-500 block">Total Payable</span>
          <span className="text-lg font-extrabold text-slate-900 tracking-tight">
            ₹{netPayable.toFixed(2)}
          </span>
        </div>

        {priceBreakdown.savingsTotal > 0 && (
          <div className="bg-emerald-100/70 border border-emerald-300 text-emerald-900 px-3 py-1.5 rounded-xl text-right">
            <span className="text-[10px] block font-semibold uppercase tracking-wider text-emerald-800">
              Total Savings
            </span>
            <span className="text-xs font-bold flex items-center justify-end gap-1">
              <Check className="w-3 h-3 text-emerald-700" />
              ₹{priceBreakdown.savingsTotal.toFixed(2)}
            </span>
          </div>
        )}
      </div>

      {/* Transparent Trust & Loyalty Pledge */}
      <div className="bg-purple-50/70 rounded-xl p-2.5 text-[11px] text-slate-600 leading-relaxed border border-purple-100">
        <p className="font-semibold text-purple-800 mb-0.5">
          MedNivo Transparent Pricing &amp; Loyalty (+{Math.max(1, Math.round(priceBreakdown.itemsSubtotal * 0.02))} Care Coins earned):
        </p>
        Item price matches the store price 1:1. Only a small ₹{priceBreakdown.coldChainPackagingFee.toFixed(0)} Platform Fee supports pharmacist QC &amp; digital Rx encryption.
      </div>
    </div>
  );
};
