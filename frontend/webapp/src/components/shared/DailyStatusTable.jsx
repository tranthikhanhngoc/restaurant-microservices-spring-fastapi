import React from 'react';
import { motion } from 'framer-motion';

/**
 * DailyStatusTable Component
 * @param {Array} rows - Array of objects: { icon: LucideIcon, label: string, value: string|number, unit: string, description: string, colorClass: string }
 * @param {string} title - Table title
 * @param {string} subtitle - Table subtitle
 */
const DailyStatusTable = ({ rows, title, subtitle, footerNote, footerIcon: FooterIcon }) => {
    return (
        <div className="space-y-4">
            {(title || subtitle) && (
                <div>
                    {title && <h2 className="text-xl font-bold text-gray-800">{title}</h2>}
                    {subtitle && <p className="text-gray-500 text-xs mt-1">{subtitle}</p>}
                </div>
            )}

            <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
            >
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-5 py-3.5 font-medium text-gray-500">Tiêu chí báo cáo</th>
                                <th className="px-5 py-3.5 font-medium text-gray-500 text-center">Kết quả</th>
                                <th className="px-5 py-3.5 font-medium text-gray-500 w-full text-right">Mô tả</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${row.colorClass || 'bg-gray-50 text-gray-600'}`}>
                                                {row.icon && <row.icon className="w-4 h-4" />}
                                            </div>
                                            <span className="font-semibold text-gray-700">{row.label}</span>
                                        </div>
                                    </td>
                                    <td className="px-5 py-4 text-center">
                                        <span className={`font-bold text-base ${row.valueClass || 'text-gray-800'}`}>{row.value}</span>
                                        {row.unit && <span className="text-gray-500 ml-1 text-xs">{row.unit}</span>}
                                    </td>
                                    <td className="px-5 py-4 text-gray-500 text-xs text-right whitespace-normal">
                                        {row.description}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </motion.div>
            
            {footerNote && (
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
                    <div className="bg-white p-1.5 rounded-lg shadow-sm flex-shrink-0 mt-0.5">
                        {FooterIcon ? <FooterIcon className="w-4 h-4 text-blue-500" /> : null}
                    </div>
                    <p className="text-gray-600 text-xs leading-relaxed">
                        <strong className="text-blue-700">Lưu ý:</strong> {footerNote}
                    </p>
                </div>
            )}
        </div>
    );
};

export default DailyStatusTable;
