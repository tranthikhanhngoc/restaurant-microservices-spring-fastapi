import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import orderAPI from '../services/orderAPI';
import tableAPI from '../services/tableAPI';

const DineInContext = createContext({});

export const useDineIn = () => useContext(DineInContext);

export const DineInProvider = ({ children }) => {
    const { user, isLoaded, isSignedIn } = useUser();
    const [activeDineInTable, setActiveDineInTable] = useState(() => {
        const saved = localStorage.getItem('dineInTable');
        return saved ? JSON.parse(saved) : null;
    });
    const [activeDineInOrderId, setActiveDineInOrderId] = useState(() => {
        return localStorage.getItem('dineInOrderId');
    });
    const [isLoading, setIsLoading] = useState(true);

    const checkActiveDineIn = async (userId) => {
        setIsLoading(true);
        try {
            const res = await orderAPI.order.getActiveDineInForCustomer(userId);
            if (res && res.data) {
                const order = res.data;
                const tblId = order.restaurantDetails?.tableId;
                
                if (tblId) {
                    const tblInfo = await tableAPI.tables.getById(tblId);
                    const tableObj = tblInfo;
                    const tableData = {
                        tableId: tblId,
                        tableName: tableObj?.name || 'Bàn',
                        areaName: tableObj?.areaName || 'Khu vực',
                        qrToken: tableObj?.qrCodeToken,
                        connectedAt: new Date().toISOString()
                    };
                    
                    setActiveDineInTable(tableData);
                    setActiveDineInOrderId(order.id);
                    localStorage.setItem('dineInTable', JSON.stringify(tableData));
                    localStorage.setItem('dineInOrderId', order.id);
                }
            } else {
                setActiveDineInTable(null);
                setActiveDineInOrderId(null);
                localStorage.removeItem('dineInTable');
                localStorage.removeItem('dineInOrderId');
            }
        } catch (error) {
            console.error("Error fetching active dine-in order:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (!isLoaded) return;
        
        if (isSignedIn && user?.id) {
            checkActiveDineIn(user.id);
        } else if (!isSignedIn) {
            setActiveDineInTable(null);
            setActiveDineInOrderId(null);
            localStorage.removeItem('dineInTable');
            localStorage.removeItem('dineInOrderId');
            setIsLoading(false);
        }
    }, [isLoaded, isSignedIn, user?.id]);

    const connectTable = async (tableId, qrCodeToken) => {
        try {
            const customerId = user?.id || null;
            const customerName = user ? (user.fullName || user.username) : null;
            
            const result = await tableAPI.tables.connectTable(tableId, qrCodeToken, customerId, customerName);
            
            const tableData = {
                tableId: result.tableId,
                tableName: result.tableName,
                areaName: result.areaName,
                qrToken: qrCodeToken,
                connectedAt: new Date().toISOString(),
            };
            
            setActiveDineInTable(tableData);
            localStorage.setItem('dineInTable', JSON.stringify(tableData));
            
            setActiveDineInOrderId(null);
            localStorage.removeItem('dineInOrderId');
            
            return tableData;
        } catch (err) {
            throw err;
        }
    };

    const clearDineInSession = () => {
        setActiveDineInTable(null);
        setActiveDineInOrderId(null);
        localStorage.removeItem('dineInTable');
        localStorage.removeItem('dineInOrderId');
    };

    const value = {
        activeDineInTable,
        activeDineInOrderId,
        isLoading,
        connectTable,
        refreshDineIn: () => user?.id && checkActiveDineIn(user.id),
        clearDineInSession,
        setActiveDineInOrderId: (id) => {
            setActiveDineInOrderId(id);
            if (id) {
                localStorage.setItem('dineInOrderId', id);
            } else {
                localStorage.removeItem('dineInOrderId');
            }
        }
    };

    return (
        <DineInContext.Provider value={value}>
            {children}
        </DineInContext.Provider>
    );
};
