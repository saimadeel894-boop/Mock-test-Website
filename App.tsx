import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import ModeratorDashboard from './components/AdminDashboard'; // Using the file but renamed component inside
import StudentDashboard from './components/StudentDashboard';
import TestRunner from './components/TestRunner';
import Subscription from './components/Subscription';
import Settings from './components/Settings';
import Navbar from './components/Navbar';
import { User, Test, UserRole } from './types';
import { mockStore } from './services/mockStore';

// Simple Route Type
type Route = 'login' | 'dashboard' | 'subscription' | 'test-runner' | 'settings';

const App: React.FC = () => {
  // Lazy initialization of user state to prevent flicker
  const [currentUser, setCurrentUser] = useState<User | null>(() => mockStore.getCurrentUser());
  const [currentRoute, setCurrentRoute] = useState<Route>(() => mockStore.getCurrentUser() ? 'dashboard' : 'login');
  
  const [activeTest, setActiveTest] = useState<Test | null>(null);
  const [tests, setTests] = useState<Test[]>([]);

  useEffect(() => {
    // Only fetch tests on mount
    setTests(mockStore.getTests());
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setCurrentRoute('dashboard');
  };

  const handleLogout = () => {
    mockStore.logout();
    setCurrentUser(null);
    setActiveTest(null);
    setCurrentRoute('login');
  };

  const handleNavigate = (page: string) => {
    setCurrentRoute(page as Route);
  };

  const handleStartTest = (test: Test) => {
    setActiveTest(test);
    setCurrentRoute('test-runner');
  };

  const handleSubscribeSuccess = () => {
    const updatedUser = mockStore.getCurrentUser();
    setCurrentUser(updatedUser);
    setCurrentRoute('dashboard');
  };

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
  };

  // --- Router Logic ---

  if (!currentUser || currentRoute === 'login') {
      return <Login onLogin={handleLogin} />;
  }

  return (
      <div className="min-h-screen bg-white font-sans text-gray-900">
          <Navbar 
            user={currentUser} 
            onLogout={handleLogout} 
            onNavigate={handleNavigate}
          />
          
          <main>
            {currentRoute === 'test-runner' && activeTest ? (
                <TestRunner 
                    test={activeTest} 
                    userEmail={currentUser.email}
                    onExit={() => handleNavigate('dashboard')} 
                />
            ) : currentRoute === 'subscription' ? (
                <Subscription 
                    user={currentUser} 
                    onSuccess={handleSubscribeSuccess} 
                />
            ) : currentRoute === 'settings' ? (
                <Settings 
                    user={currentUser} 
                    onUpdateUser={handleUpdateUser}
                />
            ) : currentUser.role === UserRole.ADMIN ? (
                <ModeratorDashboard 
                    tests={tests} 
                    setTests={setTests} 
                />
            ) : (
                <StudentDashboard 
                    user={currentUser} 
                    tests={tests} 
                    onStartTest={handleStartTest} 
                    onSubscribe={() => handleNavigate('subscription')}
                />
            )}
          </main>
      </div>
  );
};

export default App;