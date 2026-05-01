import React from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

const ReservationStepIndicator = ({ currentStep }) => {
    const steps = [
        { num: 1, title: 'Thông tin' },
        { num: 2, title: 'Chọn bàn' },
        { num: 3, title: 'Hoàn thành' }
    ];

    return (
        <div className="flex items-center justify-center mb-8 relative z-10">
            {steps.map((step, idx) => {
                const isCompleted = currentStep > step.num;
                const isActive = currentStep === step.num;
                
                return (
                    <React.Fragment key={step.num}>
                        <div className="flex flex-col items-center relative gap-2">
                            <motion.div 
                                initial={false}
                                animate={{
                                    backgroundColor: isCompleted ? '#10b981' : isActive ? '#ef4444' : '#f3f4f6',
                                    scale: isActive ? 1.1 : 1,
                                    color: (isCompleted || isActive) ? '#fff' : '#9ca3af'
                                }}
                                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shadow-sm border-2 ${
                                    isCompleted ? 'border-emerald-500' : isActive ? 'border-red-500' : 'border-gray-200'
                                }`}
                            >
                                {isCompleted ? <Check className="w-5 h-5" /> : step.num}
                            </motion.div>
                            <span className={`text-[11px] font-bold uppercase tracking-wider absolute -bottom-6 w-max ${
                                isActive ? 'text-red-600' : isCompleted ? 'text-emerald-600' : 'text-gray-400'
                            }`}>
                                {step.title}
                            </span>
                        </div>

                        {idx < steps.length - 1 && (
                            <div className="w-16 sm:w-24 md:w-32 h-1 mx-2 sm:mx-4 rounded-full bg-gray-200 overflow-hidden mt-[-24px]">
                                <motion.div 
                                    className="h-full bg-emerald-500"
                                    initial={{ width: '0%' }}
                                    animate={{ width: isCompleted ? '100%' : '0%' }}
                                    transition={{ duration: 0.3 }}
                                />
                            </div>
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
};

export default ReservationStepIndicator;
