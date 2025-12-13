import React, { useState } from 'react';
import { User } from '../types';
import { mockStore } from '../services/mockStore';
import { User as UserIcon, Lock, Save, AlertCircle, CheckCircle } from 'lucide-react';

interface SettingsProps {
  user: User;
  onUpdateUser: (user: User) => void;
}

const Settings: React.FC<SettingsProps> = ({ user, onUpdateUser }) => {
  const [name, setName] = useState(user.name);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [profileMessage, setProfileMessage] = useState({ type: '', text: '' });
  const [securityMessage, setSecurityMessage] = useState({ type: '', text: '' });

  const handleProfileUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
        setProfileMessage({ type: 'error', text: 'Name cannot be empty.' });
        return;
    }

    const updated = mockStore.updateUser(user.email, { name });
    if (updated) {
        onUpdateUser(updated);
        setProfileMessage({ type: 'success', text: 'Profile updated successfully.' });
        setTimeout(() => setProfileMessage({ type: '', text: '' }), 3000);
    } else {
        setProfileMessage({ type: 'error', text: 'Failed to update profile.' });
    }
  };

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMessage({ type: '', text: '' });

    if (!oldPassword || !newPassword || !confirmPassword) {
        setSecurityMessage({ type: 'error', text: 'All password fields are required.' });
        return;
    }

    if (newPassword !== confirmPassword) {
        setSecurityMessage({ type: 'error', text: 'New passwords do not match.' });
        return;
    }

    if (newPassword.length < 6) {
        setSecurityMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
        return;
    }

    const success = mockStore.changePassword(user.email, oldPassword, newPassword);
    if (success) {
        setSecurityMessage({ type: 'success', text: 'Password changed successfully.' });
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setSecurityMessage({ type: '', text: '' }), 3000);
    } else {
        setSecurityMessage({ type: 'error', text: 'Incorrect current password.' });
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="w-full max-w-2xl space-y-8">
        
        <div>
            <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
            <p className="text-gray-500 mt-1">Manage your profile information and security.</p>
        </div>

        {/* Profile Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center gap-3">
                <div className="bg-red-50 p-2 rounded-full text-red-600">
                    <UserIcon size={20} />
                </div>
                <h2 className="font-bold text-gray-800 text-lg">Personal Information</h2>
            </div>
            
            <form onSubmit={handleProfileUpdate} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <input 
                            type="email" 
                            value={user.email} 
                            disabled 
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-500 cursor-not-allowed"
                        />
                        <p className="text-xs text-gray-400 mt-1">Email cannot be changed.</p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Account Role</label>
                        <input 
                            type="text" 
                            value={user.role} 
                            disabled 
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-500 cursor-not-allowed"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <input 
                            type="text" 
                            value={name} 
                            onChange={(e) => setName(e.target.value)}
                            className="w-full p-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none transition-all"
                        />
                    </div>
                </div>

                {profileMessage.text && (
                    <div className={`p-3 rounded-lg flex items-center gap-2 text-sm ${profileMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {profileMessage.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                        {profileMessage.text}
                    </div>
                )}

                <div className="flex justify-end">
                    <button type="submit" className="bg-black text-white px-6 py-2 rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center gap-2">
                        <Save size={16} /> Save Changes
                    </button>
                </div>
            </form>
        </div>

        {/* Security Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
             <div className="p-6 border-b border-gray-100 flex items-center gap-3">
                <div className="bg-blue-50 p-2 rounded-full text-blue-600">
                    <Lock size={20} />
                </div>
                <h2 className="font-bold text-gray-800 text-lg">Security</h2>
            </div>

            <form onSubmit={handlePasswordUpdate} className="p-6 space-y-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                    <input 
                        type="password" 
                        value={oldPassword} 
                        onChange={(e) => setOldPassword(e.target.value)}
                        className="w-full p-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none transition-all"
                    />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                        <input 
                            type="password" 
                            value={newPassword} 
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full p-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none transition-all"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                        <input 
                            type="password" 
                            value={confirmPassword} 
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full p-3 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-500 outline-none transition-all"
                        />
                    </div>
                </div>

                {securityMessage.text && (
                    <div className={`p-3 rounded-lg flex items-center gap-2 text-sm ${securityMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {securityMessage.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                        {securityMessage.text}
                    </div>
                )}

                <div className="flex justify-end">
                    <button type="submit" className="bg-gray-100 text-gray-900 hover:bg-gray-200 px-6 py-2 rounded-lg font-medium transition-colors">
                        Update Password
                    </button>
                </div>
            </form>
        </div>

      </div>
    </div>
  );
};

export default Settings;