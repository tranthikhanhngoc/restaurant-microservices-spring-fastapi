
import React, { useEffect, useState, useRef } from 'react';
import logoImg from '../assets/Beige & Brown Illustration Restaurant Logo.png';
import hoaBottomRight from '../assets/hoaduoia.png';

const RESTAURANT = {
  website: 'certifiedflavor.ngoccreative.com',
  email:   'certifiedflavor.restaurant@gmail.com',
  address: 'Trung tâm Học liệu, Trường Đại học Cần Thơ',
  phone:   '0989608496',
};

const fmt = (n) => Number(n ?? 0).toLocaleString('vi-VN') + 'đ';

const fmtDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
};

const METHOD_LABEL = {
  COD: 'Tiền mặt (COD)', VNPAY: 'VNPay', SEPAY: 'SePay',
  WALLET: 'Ví điện tử', CASH: 'Tiền mặt', MOMO: 'MoMo',
};

export default function InvoicePrintPage() {
  const [invoice, setInvoice] = useState(null);
  const [extraData, setExtraData] = useState({});
  const [error, setError]     = useState(null);
  const printed = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('invoice_print');
      if (!raw) { setError('Không có dữ liệu hóa đơn.'); return; }
      const parsed = JSON.parse(raw);
      setInvoice(parsed.invoice ?? parsed?.data ?? parsed);
      setExtraData(parsed.extraData ?? {});
    } catch { setError('Dữ liệu hóa đơn không hợp lệ.'); }
  }, []);

  useEffect(() => {
    if (!invoice || printed.current) return;
    printed.current = true;
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, [invoice]);

  /* ── Print global override (chỉ @media print cần <style>) ── */
  const printCss = `
    @import url('https://fonts.googleapis.com/css2?family=Berkshire+Swash&family=Great+Vibes&display=swap');
    
    @media print {
      @page { size: A4; margin: 0; }
      body { background: #fff !important; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none !important; }
      .invoice-page { 
        box-shadow: none !important; 
        border-radius: 0 !important; 
        width: 210mm !important; 
        height: 297mm !important; 
        min-height: 297mm !important; 
        margin: 0 !important; 
        overflow: hidden !important; 
        position: relative !important;
        page-break-after: avoid;
        page-break-inside: avoid;
      }
    }
  `;

  if (error) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 font-sans text-red-500 p-12">
      <h2 className="text-xl font-bold">{error}</h2>
      <p className="text-gray-500 text-sm">Vui lòng quay lại trang hồ sơ và nhấn "In hóa đơn" lại.</p>
      <button onClick={() => window.close()}
        className="mt-2 px-6 py-2.5 bg-red-500 text-white rounded-lg font-semibold text-sm hover:bg-red-600 transition-colors">
        Đóng tab
      </button>
    </div>
  );

  if (!invoice) return (
    <div className="min-h-screen flex items-center justify-center text-gray-400 font-sans text-sm">
      Đang tải hóa đơn...
    </div>
  );

  const items         = invoice.items ?? [];
  const cancelledItems = extraData.cancelledItems ?? [];
  const walletDeduction = Number(extraData.walletDeduction ?? 0);
  const refundDetails = extraData.refundDetails;
  
  const subtotal      = Number(invoice.subtotal    ?? 0);
  const shippingFee   = Number(invoice.shippingFee ?? 0);
  const tax           = Number(invoice.tax         ?? 0);
  const totalAmount   = Number(invoice.totalAmount ?? 0);
  const codAmount     = Number(invoice.codAmount   ?? 0);
  const loyaltyPoints = Math.floor(totalAmount / 1000);
  const methodLabel   = METHOD_LABEL[invoice.paymentMethod] ?? invoice.paymentMethod ?? '—';

  return (
    <>
      <style>{printCss}</style>

      {/* ── Nút hành động (không in) ── */}
      <div className="no-print flex justify-center gap-3 py-5 bg-gray-100">
        <button onClick={() => window.print()}
          className="px-7 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold text-sm transition-colors">
           In hóa đơn
        </button>
        <button onClick={() => window.close()}
          className="px-7 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-semibold text-sm transition-colors">
          ✕ Đóng
        </button>
      </div>

      {/* ══ TRANG HÓA ĐƠN A4 ══ */}  
      <div className="invoice-page relative mx-auto bg-white overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.12)] font-sans flex flex-col"
           style={{ width: '210mm', height: '297mm', minHeight: '297mm' }}
           id="invoice-content">

        {/* ── Hoa ở góc dưới phải ── */}
        <img
          src={hoaBottomRight} alt="" aria-hidden="true"
          className="absolute bottom-[-10px] right-[-10px] pointer-events-none select-none z-0 object-cover"
          style={{ width: '400px', height: 'auto', opacity: 0.5 }}
        />

        {/* ── Watermark logo giữa trang ── */}
        <div className="absolute top-[45%] left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none flex flex-col items-center justify-center" style={{ zIndex: 0, opacity: 0.15 }}>
            <img src={logoImg} alt="" className="w-[800px] object-contain" />
        </div>

        {/* ── HEADER ── */}
        <div className="px-14 pt-10 pb-2 relative z-10 flex justify-between items-start">
            {/* Cột trái */}
            <div className="flex items-center gap-4 mt-2">
                <div className="w-20 h-20 overflow-hidden flex-shrink-0 bg-white">
                <img src={logoImg} alt="Logo" className="w-full h-full object-cover rounded-full shadow-sm border border-gray-100" />
                </div>
                <div className="font-serif tracking-wider text-[#1e3a5f] leading-[1.3] text-[22px]">
                CERTIFIED<br />FLAVOR<br />RESTAURANT
                </div>
            </div>

            {/* Cột phải */}
            <div className="text-right">
                <div className="text-[14px] text-[#1e3a5f] font-medium tracking-wide">
                    {RESTAURANT.website}
                </div>
            </div>
        </div>


        {/* ── BODY: Khách + Invoice Details ── */}
        <div className="flex justify-between items-end px-14 pt-4 pb-6 relative z-10">
          {/* Cột trái */}
          <div>
            <h3 className="text-[15px] font-bold uppercase tracking-wide text-[#1e3a5f] mb-3">
              THÔNG TIN KHÁCH HÀNG
            </h3>
            <div className="text-[14px] text-[#1e3a5f] space-y-1">
                <p>Họ tên: {invoice.customerName || '—'}</p>
                <p>Số điện thoại: {invoice.customerPhone || '—'}</p>
                <p>Số điểm tích lũy thêm: +{loyaltyPoints}</p>
                {invoice.deliveryAddress && (
                <p>Địa chỉ nhận hàng: {invoice.deliveryAddress}</p>
                )}
            </div>
          </div>

          {/* Cột phải */}
          <div className="text-right text-[14px] text-[#1e3a5f]">
            <div className="font-['Berkshire_Swash',cursive] text-[76px] text-[#de5e5e] leading-[1] tracking-wide mb-3" style={{ fontFamily: '"Berkshire Swash", cursive' }}>
                Invoice
            </div>
            <div className="space-y-1">
                <p>Hoá đơn #{invoice.invoiceNumber || '12345'}</p>
                <p>Ngày {fmtDate(invoice.issuedAt)}</p>
            </div>
          </div>
        </div>


        {/* ── BẢNG ITEMS ── */}
        <div className="relative px-14 pt-4 z-10">
          <table className="w-full text-[14px] text-[#1e3a5f] border-collapse relative">
            <thead>
              <tr className="border-y-[1.5px] border-black">
                <th className="w-[45%] py-3 px-2 text-left font-bold">Mục</th>
                <th className="py-3 px-2 text-left font-bold">Số lượng/Số giờ</th>
                <th className="py-3 px-2 text-left font-bold">Đơn giá</th>
                <th className="py-3 px-2 text-left font-bold">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">Không có món</td>
                </tr>
              ) : items.map((item, idx) => (
                <tr key={idx} className="border-b border-gray-200">
                  <td className="py-4 px-2 align-top">{item.name}</td>
                  <td className="py-4 px-2 text-left align-top">{item.quantity}</td>
                  <td className="py-4 px-2 text-left align-top">{fmt(item.unitPrice)}</td>
                  <td className="py-4 px-2 text-left align-top">
                    {fmt(item.subtotal ?? (item.unitPrice * item.quantity))}
                  </td>
                </tr>
              ))}
              {cancelledItems.map((item, idx) => (
                <tr key={'c'+idx} className="border-b border-gray-100 opacity-60">
                  <td className="py-4 px-2 align-top">
                    <span className="line-through">{item.name}</span>
                    <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-500">Đã hủy</span>
                  </td>
                  <td className="py-4 px-2 text-left align-top line-through">{item.qty}</td>
                  <td className="py-4 px-2 text-left align-top line-through">{fmt(item.price)}</td>
                  <td className="py-4 px-2 text-left align-top line-through">{fmt(item.price * item.qty)}</td>
                </tr>
              ))}
              {/* Extra styling spacing */}
              <tr><td colSpan="4" className="h-4 border-b-0"></td></tr>
            </tbody>
          </table>
          <div className="h-[1.5px] w-full bg-black"></div>
        </div>

        {/* ── TỔNG TIỀN ── */}
        <div className="flex justify-end px-16 pt-3 pb-8 relative z-10">
          <table className="text-[14px] text-[#1e3a5f]">
            <tbody>
              <tr>
                <td className="py-1 pr-6 text-right font-medium">Tổng cộng:</td>
                <td className="py-1 text-left">{fmt(subtotal)}</td>
              </tr>
              <tr>
                <td className="py-1 pr-6 text-right font-medium">Thuế VAT (10%):</td>
                <td className="py-1 text-left">{fmt(tax)}</td>
              </tr>
              <tr>
                <td className="py-1 pr-6 text-right font-medium">Phí vận chuyển:</td>
                <td className="py-1 text-left">{fmt(shippingFee)}</td>
              </tr>
              {walletDeduction > 0 && (
                <tr>
                  <td className="py-1 pr-6 text-right font-bold text-[#de5e5e]">Giảm trừ ví Wallet:</td>
                  <td className="py-1 text-left font-bold text-[#de5e5e]">- {fmt(walletDeduction)}</td>
                </tr>
              )}
              {refundDetails && (
                <tr>
                  <td colSpan="2" className="pt-2 text-right">
                    <div className="text-[12px] text-[#de5e5e] italic">{refundDetails}</div>
                  </td>
                </tr>
              )}
              <tr>
                <td colSpan="2" className="pt-3">
                   <div className="flex justify-between items-center text-[15px] font-bold border-b border-[#1e3a5f] pb-[2px]">
                      <span className="pr-4 uppercase">TỔNG TIỀN:</span>
                      <span>{fmt(totalAmount)}</span>
                   </div>
                   <div className="h-[1px] bg-[#1e3a5f] mt-[2px] w-full"></div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>


        {/* ── FOOTER (Thanh toán & Chữ ký) ── */}
        <div className="flex justify-between px-14 pb-12 mt-auto relative z-10">
          {/* Cột trái: Thanh toán với gạch biên đỏ */}
          <div className="flex items-end mb-2">
            <div className="w-[6px] bg-[#de5e5e] mr-4 self-stretch rounded-sm"></div>
            <div>
              <h3 className="text-[14px] font-bold uppercase tracking-wide text-[#1e3a5f] mb-1.5">
                THÔNG TIN THANH TOÁN
              </h3>
              <div className="text-[14px] text-[#1e3a5f]">
                <p>Phương thức thanh toán: {methodLabel}</p>
                <p>Nhận hộ: {codAmount > 0 ? fmt(codAmount) : '0đ'}</p>
              </div>
            </div>
          </div>

          {/* Cột phải: Thank you & Contact info */}
          <div className="text-right pr-6 self-end relative z-20">
            <div className="font-['Great_Vibes',cursive] text-[64px] text-gray-700 leading-[0.8] mb-3" style={{ fontFamily: '"Great Vibes", cursive' }}>
              Thank you!
            </div>
            <div className="text-[13px] text-[#1e3a5f] leading-relaxed relative z-20">
              {RESTAURANT.email}<br />
              {RESTAURANT.address}<br />
              {RESTAURANT.phone}
            </div>
          </div>
        </div>

      </div>{/* end invoice-page */}
    </>
  );
}
