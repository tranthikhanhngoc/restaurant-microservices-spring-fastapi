import React from 'react';
import { Check } from 'lucide-react';

const steps = ['Cart', 'Delivery & Payment', 'Confirmation', 'Successfull'];

const StepIndicator = ({ currentStep = 1 }) => {
    return (
        <div className="flex items-center justify-center w-full max-w-lg mx-auto mb-10">
            {steps.map((step, i) => {
                const stepNum = i + 1;
                // isCompletedOrActive: If the step is <= current step, it's considered active/done
                const isCompletedOrActive = stepNum <= currentStep;
                
                return (
                    <React.Fragment key={step}>
                        <div className="flex flex-col items-center shrink-0">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center shadow-sm transition-colors duration-300 ${isCompletedOrActive ? 'bg-red-500 shadow-red-200' : 'bg-gray-200 shadow-transparent'}`}>
                                <Check className={`w-3.5 h-3.5 transition-colors duration-300 ${isCompletedOrActive ? 'text-white' : 'text-gray-400'}`} strokeWidth={2.5} />
                            </div>
                            <span className={`text-[10px] mt-1 whitespace-nowrap text-center transition-colors duration-300 ${isCompletedOrActive ? 'text-gray-800 font-semibold' : 'text-gray-500'}`}>
                                {step}
                            </span>
                        </div>
                        {i < steps.length - 1 && (
                            <div className={`flex-1 h-0.5 mx-1 mb-4 transition-colors duration-300 ${stepNum < currentStep ? 'bg-red-400' : 'bg-gray-200'}`} />
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
};

export default StepIndicator;