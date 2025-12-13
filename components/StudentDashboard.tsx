import React, { useState } from 'react';
import { Test, TestStatus, User, GradingResult } from '../types';
import { Lock, Play, Star, History, ChevronUp, ChevronDown, Award, FileText, X, MessageSquare, BarChart3, Mic, ArrowRight, Volume2, PenTool } from 'lucide-react';
import { mockStore } from '../services/mockStore';

interface StudentDashboardProps {
  user: User;
  tests: Test[];
  onStartTest: (test: Test) => void;
  onSubscribe: () => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({ user, tests, onStartTest, onSubscribe }) => {
  const [selectedResult, setSelectedResult] = useState<GradingResult | null>(null);

  // Filter ONLY Active Tests as per PDF requirement "Only the activated test is here for the students"
  const activeTests = tests.filter(t => t.status === TestStatus.ACTIVE);

  // Fetch History
  const history = mockStore.getResultsForUser(user.email);

  return (
    <div className="flex flex-col items-center min-h-screen bg-[#f8f9fa] p-4 md:p-8">
      <div className="w-full max-w-5xl">
         
         {/* Welcome Banner */}
         <div className="mb-12 text-center md:text-left">
             <h1 className="text-3xl font-bold text-gray-900">Student Portal</h1>
             <p className="text-gray-500 mt-2">Welcome back, {user.name}.</p>
         </div>

         {/* Active Tests Section */}
         <div className="mb-12 flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-1 w-full">
                <div className="flex items-center gap-2 mb-6">
                    <h2 className="text-lg font-bold text-gray-800">Available Tests</h2>
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">Live</span>
                </div>

                {activeTests.length === 0 ? (
                    <div className="bg-white p-8 rounded-xl border border-dashed border-gray-300 text-center text-gray-400">
                        No active tests available at the moment. Please check back later.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {activeTests.map(test => (
                            <div key={test.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 hover:shadow-md transition-shadow">
                                <div className="flex-1">
                                    <h3 className="font-bold text-xl text-gray-900">{test.name}</h3>
                                    <p className="text-gray-500 text-sm mt-2">{test.description}</p>
                                    <div className="flex gap-2 mt-4">
                                        {['Reading', 'Listening', 'Writing', 'Speaking'].map(m => (
                                            <span key={m} className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded font-medium">{m}</span>
                                        ))}
                                    </div>
                                </div>
                                
                                {test.isPremium && !user.isSubscribed ? (
                                    <button 
                                        onClick={onSubscribe}
                                        className="bg-gray-900 text-white px-8 py-3 rounded-full font-bold flex items-center gap-2 hover:bg-gray-800 transition-colors"
                                    >
                                        <Lock size={16} /> Unlock Premium
                                    </button>
                                ) : (
                                    <button 
                                        onClick={() => onStartTest(test)}
                                        className="bg-red-600 text-white px-10 py-3 rounded-full font-bold shadow-lg hover:bg-red-700 hover:scale-105 transition-all flex items-center gap-2"
                                    >
                                        Start Test <ArrowRight size={18} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Side Panel: History Summary */}
            <div className="w-full md:w-80 shrink-0">
                <h2 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <History size={18} /> Recent History
                </h2>
                
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                    {history.length === 0 ? (
                        <div className="p-6 text-center text-gray-400 text-sm">No test history found.</div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {history.slice(0, 5).map((result, idx) => (
                                <div key={idx} className="p-4 hover:bg-gray-50 cursor-pointer transition-colors" onClick={() => setSelectedResult(result)}>
                                    <div className="flex justify-between items-start">
                                        <span className="font-medium text-gray-900 text-sm">{result.testId}</span>
                                        <span className={`text-xs font-bold text-white px-1.5 py-0.5 rounded ${result.overallBand >= 7 ? 'bg-green-500' : 'bg-orange-500'}`}>
                                            Band {result.overallBand}
                                        </span>
                                    </div>
                                    <div className="text-xs text-gray-400 mt-1">
                                        {new Date(result.completedAt).toLocaleDateString()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
         </div>

         {/* Detailed Result Modal */}
         {selectedResult && (
             <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-fadeIn">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto transform transition-all animate-scaleIn">
                    {/* Header */}
                    <div className="bg-gray-900 text-white p-6 flex justify-between items-start sticky top-0 z-10">
                        <div>
                            <h2 className="text-2xl font-bold flex items-center gap-2">
                                <BarChart3 className="text-red-500" />
                                Test Results
                            </h2>
                            <p className="text-gray-400 text-sm mt-1">
                               Completed on {new Date(selectedResult.completedAt).toLocaleDateString(undefined, {
                                   year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                               })}
                            </p>
                        </div>
                        <button 
                            onClick={() => setSelectedResult(null)} 
                            className="text-gray-400 hover:text-white transition-colors bg-white/10 p-2 rounded-full hover:bg-white/20"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    
                    {/* Body */}
                    <div className="p-8 space-y-8">
                        {/* Overall Score Section */}
                        <div className="flex flex-col md:flex-row items-center justify-between bg-gray-50 rounded-2xl p-6 border border-gray-100">
                             <div className="flex flex-col items-center justify-center mb-6 md:mb-0 md:pr-8 md:border-r border-gray-200">
                                <div className={`flex flex-col items-center justify-center w-32 h-32 rounded-full border-8 shadow-inner ${
                                    selectedResult.overallBand >= 7 ? 'border-emerald-500 text-emerald-600 bg-emerald-50' :
                                    selectedResult.overallBand >= 5 ? 'border-yellow-500 text-yellow-600 bg-yellow-50' :
                                    'border-red-500 text-red-600 bg-red-50'
                                }`}>
                                    <span className="text-5xl font-black">{selectedResult.overallBand}</span>
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 mt-3">Overall Band Score</span>
                            </div>
                            
                            {/* Summary Feedback */}
                            <div className="flex-1 pl-0 md:pl-8">
                                <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2 text-sm uppercase tracking-wide">
                                    <MessageSquare size={16} className="text-blue-500" /> AI Summary
                                </h3>
                                <p className="text-gray-600 text-sm leading-relaxed italic border-l-4 border-blue-500 pl-4 py-1 bg-blue-50 rounded-r">
                                    "{selectedResult.feedback || 'AI Feedback: This is a sample feedback from the AI grading system based on your performance.'}"
                                </p>
                            </div>
                        </div>

                        <div className="border-t border-gray-100 pt-2">
                             <h3 className="font-bold text-gray-900 mb-6 text-lg">Detailed Performance Analysis</h3>
                             
                             {/* Structured Section Feedback */}
                             {selectedResult.readingFeedback ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Reading Card */}
                                    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-center mb-3">
                                            <div className="flex items-center gap-2 text-red-600 font-bold">
                                                <div className="p-2 bg-red-50 rounded-lg"><FileText size={18} /></div>
                                                Reading
                                            </div>
                                            <span className="text-xl font-black text-gray-900">{selectedResult.readingScore}</span>
                                        </div>
                                        <p className="text-gray-600 text-sm leading-relaxed">{selectedResult.readingFeedback}</p>
                                    </div>

                                    {/* Listening Card */}
                                    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-center mb-3">
                                            <div className="flex items-center gap-2 text-purple-600 font-bold">
                                                 <div className="p-2 bg-purple-50 rounded-lg"><Volume2 size={18} /></div>
                                                Listening
                                            </div>
                                            <span className="text-xl font-black text-gray-900">{selectedResult.listeningScore}</span>
                                        </div>
                                        <p className="text-gray-600 text-sm leading-relaxed">{selectedResult.listeningFeedback}</p>
                                    </div>

                                    {/* Writing Card */}
                                    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-center mb-3">
                                            <div className="flex items-center gap-2 text-blue-600 font-bold">
                                                <div className="p-2 bg-blue-50 rounded-lg"><PenTool size={18} /></div>
                                                Writing
                                            </div>
                                            <span className="text-xl font-black text-gray-900">{selectedResult.writingScore}</span>
                                        </div>
                                        <p className="text-gray-600 text-sm leading-relaxed">{selectedResult.writingFeedback}</p>
                                    </div>

                                    {/* Speaking Card */}
                                    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-center mb-3">
                                            <div className="flex items-center gap-2 text-emerald-600 font-bold">
                                                <div className="p-2 bg-emerald-50 rounded-lg"><Mic size={18} /></div>
                                                Speaking
                                            </div>
                                            <span className="text-xl font-black text-gray-900">{selectedResult.speakingScore}</span>
                                        </div>
                                        <p className="text-gray-600 text-sm leading-relaxed">{selectedResult.speakingFeedback}</p>
                                    </div>
                                </div>
                             ) : (
                                 <div className="grid grid-cols-4 gap-4">
                                    <div className="bg-gray-50 p-4 rounded-xl text-center border border-gray-100">
                                        <span className="block text-gray-500 text-xs uppercase font-bold mb-1">Reading</span>
                                        <span className="text-2xl font-bold text-gray-900">{selectedResult.readingScore}</span>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl text-center border border-gray-100">
                                        <span className="block text-gray-500 text-xs uppercase font-bold mb-1">Listening</span>
                                        <span className="text-2xl font-bold text-gray-900">{selectedResult.listeningScore}</span>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl text-center border border-gray-100">
                                        <span className="block text-gray-500 text-xs uppercase font-bold mb-1">Writing</span>
                                        <span className="text-2xl font-bold text-gray-900">{selectedResult.writingScore}</span>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl text-center border border-gray-100">
                                        <span className="block text-gray-500 text-xs uppercase font-bold mb-1">Speaking</span>
                                        <span className="text-2xl font-bold text-gray-900">{selectedResult.speakingScore}</span>
                                    </div>
                                    <div className="col-span-4 text-center text-gray-400 text-sm mt-4 italic">
                                        (Detailed section feedback not available for this legacy result)
                                    </div>
                                </div>
                             )}
                        </div>
                    </div>
                    
                    {/* Footer */}
                    <div className="bg-gray-50 p-4 border-t border-gray-100 text-right flex justify-end sticky bottom-0 z-10">
                        <button 
                            onClick={() => setSelectedResult(null)} 
                            className="bg-white border border-gray-300 text-gray-700 font-medium px-6 py-2 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-colors shadow-sm"
                        >
                            Close
                        </button>
                    </div>
                </div>
             </div>
         )}
      </div>
    </div>
  );
};

export default StudentDashboard;