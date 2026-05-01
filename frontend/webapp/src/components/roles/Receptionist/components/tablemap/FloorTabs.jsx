import React from 'react';
import { Layers } from 'lucide-react';

// FloorTabs component for Receptionist with fuchsia theme
const FloorTabs = ({ activeFloor, onFloorChange, floors }) => {
    // Icon mapping for different floor types
    const getFloorIcon = (floor) => {
        return Layers;
    };

    return (
        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
            <span className="text-sm font-semibold text-gray-500 whitespace-nowrap">Khu vực:</span>
            <div className="flex gap-2">
                {floors.map((floor) => {
                    const isActive = floor.id === activeFloor;
                    const Icon = getFloorIcon(floor);

                    return (
                        <button
                            key={floor.id}
                            onClick={() => onFloorChange(floor.id)}
                            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all whitespace-nowrap ${isActive
                                ? 'bg-gradient-to-r from-admin-primary-400 to-admin-primary-600 text-white shadow-lg'
                                : 'bg-white text-gray-600 hover:bg-admin-primary-50 border border-gray-200'
                                }`}
                        >
                            <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                            <span>{floor.name}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default FloorTabs;
