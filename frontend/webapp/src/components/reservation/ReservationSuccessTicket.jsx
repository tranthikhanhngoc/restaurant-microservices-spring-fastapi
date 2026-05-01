import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, Users, Calendar, MapPin, Search, Edit3, ShoppingBag } from 'lucide-react';
import { MdPhone } from 'react-icons/md';
import PreOrderMenuModal from './PreOrderMenuModal';
import { reservationsAPI } from '../../services/reservationAPI';
import { toast } from '../../utils/toast';

const ReservationSuccessTicket = ({ reservation, formData, selectedTable, onBookAnother, onGoHome }) => {
    const [showPreOrderModal, setShowPreOrderModal] = useState(false);
    const [preOrderItems, setPreOrderItems] = useState(reservation?.preOrderItems || []);
    const [isUpdatingPreOrder, setIsUpdatingPreOrder] = useState(false);

    const handleConfirmPreOrder = async (items) => {
        if (!reservation) return;
        setIsUpdatingPreOrder(true);
        try {
            await reservationsAPI.update(reservation.id, {
                preOrderItems: items
            });
            setPreOrderItems(items);
            setShowPreOrderModal(false);
            toast.success("Cập nhật món ăn đặt trước thành công!");
        } catch (error) {
            console.error("Lỗi khi cập nhật pre-order:", error);
            toast.error(error.response?.data?.message || "Không thể cập nhật danh sách món ăn.");
        } finally {
            setIsUpdatingPreOrder(false);
        }
    };

    return (
        <motion.div
            key="step4"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md mx-auto w-full pt-8 pb-16"
        >
            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 relative">
                {/* Header Ticket */}
                <div className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-10 text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(circle,_#fff_2px,_transparent_2px)] bg-[size:16px_16px] opacity-10"></div>
                    <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
                        className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-5 shadow-[0_0_25px_rgba(255,255,255,0.4)] relative z-10"
                    >
                        <CheckCircle className="text-red-600 w-12 h-12" />
                    </motion.div>
                    <h2 className="text-3xl font-serif font-black text-white relative z-10 uppercase tracking-tighter whitespace-nowrap">ĐẶT BÀN THÀNH CÔNG</h2>
                    <p className="text-red-100 mt-2 relative z-10 font-medium text-sm opacity-90">Cảm ơn bạn đã lựa chọn dịch vụ của chúng tôi!</p>
                </div>

                {/* Đường cắt Ticket */}
                <div className="relative h-8 bg-white flex items-center justify-between z-20 overflow-hidden -mx-2">
                    <div className="w-8 h-8 flex-shrink-0 bg-gray-50 rounded-full border border-gray-100 shadow-inner -ml-4 z-30"></div>
                    <div className="flex-1 border-t-2 border-dashed border-gray-200 mx-2 relative top-0"></div>
                    <div className="w-8 h-8 flex-shrink-0 bg-gray-50 rounded-full border border-gray-100 shadow-inner -mr-4 z-30"></div>
                </div>

                {/* Thông tin Ticket */}
                <div className="px-8 pb-10 pt-2 bg-white">
                    <h3 className="text-center text-gray-400 text-xs font-bold tracking-[0.2em] uppercase mb-6">
                        Thông tin phiếu đặt chỗ
                    </h3>

                    <div className="space-y-4">
                        <div className="flex justify-between items-center border-b border-gray-100/80 pb-3">
                            <div className="flex items-center gap-2 text-gray-500">
                                <Users size={16} /> <span className="text-xs font-medium">Khách hàng</span>
                            </div>
                            <span className="font-bold text-gray-800 text-sm">{formData.customerName}</span>
                        </div>

                        <div className="flex justify-between items-center border-b border-gray-100/80 pb-3">
                            <div className="flex items-center gap-2 text-gray-500">
                                <MdPhone size={16} /> <span className="text-xs font-medium">SĐT liên hệ</span>
                            </div>
                            <span className="font-semibold text-gray-800 text-sm">{formData.customerPhone}</span>
                        </div>

                        <div className="flex justify-between items-center border-b border-gray-100/80 pb-3">
                            <div className="flex items-center gap-2 text-gray-500">
                                <Calendar size={16} /> <span className="text-xs font-medium">Thời gian</span>
                            </div>
                            <span className="font-bold text-red-600 text-sm">
                                {formData.startTime} | {formData.reservationDate?.split('-').reverse().join('/')}
                            </span>
                        </div>

                        <div className="flex justify-between items-center pb-2">
                            <div className="flex items-center gap-2 text-gray-500">
                                <MapPin size={16} /> <span className="text-xs font-medium">Vị trí bàn</span>
                            </div>
                            <span className="font-black text-gray-800 bg-gray-50/50 px-3 py-1 rounded-lg border border-gray-200/60 text-sm">
                                {selectedTable ? `Bàn ${selectedTable.name}` : 'Chưa chọn'}
                            </span>
                        </div>
                    </div>

                    {/* Pre-order Section */}
                    {reservation && (
                        <div className="mt-8 border-t border-dashed border-gray-200 pt-6">
                            <h4 className="text-gray-800 font-bold flex items-center gap-2 mb-4">
                                <ShoppingBag className="w-5 h-5 text-red-600" /> 
                                Đặt trước món ăn
                            </h4>
                            
                            {preOrderItems.length === 0 ? (
                                <div className="bg-red-50/50 rounded-2xl p-5 border border-red-100 text-center">
                                    <p className="text-sm text-gray-600 mb-3">Bạn có muốn gọi món trước để nhà hàng chuẩn bị thay vì chờ đợi không?</p>
                                    <button 
                                        onClick={() => setShowPreOrderModal(true)}
                                        className="bg-white border border-red-200 text-red-600 font-bold px-4 py-2 rounded-xl hover:bg-red-50 hover:border-red-300 transition-colors shadow-sm text-sm inline-flex items-center gap-2"
                                    >
                                        <Search className="w-4 h-4" /> Xem thực đơn & Chọn món
                                    </button>
                                </div>
                            ) : (
                                <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                                    <div className="flex items-center justify-between mb-3">
                                        <p className="text-sm text-gray-700 font-medium">
                                            Đã chọn <span className="font-bold text-red-600">{preOrderItems.reduce((acc, c) => acc + c.quantity, 0)} món</span>
                                        </p>
                                        <button 
                                            onClick={() => setShowPreOrderModal(true)}
                                            className="text-red-600 font-bold text-xs flex items-center gap-1 hover:text-red-800 bg-red-50 px-2 py-1 rounded-md"
                                        >
                                            <Edit3 className="w-3 h-3" /> Thay đổi
                                        </button>
                                    </div>
                                    <ul className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
                                        {preOrderItems.map((item, idx) => (
                                            <li key={idx} className="flex justify-between items-center text-sm pb-2 border-b border-gray-100 last:border-0 last:pb-0">
                                                <span className="text-gray-800 truncate pr-2 flex-1">{item.menuItemName}</span>
                                                <span className="font-bold text-gray-600 bg-white border border-gray-200 px-2 rounded w-8 text-center">x{item.quantity}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Nút hành động */}
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                    onClick={onBookAnother}
                    className="flex-1 bg-gray-900 text-white px-6 py-3.5 rounded-xl text-sm font-bold hover:bg-gray-800 transition shadow-lg shadow-gray-200 flex items-center justify-center gap-2"
                >
                    <Calendar size={18} /> Đặt thêm bàn
                </button>
                <button
                    onClick={onGoHome}
                    className="flex-1 bg-white text-gray-700 border-2 border-gray-200 px-6 py-3.5 rounded-xl text-sm font-bold hover:bg-gray-50 hover:border-gray-300 transition flex items-center justify-center gap-2"
                >
                    Về trang chủ
                </button>
            </div>

            <PreOrderMenuModal 
                isOpen={showPreOrderModal}
                onClose={() => setShowPreOrderModal(false)}
                onConfirm={handleConfirmPreOrder}
                initialItems={preOrderItems}
            />
        </motion.div>
    );
};

export default ReservationSuccessTicket;
