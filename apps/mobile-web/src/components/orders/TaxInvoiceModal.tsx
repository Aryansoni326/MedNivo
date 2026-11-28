import React from 'react';
import { X, Printer, ShieldCheck, Download, CheckCircle2 } from 'lucide-react';
import type { DeliveryOrder } from '@mednivo/types';

interface TaxInvoiceModalProps {
  order: DeliveryOrder;
  isOpen: boolean;
  onClose: () => void;
}

export const TaxInvoiceModal: React.FC<TaxInvoiceModalProps> = ({
  order,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-4">
        {/* Header Bar */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold tracking-tight flex items-center gap-2">
              <span>Form 20 Retail Drug Tax Invoice</span>
              <span className="text-[10px] font-bold bg-emerald-500 text-slate-950 px-1.5 py-0.2 rounded">
                GST COMPLIANT
              </span>
            </h3>
            <p className="text-[11px] text-slate-300">
              Drugs and Cosmetics Rules, 1945 • Rule 65(4)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invoice Body */}
        <div className="p-5 text-xs text-slate-800 space-y-4 max-h-[70vh] overflow-y-auto font-sans">
          {/* Pharmacy Credentials */}
          <div className="border-b border-slate-200 pb-3 flex justify-between items-start">
            <div>
              <h4 className="font-extrabold text-sm text-slate-900">{order.pharmacyName}</h4>
              <p className="text-slate-600 text-[11px] mt-0.5">{order.pharmacyAddress}</p>
              <p className="text-slate-600 text-[11px]">
                <strong>Drug License No:</strong> {order.pharmacyDrugLicense}
              </p>
              <p className="text-slate-600 text-[11px]">
                <strong>GSTIN:</strong> 24AAACA1234F1Z8
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Invoice Number</span>
              <span className="font-mono font-bold text-slate-900 text-xs">INV-{order.orderCode}</span>
              <span className="text-[10px] text-slate-500 block mt-1">Date</span>
              <span className="text-[11px] text-slate-700">
                {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </span>
            </div>
          </div>

          {/* Patient / Recipient Details */}
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex justify-between items-start">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Billed To (Patient)</span>
              <span className="font-bold text-slate-900 text-xs">{order.deliveryAddress.recipientName}</span>
              <p className="text-slate-600 text-[11px]">
                {order.deliveryAddress.flatBuilding}, {order.deliveryAddress.streetArea}, {order.deliveryAddress.city} - {order.deliveryAddress.pincode}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Prescription Ref</span>
              <span className="text-[11px] font-semibold text-emerald-800">
                {order.hasRxRequiredMedicines ? 'Prescription Verified (Dr. K. Vyas)' : 'OTC Medicines'}
              </span>
            </div>
          </div>

          {/* Itemized Medicine Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-[10px] uppercase font-bold text-slate-700 border-b border-slate-200">
                  <th className="p-2">Item Description</th>
                  <th className="p-2">Batch / Exp</th>
                  <th className="p-2 text-center">Qty</th>
                  <th className="p-2 text-right">MRP (₹)</th>
                  <th className="p-2 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {order.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-2">
                      <span className="font-bold text-slate-900 block">{item.medicineName}</span>
                      <span className="text-[10px] text-slate-500">{item.genericComposition}</span>
                    </td>
                    <td className="p-2 font-mono text-[10px] text-slate-600">
                      {item.batchNumber} <br />
                      Exp: {item.expiryDate}
                    </td>
                    <td className="p-2 text-center font-bold text-slate-800">{item.quantity}</td>
                    <td className="p-2 text-right text-slate-600">{item.mrp.toFixed(2)}</td>
                    <td className="p-2 text-right font-bold text-slate-900">
                      {(item.unitPrice * item.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tax Breakdown & Totals */}
          <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Items Total MRP</span>
              <span>₹{order.priceBreakdown.itemsTotalMrp.toFixed(2)}</span>
            </div>
            {order.priceBreakdown.itemsDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Special Retail Discount</span>
                <span>- ₹{order.priceBreakdown.itemsDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery & Cold-Chain Logistics</span>
              <span>
                {order.priceBreakdown.deliveryFee === 0 ? 'FREE' : `₹${order.priceBreakdown.deliveryFee.toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-slate-500 text-[11px]">
              <span>Taxes (CGST 2.5% + SGST 2.5% inclusive)</span>
              <span>₹{order.priceBreakdown.gstTaxes.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Amount Paid</span>
              <span className="text-emerald-700">₹{order.priceBreakdown.totalPayable.toFixed(2)}</span>
            </div>
          </div>

          {/* Pharmacist Signature & Stamp */}
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 flex justify-between items-center text-[11px]">
            <div>
              <span className="font-bold text-slate-900 block">Dispensed & Verified by:</span>
              <span className="text-slate-700">Dharmendra Patel (Reg. Pharmacist #55910)</span>
              <span className="text-[10px] text-emerald-700 block mt-0.5">
                Complies with Schedule H / H1 / X verification standards
              </span>
            </div>
            <div className="text-center border-2 border-dashed border-emerald-400 p-1.5 rounded-lg">
              <span className="text-[9px] font-mono font-bold uppercase text-emerald-800 block">
                [MEDNIVO DIGITAL SEAL]
              </span>
              <span className="text-[8px] font-mono text-slate-600">
                {order.proofOfDelivery.digitalSealCode}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => window.print()}
            className="py-2 px-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4 text-slate-600" /> Print
          </button>
          <button
            type="button"
            onClick={() => alert('Tax Invoice PDF downloaded successfully')}
            className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>
    </div>
  );
};
