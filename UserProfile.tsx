import { useState } from 'react';
import { ArrowLeft, User, Hash, Calendar, TrendingUp, CheckCircle2, XCircle } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { predictPerformance } from '../utils/predictor';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface SinglePredictionProps {
  onBack: () => void;
}

interface PredictionResultData {
  result: 'Pass' | 'Fail';
  confidence: number;
  factors: string[];
}

export default function SinglePrediction({ onBack }: SinglePredictionProps) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    registerNumber: '',
    attendance: '',
    internalMarks: '',
    externalMarks: '',
    semester: '',
  });
  const [predictionResult, setPredictionResult] = useState<PredictionResultData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const attendance = parseFloat(formData.attendance);
      const internalMarks = parseFloat(formData.internalMarks);
      const externalMarks = parseFloat(formData.externalMarks);
      const semester = parseInt(formData.semester);

      if (attendance < 0 || attendance > 100) {
        setError('Attendance must be between 0 and 100');
        setLoading(false);
        return;
      }

      if (internalMarks < 0 || internalMarks > 40) {
        setError('Internal marks must be between 0 and 40');
        setLoading(false);
        return;
      }

      if (externalMarks < 0 || externalMarks > 60) {
        setError('External marks must be between 0 and 60');
        setLoading(false);
        return;
      }

      if (semester < 1 || semester > 8) {
        setError('Semester must be between 1 and 8');
        setLoading(false);
        return;
      }

      const prediction = predictPerformance({
        attendance,
        internal_marks: internalMarks,
        external_marks: externalMarks,
        semester,
      });

      setPredictionResult(prediction);

      if (user) {
        await supabase.from('predictions').insert({
          user_id: user.id,
          student_name: formData.name,
          register_number: formData.registerNumber,
          attendance,
          internal_marks: internalMarks,
          external_marks: externalMarks,
          total_marks: internalMarks + externalMarks,
          semester,
          prediction_result: prediction.result,
          confidence_score: prediction.confidence,
        });
      }
    } catch (err) {
      setError('An error occurred while making the prediction');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      name: '',
      registerNumber: '',
      attendance: '',
      internalMarks: '',
      externalMarks: '',
      semester: '',
    });
    setPredictionResult(null);
    setError('');
  };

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
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Single Student Prediction
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {!predictionResult ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Student Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="Enter student name"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Register Number
                </label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    name="registerNumber"
                    value={formData.registerNumber}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="e.g., 21BCE1234"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attendance Percentage
                </label>
                <div className="relative">
                  <TrendingUp className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="attendance"
                    value={formData.attendance}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="0-100"
                    min="0"
                    max="100"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Semester
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="number"
                    name="semester"
                    value={formData.semester}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                    placeholder="1-8"
                    min="1"
                    max="8"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Internal Marks (out of 40)
                </label>
                <input
                  type="number"
                  name="internalMarks"
                  value={formData.internalMarks}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="0-40"
                  min="0"
                  max="40"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  External Marks (out of 60)
                </label>
                <input
                  type="number"
                  name="externalMarks"
                  value={formData.externalMarks}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="0-60"
                  min="0"
                  max="60"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Predicting...' : 'Predict Performance'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
              >
                Reset
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            <div
              className={`p-6 rounded-xl border-2 ${
                predictionResult.result === 'Pass'
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                {predictionResult.result === 'Pass' ? (
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                ) : (
                  <XCircle className="w-8 h-8 text-red-600" />
                )}
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">
                    Prediction: {predictionResult.result}
                  </h3>
                  <p
                    className={`text-sm ${
                      predictionResult.result === 'Pass'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    Confidence: {(predictionResult.confidence * 100).toFixed(1)}%
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Student Information
                </h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Name:</span>
                    <span className="ml-2 font-medium text-gray-900">
                      {formData.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Register:</span>
                    <span className="ml-2 font-medium text-gray-900">
                      {formData.registerNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Attendance:</span>
                    <span className="ml-2 font-medium text-gray-900">
                      {formData.attendance}%
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Semester:</span>
                    <span className="ml-2 font-medium text-gray-900">
                      {formData.semester}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Internal:</span>
                    <span className="ml-2 font-medium text-gray-900">
                      {formData.internalMarks}/40
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">External:</span>
                    <span className="ml-2 font-medium text-gray-900">
                      {formData.externalMarks}/60
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
              <h4 className="font-semibold text-gray-900 mb-3">
                Contributing Factors
              </h4>
              <ul className="space-y-2">
                {predictionResult.factors.map((factor, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-sm text-gray-700"
                  >
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>{factor}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-4">Marks Breakdown</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart
                    data={[
                      { name: 'Internal', value: parseFloat(formData.internalMarks), fill: '#3b82f6' },
                      { name: 'External', value: parseFloat(formData.externalMarks), fill: '#10b981' },
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                      cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-4">Performance Distribution</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Internal', value: parseFloat(formData.internalMarks) },
                        { name: 'External', value: parseFloat(formData.externalMarks) },
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      <Cell fill="#3b82f6" />
                      <Cell fill="#10b981" />
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="md:col-span-2 bg-white rounded-lg p-6 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-4">Performance Radar</h4>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart
                    data={[
                      {
                        metric: 'Attendance',
                        value: parseFloat(formData.attendance),
                        fullMark: 100,
                      },
                      {
                        metric: 'Internal',
                        value: (parseFloat(formData.internalMarks) / 40) * 100,
                        fullMark: 100,
                      },
                      {
                        metric: 'External',
                        value: (parseFloat(formData.externalMarks) / 60) * 100,
                        fullMark: 100,
                      },
                      {
                        metric: 'Overall',
                        value: ((parseFloat(formData.internalMarks) + parseFloat(formData.externalMarks)) / 100) * 100,
                        fullMark: 100,
                      },
                    ]}
                  >
                    <PolarGrid stroke="#e5e7eb" />
                    <PolarAngleAxis dataKey="metric" />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} />
                    <Radar
                      name="Performance"
                      dataKey="value"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.6}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition"
            >
              Make Another Prediction
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
