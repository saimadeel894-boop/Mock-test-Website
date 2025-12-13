import React, { useState } from 'react';
import { User } from '../types';
import { mockStore } from '../services/mockStore';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLogin) {
        const user = mockStore.login(email, password);
        if (user) {
            onLogin(user);
        } else {
            setError('Invalid credentials. (Hint: admin@org / changeme)');
        }
    } else {
        if (!email || !password || !name) {
            setError('Please fill all fields');
            return;
        }
        const user = mockStore.signup(email, name);
        onLogin(user);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 font-sans p-4">
      <div className="mb-12 text-center">
          <h1 className="text-5xl font-black uppercase tracking-tighter text-black mb-2">MOCK TEST PORTAL</h1>
      </div>
      
      <div className="bg-white p-10 w-full max-w-md text-center shadow-sm rounded-none border border-gray-200">
        <h2 className="text-4xl font-bold text-red-600 mb-2">{isLogin ? 'Log in' : 'Sign up'}</h2>
        <p className="text-gray-400 text-sm mb-8 mt-4">( for both admin and students )</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
           {!isLogin && (
            <div className="text-left">
               <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-4 bg-gray-100 border-none rounded outline-none focus:ring-2 focus:ring-red-500 transition-all placeholder-gray-400"
              />
            </div>
          )}

          <div className="text-left">
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-4 bg-gray-100 border-none rounded outline-none focus:ring-2 focus:ring-red-500 transition-all placeholder-gray-400"
            />
          </div>
          <div className="text-left">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-4 bg-gray-100 border-none rounded outline-none focus:ring-2 focus:ring-red-500 transition-all placeholder-gray-400"
            />
          </div>
          
          {error && <p className="text-red-500 text-sm text-left">{error}</p>}

          <button 
            type="submit"
            className="w-full py-4 bg-black text-white font-bold rounded hover:bg-gray-800 transition-colors mt-6 uppercase tracking-wider"
          >
            {isLogin ? 'Enter Portal' : 'Create Account'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100">
            <button onClick={() => setIsLogin(!isLogin)} className="text-gray-400 text-sm hover:text-black transition-colors">
                {isLogin ? "Need an account? Sign up" : "Have an account? Log in"}
            </button>
        </div>
      </div>
      
      <div className="mt-8 text-center text-xs text-gray-400">
          <p>Demo Credentials:</p>
          <p>Admin: admin@org / changeme</p>
          <p>Student: student@org / [any]</p>
      </div>
    </div>
  );
};

export default Login;