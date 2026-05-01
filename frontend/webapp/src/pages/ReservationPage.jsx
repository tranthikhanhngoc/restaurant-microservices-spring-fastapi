import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useUser, useAuth } from '@clerk/clerk-react';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { reservationsAPI } from '../services/reservationAPI';
import tablesAPI from '../services/tableAPI';

// Components
import ReservationStepIndicator from '../components/reservation/ReservationStepIndicator';
import ReservationDetailsForm from '../components/reservation/ReservationDetailsForm';
import TableSelection from '../components/reservation/TableSelection';
import CustomerInfoForm from '../components/reservation/CustomerInfoForm';
import ReservationSummaryCard from '../components/reservation/ReservationSummaryCard';
import ReservationSuccessTicket from '../components/reservation/ReservationSuccessTicket';

const ReservationPage = () => {
    const navigate = useNavigate();
    const { user, isLoaded, isSignedIn } = useUser();
    const { getToken } = useAuth();

    // Refs for auto-scroll
    const tableSectionRef = useRef(null);
    const infoSectionRef = useRef(null);

    // UI states
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [loadingSubmit, setLoadingSubmit] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);

    // Initial data
    const [areas, setAreas] = useState([]);
    const [tables, setTables] = useState([]);
    const [availableTables, setAvailableTables] = useState(null); // null means not checked yet
    const [createdReservation, setCreatedReservation] = useState(null);

    // Form data
    const [formData, setFormData] = useState({
        customerName: '',
        customerPhone: '',
        customerEmail: '',
        customerId: '',
        guestCount: 2,
        reservationDate: new Date().toLocaleDateString('en-CA'),
        startTime: '18:00',
        specialRequests: '',
        tableId: null,
        areaId: 'all'
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    // 1. Auto-fill from Basic Clerk User Info
    useEffect(() => {
        if (isLoaded && isSignedIn && user) {
            setFormData(prev => ({
                ...prev,
                customerName: user.fullName || prev.customerName,
                customerEmail: user.primaryEmailAddress?.emailAddress || prev.customerEmail,
                customerId: user.id
            }));

            // 2. Fetch Detailed Profile from Backend for Phone Number
            const fetchFullProfile = async () => {
                try {
                    const token = await getToken();
                    const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL}/api/users/me`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    if (data) {
                        setFormData(prev => ({
                            ...prev,
                            customerPhone: data.phoneNumber || prev.customerPhone,
                        }));
                    }
                } catch (err) {
                    console.error("Error fetching full profile:", err);
                }
            };
            fetchFullProfile();
        }
    }, [isLoaded, isSignedIn, user, getToken]);

    // 3. Auto-scroll to Table Selection when available tables found
    useEffect(() => {
        if (availableTables && availableTables.length > 0 && tableSectionRef.current) {
            setTimeout(() => {
                tableSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        }
    }, [availableTables]);

    // 4. Auto-scroll to Customer Info when table selected
    useEffect(() => {
        if (formData.tableId && infoSectionRef.current) {
            setTimeout(() => {
                infoSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        }
    }, [formData.tableId]);

    // 5. Scroll to top when reservation finished (Step 3)
    useEffect(() => {
        if (step === 3) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [step]);

    const fetchInitialData = async () => {
        try {
            const [areasData, tablesData] = await Promise.all([
                tablesAPI.areas.getAll(),
                tablesAPI.tables.getAll()
            ]);
            setAreas(areasData);
            setTables(tablesData);
        } catch (error) {
            console.error("Error fetching data:", error);
            toast.error("Failed to load restaurant data.");
        }
    };

    const updateForm = (data) => {
        setFormData(prev => {
            const next = { ...prev, ...data };
            // If user changes date, time, or guest count, clear available tables to force re-check
            if ('reservationDate' in data || 'startTime' in data || 'guestCount' in data || 'areaId' in data) {
                setAvailableTables(null);
                next.tableId = null;
                setErrorMsg(null);
            }
            return next;
        });
    };

    const handleCheckAvailability = async () => {
        if (!formData.reservationDate || !formData.startTime || !formData.guestCount) {
            toast.error("Vui lòng nhập đủ Ngày, Giờ và Số lượng khách");
            return;
        }

        setLoading(true);
        setErrorMsg(null);
        setAvailableTables(null);
        setFormData(f => ({ ...f, tableId: null })); // reset

        try {
            const response = await reservationsAPI.getAvailableTables(formData.reservationDate, formData.startTime);

            // Filter by area if selected
            let filtered = response;
            if (formData.areaId !== 'all') {
                filtered = response.filter(t => t.areaId === formData.areaId);
            }

            // Further filter by capacity
            filtered = filtered.filter(t => (t.maxCapacity || t.capacity || 4) >= formData.guestCount);

            if (filtered.length === 0) {
                setErrorMsg(`Không tìm thấy bàn phù hợp cho ${formData.guestCount} người lúc ${formData.startTime}.`);
            }

            setAvailableTables(filtered);
            setStep(2); // Progress indicator

        } catch (error) {
            toast.error("Không thể kiểm tra bàn trống.");
            setErrorMsg("Hệ thống lỗi hoặc mất kết nối.");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        setLoadingSubmit(true);
        try {
            const startDateTime = new Date(`${formData.reservationDate}T${formData.startTime}:00`);
            const endDateTime = new Date(startDateTime.getTime() + 2 * 60 * 60 * 1000);

            const formatLocal = (d) => {
                const pad = (n) => String(n).padStart(2, '0');
                return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
            };

            const finalStartTime = formatLocal(startDateTime);
            const finalEndTime = formatLocal(endDateTime);

            const response = await reservationsAPI.create({
                customerName: formData.customerName,
                customerPhone: formData.customerPhone,
                customerEmail: formData.customerEmail,
                customerId: formData.customerId,
                tableId: formData.tableId,
                guestCount: formData.guestCount,
                reservationDate: formData.reservationDate,
                startTime: finalStartTime,
                endTime: finalEndTime,
                specialRequests: formData.specialRequests
            });

            setCreatedReservation(response);
            toast.success("Đặt bàn thành công!");
            setStep(3); // Success Step

        } catch (error) {
            console.error("❌ Lỗi khi thực hiện đặt bàn:", {
                message: error.message,
                status: error.response?.status,
                data: error.response?.data,
                config: error.config
            });

            if (error.response && error.response.status === 409) {
                toast.error("Bàn này đã được đặt trong khung giờ này. Vui lòng chọn bàn hoặc giờ khác!");
                // Clear selected table and require re-check
                setFormData(f => ({ ...f, tableId: null }));
                setAvailableTables(null);
                setStep(1);
            } else if (error.code === 'ECONNABORTED') {
                toast.error("Yêu cầu quá hạn (Timeout). Vui lòng kiểm tra lại kết nối mạng hoặc thử lại.");
            } else {
                toast.error(error.response?.data?.message || "Lỗi kết nối máy chủ. Vui lòng thử lại sau.");
            }
        } finally {
            setLoadingSubmit(false);
        }
    };

    const handleBookAnother = () => {
        setFormData(prev => ({
            ...prev,
            specialRequests: '',
            tableId: null
        }));
        setAvailableTables(null);
        setCreatedReservation(null);
        setErrorMsg(null);
        setStep(1);
    };

    const selectedTable = tables.find(t => t.id === formData.tableId);

    // Get tables of current area for schematic display
    const areaTables = formData.areaId === 'all'
        ? tables
        : tables.filter(t => t.areaId === formData.areaId);

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-6xl mx-auto">
                {/* HEADERS */}
                <div className="text-center mb-10">
                    <motion.h1
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-6xl font-black text-gray-900 mb-4 tracking-tighter uppercase font-serif"
                    >
                        Đặt bàn <span className="text-red-500 italic">Trực Tuyến</span>
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="text-gray-500 font-medium text-sm md:text-base max-w-2xl mx-auto leading-relaxed"
                    >
                        Trải nghiệm không gian ẩm thực tuyệt vời cùng gia đình và bạn bè. Đặt trước để chọn được vị trí ưng ý nhất!
                    </motion.p>
                </div>

                <ReservationStepIndicator currentStep={step} />

                <AnimatePresence mode="wait">
                    {step < 3 ? (
                        <motion.div
                            key="form-layout"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="lg:grid lg:grid-cols-12 gap-8 items-start relative mt-8"
                        >
                            {/* CỘT TRÁI (Form điều điền) */}
                            <div className="lg:col-span-8 space-y-6">
                                <ReservationDetailsForm
                                    formData={formData}
                                    updateForm={updateForm}
                                    handleCheckAvailability={handleCheckAvailability}
                                    loading={loading}
                                    areas={areas}
                                />

                                <div ref={tableSectionRef} className="scroll-mt-24">
                                    <TableSelection
                                        allTables={areaTables}
                                        availableTables={availableTables}
                                        formData={formData}
                                        updateForm={updateForm}
                                        errorMsg={errorMsg}
                                    />
                                </div>

                                <div ref={infoSectionRef} className="scroll-mt-24">
                                    <CustomerInfoForm
                                        formData={formData}
                                        updateForm={updateForm}
                                    />
                                </div>
                            </div>

                            {/* CỘT PHẢI (Summary Card) */}
                            <div className="lg:col-span-4 mt-8 lg:mt-0 lg:sticky lg:top-24 h-fit">
                                <ReservationSummaryCard
                                    formData={formData}
                                    selectedTable={selectedTable}
                                    loadingSubmit={loadingSubmit}
                                    onSubmit={handleSubmit}
                                />
                            </div>
                        </motion.div>
                    ) : (
                        <ReservationSuccessTicket
                            key="success-ticket"
                            reservation={createdReservation}
                            formData={formData}
                            selectedTable={selectedTable}
                            onBookAnother={handleBookAnother}
                            onGoHome={() => navigate('/')}
                        />
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default ReservationPage;