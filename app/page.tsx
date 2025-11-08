'use client';

import { useState, useEffect } from 'react';
import { Users, Calendar, DollarSign, TrendingUp, Plus, Check, X, Edit2, Trash2 } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO } from 'date-fns';

interface Worker {
  id: string;
  name: string;
  role: string;
  dailyRate: number;
  phone: string;
}

interface Attendance {
  workerId: string;
  date: string;
  status: 'present' | 'absent' | 'halfday';
  overtimeHours?: number;
}

interface Payment {
  id: string;
  workerId: string;
  amount: number;
  date: string;
  note: string;
}

export default function Home() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [currentView, setCurrentView] = useState<'dashboard' | 'workers' | 'attendance' | 'payments'>('dashboard');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddWorker, setShowAddWorker] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);

  const [newWorker, setNewWorker] = useState({ name: '', role: 'Plumber', dailyRate: 0, phone: '' });
  const [newPayment, setNewPayment] = useState({ workerId: '', amount: 0, note: '' });

  // Load data from localStorage
  useEffect(() => {
    const savedWorkers = localStorage.getItem('workers');
    const savedAttendance = localStorage.getItem('attendance');
    const savedPayments = localStorage.getItem('payments');

    if (savedWorkers) setWorkers(JSON.parse(savedWorkers));
    if (savedAttendance) setAttendance(JSON.parse(savedAttendance));
    if (savedPayments) setPayments(JSON.parse(savedPayments));
  }, []);

  // Save data to localStorage
  useEffect(() => {
    localStorage.setItem('workers', JSON.stringify(workers));
  }, [workers]);

  useEffect(() => {
    localStorage.setItem('attendance', JSON.stringify(attendance));
  }, [attendance]);

  useEffect(() => {
    localStorage.setItem('payments', JSON.stringify(payments));
  }, [payments]);

  const addWorker = () => {
    if (!newWorker.name || !newWorker.dailyRate) return;

    if (editingWorker) {
      setWorkers(workers.map(w => w.id === editingWorker.id ? { ...newWorker, id: editingWorker.id } : w));
      setEditingWorker(null);
    } else {
      const worker: Worker = {
        id: Date.now().toString(),
        ...newWorker,
      };
      setWorkers([...workers, worker]);
    }
    setNewWorker({ name: '', role: 'Plumber', dailyRate: 0, phone: '' });
    setShowAddWorker(false);
  };

  const deleteWorker = (id: string) => {
    setWorkers(workers.filter(w => w.id !== id));
    setAttendance(attendance.filter(a => a.workerId !== id));
    setPayments(payments.filter(p => p.workerId !== id));
  };

  const markAttendance = (workerId: string, date: string, status: 'present' | 'absent' | 'halfday') => {
    const existing = attendance.find(a => a.workerId === workerId && a.date === date);

    if (existing) {
      setAttendance(attendance.map(a =>
        a.workerId === workerId && a.date === date
          ? { ...a, status }
          : a
      ));
    } else {
      setAttendance([...attendance, { workerId, date, status }]);
    }
  };

  const addPayment = () => {
    if (!newPayment.workerId || !newPayment.amount) return;

    const payment: Payment = {
      id: Date.now().toString(),
      workerId: newPayment.workerId,
      amount: newPayment.amount,
      date: new Date().toISOString(),
      note: newPayment.note,
    };
    setPayments([...payments, payment]);
    setNewPayment({ workerId: '', amount: 0, note: '' });
    setShowAddPayment(false);
  };

  const deletePayment = (id: string) => {
    setPayments(payments.filter(p => p.id !== id));
  };

  const calculateWorkerStats = (workerId: string) => {
    const monthStart = startOfMonth(selectedDate);
    const monthEnd = endOfMonth(selectedDate);

    const monthAttendance = attendance.filter(a => {
      const attDate = parseISO(a.date);
      return a.workerId === workerId && attDate >= monthStart && attDate <= monthEnd;
    });

    const presentDays = monthAttendance.filter(a => a.status === 'present').length;
    const halfDays = monthAttendance.filter(a => a.status === 'halfday').length;
    const absentDays = monthAttendance.filter(a => a.status === 'absent').length;

    const worker = workers.find(w => w.id === workerId);
    const dailyRate = worker?.dailyRate || 0;
    const earned = (presentDays * dailyRate) + (halfDays * dailyRate * 0.5);

    const monthPayments = payments.filter(p => {
      const payDate = parseISO(p.date);
      return p.workerId === workerId && payDate >= monthStart && payDate <= monthEnd;
    });
    const totalPaid = monthPayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      presentDays,
      halfDays,
      absentDays,
      earned,
      paid: totalPaid,
      pending: earned - totalPaid,
    };
  };

  const getDashboardStats = () => {
    const totalWorkers = workers.length;
    const monthStart = startOfMonth(selectedDate);
    const monthEnd = endOfMonth(selectedDate);

    const monthAttendance = attendance.filter(a => {
      const attDate = parseISO(a.date);
      return attDate >= monthStart && attDate <= monthEnd;
    });

    let totalEarned = 0;
    workers.forEach(worker => {
      const stats = calculateWorkerStats(worker.id);
      totalEarned += stats.earned;
    });

    const monthPayments = payments.filter(p => {
      const payDate = parseISO(p.date);
      return payDate >= monthStart && payDate <= monthEnd;
    });
    const totalPaid = monthPayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      totalWorkers,
      totalEarned,
      totalPaid,
      totalPending: totalEarned - totalPaid,
    };
  };

  const stats = getDashboardStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Contractor Management System</h1>
          <p className="text-gray-600">Track attendance, calculate payments, and manage your plumbing team</p>
        </div>

        {/* Navigation */}
        <div className="bg-white rounded-lg shadow-lg p-4 mb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCurrentView('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === 'dashboard' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <TrendingUp size={20} />
              Dashboard
            </button>
            <button
              onClick={() => setCurrentView('workers')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === 'workers' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Users size={20} />
              Workers
            </button>
            <button
              onClick={() => setCurrentView('attendance')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === 'attendance' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Calendar size={20} />
              Attendance
            </button>
            <button
              onClick={() => setCurrentView('payments')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                currentView === 'payments' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <DollarSign size={20} />
              Payments
            </button>
          </div>
        </div>

        {/* Dashboard View */}
        {currentView === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-gray-600 font-medium">Total Workers</h3>
                  <Users className="text-blue-600" size={24} />
                </div>
                <p className="text-3xl font-bold text-gray-800">{stats.totalWorkers}</p>
              </div>

              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-gray-600 font-medium">Total Earned</h3>
                  <TrendingUp className="text-green-600" size={24} />
                </div>
                <p className="text-3xl font-bold text-gray-800">₹{stats.totalEarned.toFixed(2)}</p>
              </div>

              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-gray-600 font-medium">Total Paid</h3>
                  <DollarSign className="text-purple-600" size={24} />
                </div>
                <p className="text-3xl font-bold text-gray-800">₹{stats.totalPaid.toFixed(2)}</p>
              </div>

              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-gray-600 font-medium">Pending</h3>
                  <Calendar className="text-orange-600" size={24} />
                </div>
                <p className="text-3xl font-bold text-gray-800">₹{stats.totalPending.toFixed(2)}</p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Worker Summary - {format(selectedDate, 'MMMM yyyy')}</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Name</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Role</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Present</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Half Day</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Absent</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Earned</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Paid</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-700">Pending</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workers.map(worker => {
                      const workerStats = calculateWorkerStats(worker.id);
                      return (
                        <tr key={worker.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium text-gray-800">{worker.name}</td>
                          <td className="py-3 px-4 text-gray-600">{worker.role}</td>
                          <td className="py-3 px-4 text-center text-green-600 font-semibold">{workerStats.presentDays}</td>
                          <td className="py-3 px-4 text-center text-yellow-600 font-semibold">{workerStats.halfDays}</td>
                          <td className="py-3 px-4 text-center text-red-600 font-semibold">{workerStats.absentDays}</td>
                          <td className="py-3 px-4 text-right font-semibold text-gray-800">₹{workerStats.earned.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right font-semibold text-purple-600">₹{workerStats.paid.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right font-semibold text-orange-600">₹{workerStats.pending.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Workers View */}
        {currentView === 'workers' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Manage Workers</h2>
              <button
                onClick={() => {
                  setShowAddWorker(true);
                  setEditingWorker(null);
                  setNewWorker({ name: '', role: 'Plumber', dailyRate: 0, phone: '' });
                }}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={20} />
                Add Worker
              </button>
            </div>

            {showAddWorker && (
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                <h3 className="font-semibold text-gray-800 mb-4">{editingWorker ? 'Edit Worker' : 'Add New Worker'}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Name"
                    value={newWorker.name}
                    onChange={(e) => setNewWorker({ ...newWorker, name: e.target.value })}
                    className="px-4 py-2 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
                  />
                  <select
                    value={newWorker.role}
                    onChange={(e) => setNewWorker({ ...newWorker, role: e.target.value })}
                    className="px-4 py-2 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
                  >
                    <option>Plumber</option>
                    <option>Assistant</option>
                    <option>Supervisor</option>
                    <option>Electrician</option>
                    <option>Helper</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Daily Rate (₹)"
                    value={newWorker.dailyRate || ''}
                    onChange={(e) => setNewWorker({ ...newWorker, dailyRate: parseFloat(e.target.value) || 0 })}
                    className="px-4 py-2 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={newWorker.phone}
                    onChange={(e) => setNewWorker({ ...newWorker, phone: e.target.value })}
                    className="px-4 py-2 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={addWorker}
                    className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    {editingWorker ? 'Update' : 'Add'}
                  </button>
                  <button
                    onClick={() => {
                      setShowAddWorker(false);
                      setEditingWorker(null);
                    }}
                    className="bg-gray-400 text-white px-6 py-2 rounded-lg hover:bg-gray-500 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {workers.map(worker => (
                <div key={worker.id} className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border-2 border-blue-200">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-lg text-gray-800">{worker.name}</h3>
                      <p className="text-sm text-gray-600">{worker.role}</p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setEditingWorker(worker);
                          setNewWorker({ name: worker.name, role: worker.role, dailyRate: worker.dailyRate, phone: worker.phone });
                          setShowAddWorker(true);
                        }}
                        className="p-2 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => deleteWorker(worker.id)}
                        className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p className="text-gray-700"><span className="font-semibold">Daily Rate:</span> ₹{worker.dailyRate}</p>
                    <p className="text-gray-700"><span className="font-semibold">Phone:</span> {worker.phone || 'N/A'}</p>
                  </div>
                </div>
              ))}
            </div>

            {workers.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Users size={48} className="mx-auto mb-4 opacity-50" />
                <p>No workers added yet. Click "Add Worker" to get started.</p>
              </div>
            )}
          </div>
        )}

        {/* Attendance View */}
        {currentView === 'attendance' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Mark Attendance</h2>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSelectedDate(new Date(selectedDate.setMonth(selectedDate.getMonth() - 1)))}
                  className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Previous
                </button>
                <span className="font-semibold text-gray-800">{format(selectedDate, 'MMMM yyyy')}</span>
                <button
                  onClick={() => setSelectedDate(new Date(selectedDate.setMonth(selectedDate.getMonth() + 1)))}
                  className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>

            {workers.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar size={48} className="mx-auto mb-4 opacity-50" />
                <p>Add workers first to mark attendance.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700 sticky left-0 bg-white">Worker</th>
                      {eachDayOfInterval({
                        start: startOfMonth(selectedDate),
                        end: endOfMonth(selectedDate),
                      }).map(date => (
                        <th key={date.toISOString()} className="text-center py-3 px-2 font-semibold text-gray-700 min-w-[60px]">
                          <div className="text-xs">{format(date, 'EEE')}</div>
                          <div className="text-sm">{format(date, 'd')}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {workers.map(worker => (
                      <tr key={worker.id} className="border-b border-gray-100">
                        <td className="py-2 px-4 font-medium text-gray-800 sticky left-0 bg-white">
                          <div>{worker.name}</div>
                          <div className="text-xs text-gray-500">{worker.role}</div>
                        </td>
                        {eachDayOfInterval({
                          start: startOfMonth(selectedDate),
                          end: endOfMonth(selectedDate),
                        }).map(date => {
                          const dateStr = format(date, 'yyyy-MM-dd');
                          const att = attendance.find(a => a.workerId === worker.id && a.date === dateStr);
                          const status = att?.status;

                          return (
                            <td key={dateStr} className="py-2 px-2">
                              <div className="flex justify-center gap-1">
                                <button
                                  onClick={() => markAttendance(worker.id, dateStr, 'present')}
                                  className={`p-1 rounded transition-colors ${
                                    status === 'present' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-400 hover:bg-green-100'
                                  }`}
                                  title="Present"
                                >
                                  <Check size={16} />
                                </button>
                                <button
                                  onClick={() => markAttendance(worker.id, dateStr, 'halfday')}
                                  className={`p-1 rounded transition-colors text-xs font-bold ${
                                    status === 'halfday' ? 'bg-yellow-500 text-white' : 'bg-gray-100 text-gray-400 hover:bg-yellow-100'
                                  }`}
                                  title="Half Day"
                                >
                                  ½
                                </button>
                                <button
                                  onClick={() => markAttendance(worker.id, dateStr, 'absent')}
                                  className={`p-1 rounded transition-colors ${
                                    status === 'absent' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-400 hover:bg-red-100'
                                  }`}
                                  title="Absent"
                                >
                                  <X size={16} />
                                </button>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Legend:</h3>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center">
                    <Check size={16} className="text-white" />
                  </div>
                  <span className="text-sm text-gray-700">Present</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-yellow-500 rounded flex items-center justify-center text-white text-xs font-bold">
                    ½
                  </div>
                  <span className="text-sm text-gray-700">Half Day</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-red-500 rounded flex items-center justify-center">
                    <X size={16} className="text-white" />
                  </div>
                  <span className="text-sm text-gray-700">Absent</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Payments View */}
        {currentView === 'payments' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Manage Payments</h2>
              <button
                onClick={() => setShowAddPayment(true)}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={20} />
                Add Payment
              </button>
            </div>

            {showAddPayment && (
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                <h3 className="font-semibold text-gray-800 mb-4">Record New Payment</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <select
                    value={newPayment.workerId}
                    onChange={(e) => setNewPayment({ ...newPayment, workerId: e.target.value })}
                    className="px-4 py-2 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Select Worker</option>
                    {workers.map(worker => (
                      <option key={worker.id} value={worker.id}>{worker.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="Amount (₹)"
                    value={newPayment.amount || ''}
                    onChange={(e) => setNewPayment({ ...newPayment, amount: parseFloat(e.target.value) || 0 })}
                    className="px-4 py-2 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Note (optional)"
                    value={newPayment.note}
                    onChange={(e) => setNewPayment({ ...newPayment, note: e.target.value })}
                    className="px-4 py-2 rounded-lg border border-gray-300 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={addPayment}
                    className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Add Payment
                  </button>
                  <button
                    onClick={() => setShowAddPayment(false)}
                    className="bg-gray-400 text-white px-6 py-2 rounded-lg hover:bg-gray-500 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {payments
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map(payment => {
                  const worker = workers.find(w => w.id === payment.workerId);
                  return (
                    <div key={payment.id} className="flex justify-between items-center p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border-2 border-purple-200">
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-800">{worker?.name || 'Unknown Worker'}</h3>
                        <p className="text-sm text-gray-600">{format(parseISO(payment.date), 'MMM dd, yyyy')}</p>
                        {payment.note && <p className="text-sm text-gray-500 mt-1">{payment.note}</p>}
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-2xl font-bold text-purple-600">₹{payment.amount.toFixed(2)}</p>
                        </div>
                        <button
                          onClick={() => deletePayment(payment.id)}
                          className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition-colors"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>

            {payments.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <DollarSign size={48} className="mx-auto mb-4 opacity-50" />
                <p>No payments recorded yet. Click "Add Payment" to get started.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
