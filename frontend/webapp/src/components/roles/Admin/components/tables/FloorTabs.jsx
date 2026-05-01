import React from 'react';
import { Home, Building2, Trees, Crown } from 'lucide-react';

const FloorTabs = ({ activeFloor, onFloorChange, floors }) => {
    const iconMap = {
        'Tầng 1': Home,
        'Tầng 2': Building2,
        'Sân vườn': Trees,
        'Phòng VIP': Crown
    };

    return (
        <div className="flex gap-2 overflow-x-auto pb-2">
            {floors.map((floor) => {
                const Icon = iconMap[floor.name] || Home;
                const isActive = activeFloor === floor.id;

                return (
                    <button
                        key={floor.id}
                        onClick={() => onFloorChange(floor.id)}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition-all whitespace-nowrap ${isActive
                            ? 'bg-gradient-to-r from-admin-primary-200 to-admin-primary-400 text-white shadow-lg'
                            : 'bg-white text-gray-600 hover:bg-admin-primary-50 border border-gray-200'
                            }`}
                    >
                        <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                        {floor.name}
                    </button>
                );
            })}
        </div>
    );
};

export default FloorTabs;
