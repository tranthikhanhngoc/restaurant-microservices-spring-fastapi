import React from 'react';
import { FaMoneyBillWave, FaTruck, FaMoneyCheckAlt, FaMedal, FaChevronRight } from 'react-icons/fa';

// --- SVG CHart cho Biểu đồ thu nhập ---
const IncomeChart = () => {
    const W = 800, H = 240, PX = 60, PY = 20;
    const xLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const yLabels = ['300.000₫', '200.000₫', '100.000₫', '0'];

    // Data values (appoximated from image)
    const redData = [10000, 70000, 30000, 120000, 60000, 300000, 40000];
    const greenData = [40000, 100000, 30000, 150000, 60000, 120000, 110000];
    const maxVal = 300000;

    const xStep = (W - PX * 2) / (xLabels.length - 1);

    // Points
    const getPts = (data) => data.map((val, i) => ({
        x: PX + i * xStep,
        y: PY + (1 - val / maxVal) * (H - PY * 2 - 20) // -20 for x axis labels
    }));

    const redPts = getPts(redData);
    const greenPts = getPts(greenData);

    const redPoly = redPts.map(p => `${p.x},${p.y}`).join(' ');
    const greenPoly = greenPts.map(p => `${p.x},${p.y}`).join(' ');

    const chartBottom = H - 20;
    const redArea = `${redPts[0].x},${chartBottom} ${redPoly} ${redPts[redPts.length - 1].x},${chartBottom}`;
    const greenArea = `${greenPts[0].x},${chartBottom} ${greenPoly} ${greenPts[greenPts.length - 1].x},${chartBottom}`;

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full min-h-[200px]" preserveAspectRatio="none">
            <defs>
                <linearGradient id="redGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="greenGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
            </defs>

            {/* Grid lines & Y Labels */}
            {yLabels.map((lbl, i) => {
                const y = PY + (i / 3) * (H - PY * 2 - 20);
                return (
                    <g key={i}>
                        <text x={PX - 10} y={y + 4} textAnchor="end" fontSize="12" fill="#6b7280">{lbl}</text>
                        <line x1={PX} y1={y} x2={W - PX} y2={y} stroke="#f3f4f6" strokeWidth="1" />
                    </g>
                );
            })}

            {/* X Labels */}
            {xLabels.map((lbl, i) => (
                <text key={i} x={PX + i * xStep} y={H} textAnchor="middle" fontSize="12" fill="#6b7280">{lbl}</text>
            ))}

            {/* Areas */}
            <polygon points={greenArea} fill="url(#greenGradient)" />
            <polygon points={redArea} fill="url(#redGradient)" />

            {/* Lines */}
            <polyline points={greenPoly} fill="none" stroke="#10b981" strokeWidth="2.5" />
            <polyline points={redPoly} fill="none" stroke="#ef4444" strokeWidth="2.5" />

            {/* Points */}
            {greenPts.map((p, i) => (
                <circle key={`g${i}`} cx={p.x} cy={p.y} r="5" fill="white" stroke="#10b981" strokeWidth="2.5" />
            ))}
            {redPts.map((p, i) => (
                <circle key={`r${i}`} cx={p.x} cy={p.y} r="5" fill="white" stroke="#ef4444" strokeWidth="2.5" />
            ))}
        </svg>
    );
};

// --- Stat Card Component ---
const StatCard = ({ title, value, subText = null, icon, bgClass, textClass }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 ${bgClass} ${textClass}`}>
            {icon}
        </div>
        <div>
            <p className="text-xs text-gray-500 font-medium mb-1">{title}</p>
            <p className="text-xl font-bold text-gray-900">{value}</p>
            {subText && <p className="text-xs text-gray-400 mt-1">{subText}</p>}
        </div>
    </div>
);

// --- Lịch sử Table Data ---
const txHistory = [
    { type: 'Cộng tiền đơn hàng', ref: '#CF-1023', amount: '+85.000₫', time: '14:30, 24/05/2024', status: 'Thành công', isPlus: true },
    { type: 'Rút tiền', ref: '-', amount: '-1.000.000₫', time: '10:15, 24/05/2024', status: 'Chờ xử lý', isPlus: false },
    { type: 'Thưởng tuần', ref: '-', amount: '+200.000₫', time: '09:00, 23/05/2024', status: 'Thành công', isPlus: true },
    { type: 'Cộng tiền đơn hàng', ref: '#CF-1021', amount: '+90.000₫', time: '18:45, 23/05/2024', status: 'Thành công', isPlus: true },
];

const WalletTestPage = () => {
    return (
        <div className="min-h-screen bg-gray-50/50 p-6 md:p-8 font-['Inter','Be_Vietnam_Pro',system-ui,sans-serif]">
            <div className="max-w-6xl mx-auto space-y-6">

                {/* Header Tiêu đề */}
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Ví tiền của tôi</h1>

                {/* Card Số dư ví (Red Gradient) */}
                <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-2xl shadow-md p-8 text-center text-white relative overflow-hidden">
                    <p className="text-sm font-medium mb-2 opacity-90">Tổng số dư ví</p>
                    <h2 className="text-4xl sm:text-5xl font-extrabold mb-8 tracking-tight">4.500.000<span className="underline decoration-2 underline-offset-4">đ</span></h2>

                    <div className="flex items-center justify-center gap-4">
                        <button className="px-6 py-2.5 bg-white text-red-600 font-semibold text-sm rounded-full shadow-sm hover:bg-gray-50 transition-colors active:scale-95">
                            Yêu cầu rút tiền cuối tháng (Gửi Nhân sự)
                        </button>
                    </div>

                    {/* Decorative circles */}
                    <div className="absolute -top-10 -left-10 w-32 h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
                    <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-black opacity-10 rounded-full blur-2xl"></div>
                </div>

                {/* 4 Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="Doanh thu trong ngày"
                        value="1.200.000₫"
                        subText="15 đơn"
                        icon={<FaMoneyBillWave />}
                        bgClass="bg-teal-50"
                        textClass="text-teal-500"
                    />
                    <StatCard
                        title="Tiền phí vận chuyển nhận được"
                        value="450.000₫"
                        icon={<FaTruck />}
                        bgClass="bg-orange-50"
                        textClass="text-orange-400"
                    />
                    <StatCard
                        title="Tiền thu hộ (COD) đang giữ"
                        value="2.850.000₫"
                        icon={<FaMoneyCheckAlt />}
                        bgClass="bg-emerald-50"
                        textClass="text-emerald-500"
                    />
                    <StatCard
                        title="Tiền thưởng/Hoa hồng"
                        value="300.000₫"
                        icon={<FaMedal />}
                        bgClass="bg-red-50"
                        textClass="text-red-400"
                    />
                </div>

                {/* Chart & Payment Method grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Biểu đồ */}
                    <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-6">Biểu đồ thu nhập</h3>
                        <div className="flex-1 w-full min-h-[220px]">
                            <IncomeChart />
                        </div>
                    </div>

                    {/* Quy trình rút tiền */}
                    <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                        <h3 className="text-base font-bold text-gray-900 mb-6">Quy trình xử lý rút tiền</h3>

                        <div className="border border-gray-100 rounded-xl p-4 flex flex-col gap-3 shadow-sm bg-gray-50/50 flex-1">
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">1</div>
                                <div>
                                    <p className="font-semibold text-gray-800 text-sm">Gửi yêu cầu</p>
                                    <p className="text-xs text-gray-500 mt-1">Gửi yêu cầu rút số dư khả dụng vào cuối mỗi tháng.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">2</div>
                                <div>
                                    <p className="font-semibold text-gray-800 text-sm">Nhân sự xét duyệt</p>
                                    <p className="text-xs text-gray-500 mt-1">Phòng Nhân sự sẽ đối soát và duyệt yêu cầu trong 1-3 ngày làm việc.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">3</div>
                                <div>
                                    <p className="font-semibold text-gray-800 text-sm">Nhận tiền qua lương</p>
                                    <p className="text-xs text-gray-500 mt-1">Tiền sẽ được cộng trực tiếp vào kỳ trả lương tài khoản ngân hàng đã đăng ký.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Lịch sử giao dịch Table */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-base font-bold text-gray-900 mb-5">Lịch sử giao dịch</h3>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs font-semibold text-gray-900 border-b-2 border-gray-100">
                                    <th className="pb-3 px-4 w-48">Loại giao dịch</th>
                                    <th className="pb-3 px-4">Mã đơn liên quan</th>
                                    <th className="pb-3 px-4">Số tiền</th>
                                    <th className="pb-3 px-4">Thời gian</th>
                                    <th className="pb-3 px-4 text-right">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {txHistory.map((tx, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="py-4 px-4 font-semibold text-gray-800">{tx.type}</td>
                                        <td className="py-4 px-4 text-gray-500 font-medium">{tx.ref}</td>
                                        <td className={`py-4 px-4 font-bold ${tx.isPlus ? 'text-emerald-500' : 'text-red-500'}`}>
                                            {tx.amount}
                                        </td>
                                        <td className="py-4 px-4 text-gray-500">{tx.time}</td>
                                        <td className="py-4 px-4 text-right">
                                            {tx.status === 'Thành công' ? (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                                                    Thành công
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                                                    Chờ xử lý
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default WalletTestPage;
