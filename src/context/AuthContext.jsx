import { createContext, useState, useContext } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const savedUser = sessionStorage.getItem('user_name');
        const savedRole = sessionStorage.getItem('role');
        return savedUser ? { name: savedUser, role: savedRole } : null;
    });
    const loading = false;

    const login = async (username) => {
        if (!username || username.trim() === '') {
            return { success: false, message: 'Por favor, ingrese un nombre.' };
        }

        const fullName = username.trim();
        saveAuthData(fullName, 'analista');
        return { success: true };
    };

    const saveAuthData = (name, role) => {
        sessionStorage.setItem('user_name', name);
        sessionStorage.setItem('role', role);
        setUser({ name, role });
    };

    const logout = async () => {
        sessionStorage.clear();
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
