import { useState, useEffect } from 'react';
import { ArrowLeft, Search, Filter, Trash2, Download } from 'lucide-react';
import { supabase, Prediction } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface PredictionHistoryProps {
  onBack: () => void;
}

export default function PredictionHistory({ onBack }: PredictionHistoryProps) {
  const { user } = useAuth();
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [filteredPredictions, setFilteredPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterResult, setFilterResult] = useState<'all' | 'pass' | 'fail'>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadPredictions();
  }, [user]);

  useEffect(() => {
    filterPredictions();
  }, [predictions, searchTerm, filterResult]);

  const loadPredictions = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('predictions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPredictions(data || []);
    } catch (err) {
      console.error('Error loading predictions:', err);
      setError('Failed to load prediction history');
    } finally {
      setLoading(false);
    }
  };

  const filterPredictions = () => {
    let filtered = predictions;

    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.register_number?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterResult !== 'all') {
      filtered = filtered.filter((p) => p.prediction_result.toLowerCase() === filterResult);
    }

    setFilteredPredictions(filtered);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('predictions')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setPredictions(predictions.filter((p) => p.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Error deleting prediction:', err);
      setError('Failed to delete prediction');
    }
  };

  const handleDownload = () => {
    if (filteredPredictions.length === 0) return;

    const headers = 'student_name,register_number,attendance,internal_marks,external_marks,total_marks,semester,prediction_result,confidence_score,created_at\n';
    const rows = filteredPredictions
      .map(
        (p) =>
          `${p.student_name},${p.register_number || ''},${p.attendance},${p.internal_marks},${p.external_marks},${p.total_marks},${p.semester},${p.prediction_result},${(p.confidence_score * 100).toFixed(1)}%,"${new Date(p.created_at).toLocaleString()}"`
      )
      .join('\n');

    const csv = headers + rows;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prediction_history_${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Dashboard
      </button>

      <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Prediction History</h2>
          <p className="text-gray-600">
            Total predictions: <span className="font-semibold">{predictions.length}</span>
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by student name or register number..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={filterResult}
              onChange={(e) => setFilterResult(e.target.value as 'all' | 'pass' | 'fail')}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition appearance-none"
            >
              <option value="all">All Results</option>
              <option value="pass">Pass Only</option>
              <option value="fail">Fail Only</option>
            </select>
          </div>

          <button
            onClick={handleDownload}
            disabled={filteredPredictions.length === 0}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>

        {filteredPredictions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No predictions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Student</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Register No.</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Attendance</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Marks</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Result</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Confidence</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-900">Date</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-900">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPredictions.map((prediction) => (
                  <tr key={prediction.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">{prediction.student_name}</td>
                    <td className="px-4 py-3">{prediction.register_number || '-'}</td>
                    <td className="px-4 py-3 text-center">{prediction.attendance}%</td>
                    <td className="px-4 py-3 text-center">{prediction.total_marks}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                          prediction.prediction_result === 'Pass'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {prediction.prediction_result}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-medium">
                      {(prediction.confidence_score * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3">
                      {new Date(prediction.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {deleteConfirm === prediction.id ? (
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleDelete(prediction.id)}
                            className="text-xs px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            className="text-xs px-2 py-1 bg-gray-400 text-white rounded hover:bg-gray-500"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirm(prediction.id)}
                          className="text-red-600 hover:text-red-800 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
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
}
