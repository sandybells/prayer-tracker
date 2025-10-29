import React, { useState, useEffect } from 'react';
import { Trophy, Calendar, CheckCircle2, Circle, Settings, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const PrayerTrackerApp = () => {
  const [view, setView] = useState('loading');
  const [currentUser, setCurrentUser] = useState(null);
  const [currentClass, setCurrentClass] = useState(null);
  const [classData, setClassData] = useState({});
  const [currentWeek, setCurrentWeek] = useState('');
  const [isTeacher, setIsTeacher] = useState(false);
  const [pin, setPin] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [teacherTab, setTeacherTab] = useState('overview');
  const [showClassSwitcher, setShowClassSwitcher] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [editName, setEditName] = useState('');

  const activities = [
    'Morning Prayer',
    'Night Prayer',
    'Bible Reading',
    'Memorization Prayer',
    'Communion'
  ];

  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  useEffect(() => {
    initializeApp();
    setCurrentWeek(getCurrentWeek());
  }, []);

  const getCurrentWeek = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now - start;
    const oneWeek = 1000 * 60 * 60 * 24 * 7;
    return `Week ${Math.floor(diff / oneWeek)}`;
  };

  const initializeApp = () => {
    try {
      const savedClass = localStorage.getItem('current-class');
      const allClassesStr = localStorage.getItem('all-classes');
      
      if (allClassesStr) {
        setClassData(JSON.parse(allClassesStr));
      }
      
      if (savedClass) {
        setCurrentClass(savedClass);
        setView('login');
      } else {
        setView('classSetup');
      }
    } catch (error) {
      setView('classSetup');
    }
  };

  const saveClassData = (data) => {
    try {
      localStorage.setItem('all-classes', JSON.stringify(data));
    } catch (error) {
      console.error('Error saving class data:', error);
    }
  };

  const createOrJoinClass = (classCode) => {
    const upperCode = classCode.toUpperCase().trim();
    if (!upperCode || upperCode.length < 3) {
      alert('Please enter a valid class code (at least 3 characters)');
      return;
    }

    let updatedClassData = { ...classData };
    
    if (!updatedClassData[upperCode]) {
      const initialStudents = Array.from({ length: 13 }, (_, i) => ({
        id: `student${i + 1}`,
        name: `Student ${i + 1}`,
        pin: String(1000 + i).slice(-4),
        weeks: {}
      }));
      updatedClassData[upperCode] = {
        students: initialStudents,
        createdAt: new Date().toISOString()
      };
    }

    setClassData(updatedClassData);
    saveClassData(updatedClassData);
    localStorage.setItem('current-class', upperCode);
    setCurrentClass(upperCode);
    setView('login');
  };

  const switchClass = (classCode) => {
    localStorage.setItem('current-class', classCode);
    setCurrentClass(classCode);
    setShowClassSwitcher(false);
    setView('login');
    setPin('');
    setCurrentUser(null);
    setIsTeacher(false);
  };

  const getStudents = () => {
    return classData[currentClass]?.students || [];
  };

  const updateStudents = (updatedStudents) => {
    const updatedClassData = {
      ...classData,
      [currentClass]: {
        ...classData[currentClass],
        students: updatedStudents
      }
    };
    setClassData(updatedClassData);
    saveClassData(updatedClassData);
  };

  const updateStudentName = (studentId, newName) => {
    const students = getStudents();
    const updatedStudents = students.map(s => 
      s.id === studentId ? { ...s, name: newName } : s
    );
    updateStudents(updatedStudents);
    setEditingStudent(null);
    setEditName('');
  };

  const handleLogin = (pinValue) => {
    const students = getStudents();
    
    if (pinValue === '0000') {
      setIsTeacher(true);
      setView('teacher');
      return;
    }

    const student = students.find(s => s.pin === pinValue);
    if (student) {
      setCurrentUser(student);
      setView('student');
    } else {
      alert('Invalid PIN. Please try again.');
      setPin('');
    }
  };

  const toggleActivity = (day, activity) => {
    const students = getStudents();
    const updatedStudents = students.map(s => {
      if (s.id === currentUser.id) {
        const weeks = { ...s.weeks };
        if (!weeks[currentWeek]) {
          weeks[currentWeek] = {};
        }
        if (!weeks[currentWeek][day]) {
          weeks[currentWeek][day] = {};
        }
        weeks[currentWeek][day][activity] = !weeks[currentWeek][day][activity];
        return { ...s, weeks };
      }
      return s;
    });
    updateStudents(updatedStudents);
    setCurrentUser(updatedStudents.find(s => s.id === currentUser.id));
  };

  const calculatePoints = (student, week = null) => {
    if (!student.weeks) return 0;
    
    if (week) {
      const weekData = student.weeks[week];
      if (!weekData) return 0;
      
      let points = 0;
      Object.values(weekData).forEach(day => {
        Object.values(day).forEach(checked => {
          if (checked) points++;
        });
      });
      return points;
    } else {
      let total = 0;
      Object.values(student.weeks).forEach(weekData => {
        Object.values(weekData).forEach(day => {
          Object.values(day).forEach(checked => {
            if (checked) total++;
          });
        });
      });
      return total;
    }
  };

  const getLeaderboard = () => {
    const students = getStudents();
    return [...students]
      .map(s => ({ ...s, totalPoints: calculatePoints(s) }))
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .slice(0, 10);
  };

  const getWeeklyChartData = (student) => {
    const weeks = Object.keys(student.weeks || {}).sort();
    return weeks.map(week => ({
      week: week.replace('Week ', 'W'),
      points: calculatePoints(student, week)
    }));
  };

  const ClassSetupView = () => {
    const [classCode, setClassCode] = useState('');

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full">
          <div className="text-center mb-8">
            <div className="inline-block p-4 bg-blue-100 rounded-full mb-4">
              <Users className="w-12 h-12 text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome!</h1>
            <p className="text-gray-600">Enter your class code to get started</p>
          </div>

          <input
            type="text"
            value={classCode}
            onChange={(e) => setClassCode(e.target.value.toUpperCase())}
            onKeyPress={(e) => e.key === 'Enter' && createOrJoinClass(classCode)}
            placeholder="CLASS CODE"
            className="w-full px-4 py-3 text-center text-xl uppercase border-2 border-gray-300 rounded-xl mb-4 focus:outline-none focus:border-blue-500 tracking-wider font-semibold"
          />
          
          <button
            onClick={() => createOrJoinClass(classCode)}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            Continue
          </button>

          <div className="mt-6 p-4 bg-gray-50 rounded-xl text-sm text-gray-600">
            <p className="font-semibold mb-2">New to Prayer Tracker?</p>
            <p>Create a unique class code (e.g., SUNDAY2024) and share it with your students. This code will be remembered on this device.</p>
          </div>
        </div>
      </div>
    );
  };

  const LoginView = () => {
    const handlePinInput = (digit) => {
      if (pin.length < 4) {
        const newPin = pin + digit;
        setPin(newPin);
        if (newPin.length === 4) {
          setTimeout(() => {
            handleLogin(newPin);
          }, 300);
        }
      }
    };

    const handleDelete = () => {
      setPin(pin.slice(0, -1));
    };

    const NumberButton = ({ num }) => (
      <button
        onClick={() => handlePinInput(num)}
        className="w-20 h-20 rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white text-3xl font-light flex items-center justify-center transition-all"
      >
        {num}
      </button>
    );

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex flex-col items-center justify-center p-4 relative">
        <button
          onClick={() => setShowClassSwitcher(true)}
          className="absolute top-6 right-6 p-3 bg-white/20 hover:bg-white/30 rounded-full transition"
        >
          <Settings className="w-6 h-6 text-white" />
        </button>

        <div className="text-center mb-12">
          <div className="inline-block p-4 bg-white/20 rounded-full mb-6">
            <Calendar className="w-16 h-16 text-white" />
          </div>
          <h1 className="text-4xl font-light text-white mb-2">Prayer Tracker</h1>
          <p className="text-white/80 text-lg">Enter Passcode</p>
          <p className="text-white/60 text-sm mt-2">Class: {currentClass}</p>
        </div>

        <div className="flex gap-4 mb-16">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-4 h-4 rounded-full transition-all ${
                i < pin.length ? 'bg-white' : 'bg-white/30 border-2 border-white/50'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-6 mb-8">
          <NumberButton num="1" />
          <NumberButton num="2" />
          <NumberButton num="3" />
          <NumberButton num="4" />
          <NumberButton num="5" />
          <NumberButton num="6" />
          <NumberButton num="7" />
          <NumberButton num="8" />
          <NumberButton num="9" />
          <div></div>
          <NumberButton num="0" />
          <button
            onClick={handleDelete}
            disabled={pin.length === 0}
            className="w-20 h-20 rounded-full hover:bg-white/10 active:bg-white/20 text-white text-2xl flex items-center justify-center transition-all disabled:opacity-30"
          >
            ⌫
          </button>
        </div>

        <div className="mt-8 p-6 bg-white/10 backdrop-blur-sm rounded-2xl text-white/90 text-sm max-w-sm text-center">
          <p>Use your assigned 4-digit PIN</p>
        </div>

        {showClassSwitcher && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-4">Class Settings</h2>
              
              <div className="mb-4">
                <p className="text-gray-600 mb-2">Current Class:</p>
                <p className="text-xl font-bold text-blue-600">{currentClass}</p>
              </div>

              <div className="mb-6">
                <p className="text-gray-600 mb-3">Available Classes:</p>
                <div className="space-y-2">
                  {Object.keys(classData).map(code => (
                    <button
                      key={code}
                      onClick={() => switchClass(code)}
                      className={`w-full p-3 rounded-lg text-left transition ${
                        code === currentClass
                          ? 'bg-blue-100 border-2 border-blue-500'
                          : 'bg-gray-100 hover:bg-gray-200'
                      }`}
                    >
                      <span className="font-semibold">{code}</span>
                      <span className="text-sm text-gray-600 ml-2">
                        ({classData[code].students.length} students)
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  setShowClassSwitcher(false);
                  setView('classSetup');
                }}
                className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition mb-2"
              >
                + Join Another Class
              </button>

              <button
                onClick={() => setShowClassSwitcher(false)}
                className="w-full bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-300 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const StudentView = () => {
    const weekData = currentUser.weeks[currentWeek] || {};
    const weekPoints = calculatePoints(currentUser, currentWeek);
    const totalPoints = calculatePoints(currentUser);

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold">{currentUser.name}</h1>
              <p className="text-sm opacity-80">{currentClass}</p>
            </div>
            <button
              onClick={() => { setView('login'); setCurrentUser(null); setPin(''); }}
              className="px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
            >
              Logout
            </button>
          </div>
          <div className="flex gap-4">
            <div className="bg-white/20 rounded-xl p-4 flex-1">
              <div className="text-sm opacity-90">This Week</div>
              <div className="text-3xl font-bold">{weekPoints} pts</div>
            </div>
            <div className="bg-white/20 rounded-xl p-4 flex-1">
              <div className="text-sm opacity-90">Total Points</div>
              <div className="text-3xl font-bold">{totalPoints} pts</div>
            </div>
          </div>
        </div>

        <div className="p-6 max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 text-gray-800">{currentWeek}</h2>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200">
                    <th className="text-left py-3 px-2 text-sm font-semibold text-gray-600">Activity</th>
                    {days.map((day, i) => (
                      <th key={i} className="text-center py-3 px-2 text-sm font-semibold text-gray-600">{day}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activities.map((activity, actIdx) => (
                    <tr key={actIdx} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-2 text-sm text-gray-700">{activity}</td>
                      {days.map((day, dayIdx) => {
                        const isChecked = weekData[dayIdx]?.[activity] || false;
                        return (
                          <td key={dayIdx} className="text-center py-3 px-2">
                            <button
                              onClick={() => toggleActivity(dayIdx, activity)}
                              className="inline-block transition-transform hover:scale-110"
                            >
                              {isChecked ? (
                                <CheckCircle2 className="w-7 h-7 text-green-500" />
                              ) : (
                                <Circle className="w-7 h-7 text-gray-300" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl shadow-lg p-6 text-white">
            <div className="flex items-center gap-3 mb-3">
              <Trophy className="w-8 h-8" />
              <h3 className="text-xl font-bold">Keep Going!</h3>
            </div>
            <p className="text-lg">You're doing great! Every prayer counts. 🙏</p>
          </div>
        </div>
      </div>
    );
  };

  const TeacherView = () => {
    const students = getStudents();
    const leaderboard = getLeaderboard();

    if (selectedStudent) {
      const student = students.find(s => s.id === selectedStudent);
      const chartData = getWeeklyChartData(student);
      
      return (
        <div className="min-h-screen bg-gray-50">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-6 shadow-lg">
            <button
              onClick={() => setSelectedStudent(null)}
              className="mb-4 px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
            >
              ← Back to Dashboard
            </button>
            <h1 className="text-2xl font-bold mb-2">{student.name}</h1>
            <div className="text-lg">PIN: {student.pin}</div>
          </div>

          <div className="p-6 max-w-6xl mx-auto">
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow p-6">
                <div className="text-gray-600 mb-2">This Week</div>
                <div className="text-3xl font-bold text-blue-600">
                  {calculatePoints(student, currentWeek)} pts
                </div>
              </div>
              <div className="bg-white rounded-xl shadow p-6">
                <div className="text-gray-600 mb-2">Total Points</div>
                <div className="text-3xl font-bold text-green-600">
                  {calculatePoints(student)} pts
                </div>
              </div>
              <div className="bg-white rounded-xl shadow p-6">
                <div className="text-gray-600 mb-2">Weeks Active</div>
                <div className="text-3xl font-bold text-purple-600">
                  {Object.keys(student.weeks || {}).length}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
              <h3 className="text-xl font-bold mb-4">Points Per Week</h3>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="points" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-500 text-center py-8">No activity yet</p>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-4">Weekly History</h3>
              <div className="space-y-3">
                {Object.keys(student.weeks || {}).sort().reverse().map(week => (
                  <div key={week} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                    <span className="font-semibold">{week}</span>
                    <span className="text-xl font-bold text-blue-600">
                      {calculatePoints(student, week)} points
                    </span>
                  </div>
                ))}
                {Object.keys(student.weeks || {}).length === 0 && (
                  <p className="text-gray-500 text-center py-8">No activity yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-6 shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold">Teacher Dashboard</h1>
              <p className="text-sm opacity-80">{currentClass}</p>
            </div>
            <button
              onClick={() => { setView('login'); setIsTeacher(false); setPin(''); }}
              className="px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
            >
              Logout
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            <button
              onClick={() => setTeacherTab('overview')}
              className={`px-4 py-2 rounded-lg transition whitespace-nowrap ${
                teacherTab === 'overview' ? 'bg-white text-indigo-600' : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setTeacherTab('leaderboard')}
              className={`px-4 py-2 rounded-lg transition whitespace-nowrap ${
                teacherTab === 'leaderboard' ? 'bg-white text-indigo-600' : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              Leaderboard
            </button>
            <button
              onClick={() => setTeacherTab('manage')}
              className={`px-4 py-2 rounded-lg transition whitespace-nowrap ${
                teacherTab === 'manage' ? 'bg-white text-indigo-600' : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              Manage Students
            </button>
          </div>
        </div>

        <div className="p-6 max-w-6xl mx-auto">
          {teacherTab === 'overview' && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {students.map(student => {
                const weekPoints = calculatePoints(student, currentWeek);
                const totalPoints = calculatePoints(student);
                return (
                  <div
                    key={student.id}
                    onClick={() => setSelectedStudent(student.id)}
                    className="bg-white rounded-xl shadow-lg p-6 cursor-pointer hover:shadow-xl transition"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-gray-800">{student.name}</h3>
                      <div className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">
                        {student.pin}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">This Week:</span>
                        <span className="font-bold text-blue-600">{weekPoints} pts</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total:</span>
                        <span className="font-bold text-green-600">{totalPoints} pts</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {teacherTab === 'leaderboard' && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-3 mb-6">
                <Trophy className="w-8 h-8 text-yellow-500" />
                <h2 className="text-2xl font-bold">Top Students</h2>
              </div>
              <div className="space-y-3">
                {leaderboard.map((student, idx) => (
                  <div
                    key={student.id}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                  >
                    <div className={`text-2xl font-bold w-12 text-center ${
                      idx === 0 ? 'text-yellow-500' :
                      idx === 1 ? 'text-gray-400' :
                      idx === 2 ? 'text-orange-600' : 'text-gray-600'
                    }`}>
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-lg">{student.name}</div>
                    </div>
                    <div className="text-2xl font-bold text-blue-600">
                      {student.totalPoints} pts
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {teacherTab === 'manage' && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold mb-6">Manage Students</h2>
              <div className="space-y-3">
                {students.map(student => (
                  <div key={student.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg flex-wrap">
                    <div className="flex-1 min-w-[200px]">
                      {editingStudent === student.id ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              updateStudentName(student.id, editName);
                            }
                          }}
                          className="w-full px-3 py-2 border-2 border-blue-500 rounded-lg focus:outline-none"
                          autoFocus
                        />
                      ) : (
                        <div className="font-bold text-lg">{student.name}</div>
                      )}
                    </div>
                    <div className="text-sm bg-gray-200 px-3 py-1 rounded font-mono">
                      PIN: {student.pin}
                    </div>
                    {editingStudent === student.id ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => updateStudentName(student.id, editName)}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingStudent(null);
                            setEditName('');
                          }}
                          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingStudent(student.id);
                          setEditName(student.name);
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (view === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
        <div className="text-white text-2xl">Loading...</div>
      </div>
    );
  }

  if (view === 'classSetup') return <ClassSetupView />;
  if (view === 'login') return <LoginView />;
  if (view === 'student') return <StudentView />;
  if (view === 'teacher') return <TeacherView />;
};

export default PrayerTrackerApp;