import React, { useState } from 'react';
import { User } from '../types';
import { mockStore } from '../services/mockStore';
import { Check, Loader2, CreditCard, Lock } from 'lucide-react';

interface SubscriptionProps {
  user: User;
  onSuccess: () => void;
}

const Subscription: React.FC<SubscriptionProps> = ({ user, onSuccess }) => {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubscribe = () => {
    setIsProcessing(true);
    // Simulate Stripe API call
    setTimeout(() => {
        mockStore.subscribeUser();
        setIsProcessing(false);
        onSuccess();
    }, 2000);
  };

  if (user.isSubscribed) {
      return (
          <div className="min-h-[80vh] flex flex-col items-center justify-center p-4">
              <div className="bg-green-50 p-12 rounded-2xl border border-green-100 text-center max-w-lg">
                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Check size={32} />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Premium Member</h2>
                  <p className="text-gray-600 mb-6">You have unlimited access to all tests and AI grading features.</p>
                  <button onClick={onSuccess} className="text-green-700 font-bold hover:underline">Return to Dashboard</button>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Upgrade to Premium</h2>
        <p className="mt-4 text-lg text-gray-500">Unlock full access to all Mock Tests and detailed AI Feedback.</p>
      </div>

      <div className="mt-12 max-w-md mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 transform transition-all hover:scale-105">
        <div className="px-6 py-8 sm:p-10 sm:pb-6">
          <div className="flex justify-center">
            <span className="inline-flex px-4 py-1 rounded-full text-sm font-semibold tracking-wide uppercase bg-red-100 text-red-600">
              Pro Access
            </span>
          </div>
          <div className="mt-4 flex justify-center text-6xl font-extrabold text-gray-900">
            $29
            <span className="ml-1 text-2xl font-medium text-gray-500 self-end mb-2">/mo</span>
          </div>
          <div className="mt-6 text-center text-sm text-gray-500 italic">
             Mock Stripe Integration
          </div>
        </div>
        <div className="px-6 pt-6 pb-8 bg-gray-50 sm:px-10 sm:py-10">
          <ul className="space-y-4">
            {['Access to all premium tests', 'Listening, Reading & Writing modules', 'Detailed AI Grading & Feedback', 'Progress Tracking'].map((feat) => (
              <li key={feat} className="flex items-start">
                <div className="flex-shrink-0">
                  <Check className="h-6 w-6 text-green-500" />
                </div>
                <p className="ml-3 text-base text-gray-700">{feat}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <button
              onClick={handleSubscribe}
              disabled={isProcessing}
              className="w-full flex items-center justify-center px-5 py-4 border border-transparent text-lg font-medium rounded-xl text-white bg-red-600 hover:bg-red-700 transition-colors shadow-lg"
            >
              {isProcessing ? (
                  <>
                    <Loader2 className="animate-spin mr-2" /> Processing...
                  </>
              ) : (
                  <>
                    Subscribe Now
                  </>
              )}
            </button>
          </div>
        </div>
      </div>
      
      <div className="mt-8 text-center text-xs text-gray-400">
          This is a simulated payment screen. No real money is processed.
      </div>
    </div>
  );
};

export default Subscription;