import React, { useState } from 'react';
import { Test, TestStatus, GradingResult } from '../types';
import { generateTestContent } from '../services/geminiService';
import { mockStore } from '../services/mockStore';
import { Loader2, Download, Trash, Plus, Eye, Mail } from 'lucide-react';

interface ModeratorDashboardProps {
  tests: Test[];
  setTests: (tests: Test[]) => void; // Actually refreshes from store
}

const ModeratorDashboard: React.FC<ModeratorDashboardProps> = ({ tests, setTests }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [view, setView] = useState<'tests' | 'students'>('tests');
  const [topicInput, setTopicInput] = useState('');
  const results = mockStore.getAllResults();

  const toggleStatus = (id: string) => {
    const test = tests.find(t => t.id === id);
    if (test) {
        const updated = { ...test, status: test.status === TestStatus.ACTIVE ? TestStatus.INACTIVE : TestStatus.ACTIVE };
        mockStore.updateTest(updated);
        setTests(mockStore.getTests()); 
    }
  };

  const handleAddTest = async () => {
    if (!topicInput.trim()) return;

    setIsGenerating(true);
    const newId = (tests.length + 1).toString().padStart(2, '0');
    const topic = topicInput;
    
    try {
      const content = await generateTestContent(topic);
      const newTest: Test = {
        id: `Test-${newId}-${Date.now()}`,
        name: `Test ${newId}: ${topic.substring(0, 20)}${topic.length > 20 ? '...' : ''}`,
        status: TestStatus.INACTIVE,
        description: `Generated AI Content about ${topic}`,
        generatedContent: content,
        isPremium: false // Default to free for demo simplicity
      };
      
      mockStore.addTest(newTest);
      setTests(mockStore.getTests());
      setTopicInput('');
    } catch (e) {
      alert("Failed to generate test");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteTest = (id: string) => {
    if (window.confirm("Are you sure you want to delete this test?")) {
        mockStore.deleteTest(id);
        setTests(mockStore.getTests());
    }
  };

  const handleSendFeedback = (email: string) => {
      alert(`Simulated: Feedback email sent to ${email} with additional comments.`);
  };

  const downloadCSV = () => {
      const headers = "Test,Student,Reading,Listening,Writing,Speaking,Overall,Date\n";
      const rows = results.map(r => `${r.testId},${r.studentEmail},${r.readingScore},${r.listeningScore},${r.writingScore},${r.speakingScore || 0},${r.overallBand},${r.completedAt}`).join("\n");
      const blob = new Blob([headers + rows], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'student_results.csv';
      a.click();
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto w-full">
        
        <div className="flex justify-between items-end mb-8">
            <div>
                <h1 className="text-3xl font-light text-gray-900">Admin Portal</h1>
            </div>
            
            <div className="flex bg-white rounded-lg p-1 shadow-sm border border-gray-200">
                <button 
                    onClick={() => setView('tests')}
                    className={`px-4 py-2 rounded text-sm font-medium transition-colors ${view === 'tests' ? 'bg-red-50 text-red-600' : 'text-gray-500 hover:text-gray-900'}`}
                >
                    Manage Tests
                </button>
                <button 
                    onClick={() => setView('students')}
                    className={`px-4 py-2 rounded text-sm font-medium transition-colors ${view === 'students' ? 'bg-red-50 text-red-600' : 'text-gray-500 hover:text-gray-900'}`}
                >
                    Results
                </button>
            </div>
        </div>

        {view === 'tests' ? (
             <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden p-8">
                
                <div className="space-y-2">
                    {tests.map((test) => (
                        <div key={test.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50 px-2 rounded transition-colors">
                            <div className="font-medium text-gray-900">{test.name}</div>
                            
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => toggleStatus(test.id)}
                                    className={`px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${
                                        test.status === TestStatus.ACTIVE 
                                        ? 'bg-red-600 text-white' 
                                        : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                                    }`}
                                >
                                    {test.status === TestStatus.ACTIVE ? 'Active' : 'inactive'}
                                </button>
                                
                                <button 
                                    onClick={() => handleDeleteTest(test.id)}
                                    className="text-gray-300 hover:text-red-600 transition-colors"
                                >
                                    <Trash size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-8 pt-6 border-t border-gray-100">
                    <div className="flex flex-col items-center gap-3">
                        <p className="text-sm font-medium text-gray-700">Generate New Test</p>
                        <div className="flex w-full max-w-md gap-2">
                             <input 
                                type="text"
                                value={topicInput}
                                onChange={(e) => setTopicInput(e.target.value)}
                                placeholder="Enter a topic (e.g. Climate Change)..."
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-sm"
                                disabled={isGenerating}
                             />
                            <button 
                                onClick={handleAddTest}
                                disabled={isGenerating || !topicInput.trim()}
                                className="bg-red-600 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-red-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                {isGenerating ? <Loader2 className="animate-spin h-4 w-4" /> : <Plus size={16} />}
                                {isGenerating ? 'Generating...' : 'Add Test'}
                            </button>
                        </div>
                        <p className="text-xs text-gray-400">AI will generate reading, listening, writing, and speaking tasks.</p>
                    </div>
                </div>
             </div>
        ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="font-bold text-gray-700">Student Results</h2>
                    <button 
                        onClick={downloadCSV}
                        className="text-gray-500 hover:text-green-600 text-sm font-medium flex items-center gap-2"
                    >
                        <Download size={14} /> CSV
                    </button>
                </div>
                 <table className="w-full text-left">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                        <tr>
                            <th className="px-6 py-4 font-medium">Student</th>
                            <th className="px-6 py-4 font-medium">Test</th>
                            <th className="px-6 py-4 font-medium">Scores (R/L/W/S)</th>
                            <th className="px-6 py-4 font-medium text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {results.length === 0 ? (
                            <tr><td colSpan={4} className="text-center py-8 text-gray-400">No results yet.</td></tr>
                        ) : results.map((r, i) => (
                            <tr key={i} className="hover:bg-gray-50">
                                <td className="px-6 py-4 text-sm text-gray-900 font-medium">{r.studentEmail}</td>
                                <td className="px-6 py-4 text-xs text-gray-500">{r.testId}</td>
                                <td className="px-6 py-4 text-sm font-mono text-gray-600">{r.readingScore} / {r.listeningScore} / {r.writingScore} / {r.speakingScore || '-'}</td>
                                <td className="px-6 py-4 text-right">
                                    <button 
                                        onClick={() => handleSendFeedback(r.studentEmail)}
                                        className="text-gray-400 hover:text-blue-600 transition-colors" 
                                        title="Send Email"
                                    >
                                        <Mail size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )}

      </div>
    </div>
  );
};

export default ModeratorDashboard;