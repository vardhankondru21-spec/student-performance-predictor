import { useState } from 'react';
import { ArrowLeft, Upload, Download, CheckCircle2, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { predictPerformance } from '../utils/predictor';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface MultiplePredictionsProps {
  onBack: () => void;
}

interface StudentData {
  name: string;
  register_number: string;
  attendance: number;
  internal_marks: number;
  external_marks: number;
  semester: number;
  prediction?: 'Pass' | 'Fail';
  confidence?: number;
}

export default function MultiplePredictions({ onBack }: MultiplePredictionsProps) {
  const { user } = useAuth();
  const [students, setStudents] = useState<StudentData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      setError('Please upload a CSV file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n').filter(line => line.trim());

        if (lines.length < 2) {
          setError('CSV file is empty or has no data rows');
          return;
        }

        const headers = lines[0].toLowerCase().split(',').map(h => h.trim());

        const requiredHeaders = ['name', 'register_number', 'attendance', 'internal_marks', 'external_marks', 'semester'];
        const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

        if (missingHeaders.length > 0) {
          setError(`Missing required columns: ${missingHeaders.join(', ')}`);
          return;
        }

        const parsedStudents: StudentData[] = [];

        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',').map(v => v.trim());
          if (values.length < headers.length) continue;

          const student: StudentData = {
            name: values[headers.indexOf('name')],
            register_number: values[headers.indexOf('register_number')],
            attendance: parseFloat(values[headers.indexOf('attendance')]),
            internal_marks: parseFloat(values[headers.indexOf('internal_marks')]),
            external_marks: parseFloat(values[headers.indexOf('external_marks')]),
            semester: parseInt(values[headers.indexOf('semester')]),
          };

          if (
            student.name &&
            student.register_number &&
            !isNaN(student.attendance) &&
            !isNaN(student.internal_marks) &&
            !isNaN(student.external_marks) &&
            !isNaN(student.semester)
          ) {
            parsedStudents.push(student);
          }
        }

        if (parsedStudents.length === 0) {
          setError('No valid student data found in CSV');
          return;
        }

        setStudents(parsedStudents);
        setError('');
      } catch (err) {
        setError('Error parsing CSV file. Please check the format.');
        console.error(err);
      }
    };

    reader.readAsText(file);
  };

  const handlePredict = async () => {
    setLoading(true);
    setError('');

    try {
      const predictedStudents = students.map((student) => {
        const prediction = predictPerformance({
          attendance: student.attendance,
          internal_marks: student.internal_marks,
          external_marks: student.external_marks,
          semester: student.semester,
        });

        return {
          ...student,
          prediction: prediction.result,
          confidence: prediction.confidence,
        };
      });

      setStudents(predictedStudents);

      if (user) {
        const predictionRecords = predictedStudents.map((student) => ({
          user_id: user.id,
          student_name: student.name,
          register_number: student.register_number,
          attendance: student.attendance,
          internal_marks: student.internal_marks,
          external_marks: student.external_marks,
          total_marks: student.internal_marks + student.external_marks,
          semester: student.semester,
          prediction_result: student.prediction!,
          confidence_score: student.confidence!,
        }));

        await supabase.from('predictions').insert(predictionRecords);
      }
    } catch (err) {
      setError('An error occurred while making predictions');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSample = () => {
    const sampleCSV = `name,register_number,attendance,internal_marks,external_marks,semester
John Doe,21BCE1234,85.5,35,50,3
Jane Smith,21BCE5678,92.0,38,55,3
Bob Johnson,21BCE9012,65.5,28,42,4
Alice Williams,21BCE3456,78.0,32,48,3
Charlie Brown,21BCE7890,88.5,36,52,2`;

    const blob = new Blob([sampleCSV], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_students.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadResults = () => {
    if (students.length === 0) return;

    const headers = 'name,register_number,attendance,internal_marks,external_marks,semester,prediction,confidence\n';
    const rows = students
      .map((s) =>
        `${s.name},${s.register_number},${s.attendance},${s.internal_marks},${s.external_marks},${s.semester},${s.prediction || ''},${s.confidence ? (s.confidence * 100).toFixed(1) : ''}`
      )
      .join('\n');

    const csv = headers + rows;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prediction_results.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setStudents([]);
    setError('');
  };

  const passCount = students.filter((s) => s.prediction === 'Pass').length;
  const failCount = students.filter((s) => s.prediction === 'Fail').length;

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
          Multiple Students Prediction
        </h2>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {students.length === 0 ? (
          <div className="space-y-6">
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center">
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Upload Student Data CSV
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                Upload a CSV file containing student information to get batch
                predictions
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <label className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 cursor-pointer transition">
                  <Upload className="w-5 h-5" />
                  Choose CSV File
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  onClick={handleDownloadSample}
                  className="inline-flex items-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
                >
                  <Download className="w-5 h-5" />
                  Download Sample CSV
                </button>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h4 className="font-semibold text-blue-900 mb-3">
                CSV Format Requirements
              </h4>
              <p className="text-sm text-blue-800 mb-2">
                Your CSV file must include the following columns:
              </p>
              <ul className="text-sm text-blue-800 space-y-1 ml-4">
                <li>• <strong>name</strong> - Student name</li>
                <li>• <strong>register_number</strong> - Registration number</li>
                <li>• <strong>attendance</strong> - Attendance percentage (0-100)</li>
                <li>• <strong>internal_marks</strong> - Internal marks (0-40)</li>
                <li>• <strong>external_marks</strong> - External marks (0-60)</li>
                <li>• <strong>semester</strong> - Current semester (1-8)</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {students[0].prediction && (
              <>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-sm text-gray-600 mb-1">Total Students</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {students.length}
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <p className="text-sm text-green-600 mb-1">Predicted Pass</p>
                    <p className="text-2xl font-bold text-green-900">{passCount}</p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                    <p className="text-sm text-red-600 mb-1">Predicted Fail</p>
                    <p className="text-2xl font-bold text-red-900">{failCount}</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  <div className="bg-white rounded-lg p-6 border border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-4">Pass/Fail Distribution</h4>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Pass', value: passCount },
                            { name: 'Fail', value: failCount },
                          ]}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          <Cell fill="#10b981" />
                          <Cell fill="#ef4444" />
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-white rounded-lg p-6 border border-gray-200">
                    <h4 className="font-semibold text-gray-900 mb-4">Average Confidence Score</h4>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart
                        data={[
                          {
                            name: 'Overall',
                            confidence: (
                              students.reduce((sum, s) => sum + (s.confidence || 0), 0) /
                              students.length *
                              100
                            ).toFixed(1),
                          },
                          {
                            name: 'Pass Predictions',
                            confidence:
                              passCount > 0
                                ? (
                                  students
                                    .filter((s) => s.prediction === 'Pass')
                                    .reduce((sum, s) => sum + (s.confidence || 0), 0) /
                                  passCount *
                                  100
                                ).toFixed(1)
                                : 0,
                          },
                          {
                            name: 'Fail Predictions',
                            confidence:
                              failCount > 0
                                ? (
                                  students
                                    .filter((s) => s.prediction === 'Fail')
                                    .reduce((sum, s) => sum + (s.confidence || 0), 0) /
                                  failCount *
                                  100
                                ).toFixed(1)
                                : 0,
                          },
                        ]}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                          formatter={(value) => `${value}%`}
                          cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                        />
                        <Bar dataKey="confidence" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}

            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">
                      Name
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">
                      Register No.
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">
                      Attendance
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">
                      Internal
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">
                      External
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-900">
                      Semester
                    </th>
                    {students[0].prediction && (
                      <>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">
                          Prediction
                        </th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-900">
                          Confidence
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {students.map((student, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3">{student.name}</td>
                      <td className="px-4 py-3">{student.register_number}</td>
                      <td className="px-4 py-3 text-center">
                        {student.attendance}%
                      </td>
                      <td className="px-4 py-3 text-center">
                        {student.internal_marks}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {student.external_marks}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {student.semester}
                      </td>
                      {student.prediction && (
                        <>
                          <td className="px-4 py-3">
                            <div
                              className={`flex items-center justify-center gap-1 ${
                                student.prediction === 'Pass'
                                  ? 'text-green-600'
                                  : 'text-red-600'
                              }`}
                            >
                              {student.prediction === 'Pass' ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <XCircle className="w-4 h-4" />
                              )}
                              <span className="font-medium">
                                {student.prediction}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center font-medium">
                            {(student.confidence! * 100).toFixed(1)}%
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-4">
              {!students[0].prediction ? (
                <>
                  <button
                    onClick={handlePredict}
                    disabled={loading}
                    className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Predicting...' : 'Predict All Students'}
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
                  >
                    Clear
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleDownloadResults}
                    className="flex-1 bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5" />
                    Download Results CSV
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
                  >
                    Upload New File
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
