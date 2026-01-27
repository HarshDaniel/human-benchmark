import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CustomAlert, CustomAlertButton } from '../components';

interface AlertOptions {
    title: string;
    message: string;
    buttons?: CustomAlertButton[];
}

interface AlertContextType {
    showAlert: (title: string, message: string, buttons?: CustomAlertButton[]) => void;
    hideAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export function AlertProvider({ children }: { children: ReactNode }) {
    const [visible, setVisible] = useState(false);
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [buttons, setButtons] = useState<CustomAlertButton[]>([]);

    const showAlert = (title: string, message: string, buttons: CustomAlertButton[] = []) => {
        setTitle(title);
        setMessage(message);
        setButtons(buttons);
        setVisible(true);
    };

    const hideAlert = () => {
        setVisible(false);
    };

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert }}>
            {children}
            <CustomAlert
                visible={visible}
                title={title}
                message={message}
                buttons={buttons}
                onClose={hideAlert}
            />
        </AlertContext.Provider>
    );
}

export function useAlert() {
    const context = useContext(AlertContext);
    if (context === undefined) {
        throw new Error('useAlert must be used within an AlertProvider');
    }
    return context;
}
