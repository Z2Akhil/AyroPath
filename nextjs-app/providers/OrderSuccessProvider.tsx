'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import OrderSuccessCard from '@/components/booking/OrderSuccessCard';

interface OrderSuccessContextType {
    isOrderSuccess: boolean;
    orderData: OrderSummary | null;
    showSuccessCard: (data: OrderSummary) => void;
    hideSuccessCard: () => void;
}

const OrderSuccessContext = createContext<OrderSuccessContextType | undefined>(undefined);

export const useOrderSuccess = () => {
    const context = useContext(OrderSuccessContext);
    if (!context) {
        throw new Error('useOrderSuccess must be used within an OrderSuccessProvider');
    }
    return context;
};

export const OrderSuccessProvider = ({ children }: { children: ReactNode }) => {
    const [isOrderSuccess, setIsOrderSuccess] = useState(false);
    const [orderData, setOrderData] = useState<OrderSummary | null>(null);

    const showSuccessCard = (data: OrderSummary) => {
        setOrderData(data);
        setIsOrderSuccess(true);
    };

    const hideSuccessCard = () => {
        setIsOrderSuccess(false);
        setOrderData(null);
    };

    return (
        <OrderSuccessContext.Provider value={{ isOrderSuccess, orderData, showSuccessCard, hideSuccessCard }}>
            {children}
            {isOrderSuccess && orderData && (
                <OrderSuccessCard
                    orderId={orderData.orderId}
                    labRef={orderData.labRef}
                    packageName={orderData.packageName}
                    amount={orderData.amount}
                    onClose={hideSuccessCard}
                />
            )}
        </OrderSuccessContext.Provider>
    );
};

interface OrderSummary { orderId: string; packageName: string; amount: number | string; labRef?: string }
