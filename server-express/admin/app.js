const { useState } = React;

// App Component
function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(!!getToken());
    const [currentPage, setCurrentPage] = useState('dashboard');

    const handleLogout = () => {
        removeToken();
        setIsAuthenticated(false);
        setCurrentPage('dashboard');
    };

    if (!isAuthenticated) {
        return <Login onLogin={() => setIsAuthenticated(true)} />;
    }

    switch (currentPage) {
        case 'users':
            return (
                <Users
                    onBack={() => setCurrentPage('dashboard')}
                    onLogout={handleLogout}
                />
            );
        default:
            return (
                <Dashboard
                    onNavigate={setCurrentPage}
                    onLogout={handleLogout}
                />
            );
    }
}

// Render
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
