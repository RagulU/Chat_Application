import React, { useState, useMemo } from 'react';
import { useChat } from '../../context/ChatContext';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  Laptop, 
  MapPin, 
  Filter
} from 'lucide-react';
import type { LoginRecord } from '../../types';

export const LoginHoursCalendar: React.FC = () => {
  const { loginRecords, users } = useChat();

  const todayDate = new Date();
  const todayIso = todayDate.toISOString().split('T')[0];

  const [selectedUserFilter, setSelectedUserFilter] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [currentMonth, setCurrentMonth] = useState<number>(todayDate.getMonth());
  const [currentYear, setCurrentYear] = useState<number>(todayDate.getFullYear());

  // Filter login records
  const filteredRecords = useMemo(() => {
    return loginRecords.filter(rec => {
      const matchUser = selectedUserFilter === 'all' || rec.userId === selectedUserFilter;
      const matchDate = selectedDate ? rec.date === selectedDate : true;
      return matchUser && matchDate;
    });
  }, [loginRecords, selectedUserFilter, selectedDate]);

  // All records for currently selected user in this month
  const monthRecords = useMemo(() => {
    return loginRecords.filter(rec => {
      const recDate = new Date(rec.date);
      const inMonth = recDate.getMonth() === currentMonth && recDate.getFullYear() === currentYear;
      const matchUser = selectedUserFilter === 'all' || rec.userId === selectedUserFilter;
      return inMonth && matchUser;
    });
  }, [loginRecords, currentMonth, currentYear, selectedUserFilter]);

  // Overall Statistics
  const totalHoursThisMonth = monthRecords.reduce((acc, r) => acc + r.hoursLogged, 0);
  const activeSessionsNow = loginRecords.filter(r => r.status === 'active' && r.date === todayIso).length;
  const avgHoursPerDay = monthRecords.length > 0 ? (totalHoursThisMonth / monthRecords.length).toFixed(1) : '0';

  // Calendar Day Generation
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else {
      setCurrentMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else {
      setCurrentMonth(m => m + 1);
    }
  };

  const formatDayDateString = (day: number) => {
    const monthStr = String(currentMonth + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    return `${currentYear}-${monthStr}-${dayStr}`;
  };

  const getStatusBadge = (status: LoginRecord['status']) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] text-[#226144] border border-[#CFE4D7] animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-[#226144]" /> Currently Active
          </span>
        );
      case 'overtime':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
            Overtime (9+ hrs)
          </span>
        );
      case 'short':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-800">
            Partial Shift
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EFE9DF] text-[#544F45]">
            Completed Shift
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FCFAF6] dark:bg-[#161B18] p-3.5 sm:p-5 rounded-2xl border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 rounded-xl border border-[#CFE4D7] dark:border-[#2C523D] shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
                Personnel Login Hours & Attendance Calendar
              </h2>
              <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                Track employee daily check-in times, shift schedules, overtime, and session hours.
              </p>
            </div>
          </div>
        </div>

        {/* User filter selector */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#8C8375]" />
            <span className="text-xs font-semibold text-[#544F45] dark:text-[#C8C3BA]">
              Filter Member:
            </span>
          </div>
          <select
            value={selectedUserFilter}
            onChange={(e) => setSelectedUserFilter(e.target.value)}
            className="w-full sm:w-auto text-xs bg-[#F5EFE6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-lg px-3 py-1.5 font-semibold text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none focus:border-[#226144] cursor-pointer"
          >
            <option value="all">All Organization Members ({users.length})</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.department})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Metric Cards (Beige & Green) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#FCFAF6] dark:bg-[#161B18] p-4 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xs">
          <div className="flex items-center justify-between text-[#666055] dark:text-[#9CA89F] text-xs font-semibold">
            <span>Total Logged Hours</span>
            <Clock className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-[#2D2A26] dark:text-[#EAE6DF] mt-2">
            {totalHoursThisMonth.toFixed(1)} <span className="text-xs font-normal text-[#8C8375]">hrs</span>
          </div>
          <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F] mt-1">
            Recorded in {monthNames[currentMonth]} {currentYear}
          </div>
        </div>

        <div className="bg-[#EAF3ED] dark:bg-[#182C21] p-4 rounded-xl border border-[#CFE4D7] dark:border-[#284A37] shadow-2xs">
          <div className="flex items-center justify-between text-[#226144] dark:text-emerald-300 text-xs font-semibold">
            <span>Currently Active Now</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#226144] dark:bg-emerald-400 animate-ping" />
          </div>
          <div className="text-2xl font-bold text-[#226144] dark:text-emerald-300 mt-2">
            {activeSessionsNow} <span className="text-xs font-normal text-[#406852] dark:text-emerald-200/80">personnel</span>
          </div>
          <div className="text-[11px] text-[#226144] dark:text-emerald-300 mt-1">
            Live internal sessions
          </div>
        </div>

        <div className="bg-[#FCFAF6] dark:bg-[#161B18] p-4 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xs">
          <div className="flex items-center justify-between text-[#666055] dark:text-[#9CA89F] text-xs font-semibold">
            <span>Average Daily Shift</span>
            <CheckCircle2 className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-[#2D2A26] dark:text-[#EAE6DF] mt-2">
            {avgHoursPerDay} <span className="text-xs font-normal text-[#8C8375]">hrs / day</span>
          </div>
          <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F] mt-1">
            Standard 8.0 hr baseline
          </div>
        </div>

        <div className="bg-[#FCFAF6] dark:bg-[#161B18] p-4 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xs">
          <div className="flex items-center justify-between text-[#666055] dark:text-[#9CA89F] text-xs font-semibold">
            <span>Selected Date</span>
            <CalendarIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-base font-bold text-[#2D2A26] dark:text-[#EAE6DF] mt-2 font-mono">
            {selectedDate || 'All Days'}
          </div>
          <div className="text-[11px] text-[#226144] dark:text-emerald-400 mt-1 font-semibold">
            {filteredRecords.length} session(s) recorded
          </div>
        </div>
      </div>

      {/* Main Dual Grid: Interactive Calendar & Daily Records Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Visual Monthly Calendar (5 cols) */}
        <div className="lg:col-span-5 bg-[#FCFAF6] dark:bg-[#161B18] p-3.5 sm:p-5 rounded-2xl border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
              {monthNames[currentMonth]} {currentYear}
            </h3>
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-[#EFE9DF] rounded-lg text-[#544F45]"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setCurrentMonth(todayDate.getMonth());
                  setCurrentYear(todayDate.getFullYear());
                  setSelectedDate(todayIso);
                }}
                className="px-2 py-1 text-[11px] font-bold text-[#226144] dark:text-emerald-400 hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] rounded-md"
              >
                Today
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-[#EFE9DF] rounded-lg text-[#544F45]"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#8C8375] py-1 border-b border-[#E6DFD3]">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Blank leading days */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`blank-${i}`} className="h-10" />
            ))}

            {/* Days of month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = formatDayDateString(day);
              const isSelected = selectedDate === dateStr;
              const isToday = dateStr === todayIso;

              // Check if any login records exist for this day
              const dayRecords = loginRecords.filter(r => r.date === dateStr);
              const hasRecords = dayRecords.length > 0;
              const hasActiveSession = dayRecords.some(r => r.status === 'active');

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`h-11 rounded-xl flex flex-col items-center justify-center relative text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-[#226144] text-white shadow-xs'
                      : isToday
                      ? 'bg-[#EAF3ED] text-[#226144] border border-[#CFE4D7]'
                      : 'hover:bg-[#EFE9DF] text-[#2D2A26]'
                  }`}
                >
                  <span>{day}</span>

                  {/* Indicator Dot for logged hours */}
                  {hasRecords && (
                    <div className="flex items-center gap-0.5 mt-0.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        isSelected 
                          ? 'bg-white' 
                          : hasActiveSession 
                          ? 'bg-[#226144] animate-pulse' 
                          : 'bg-[#5B9C78]'
                      }`} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#E6DFD3] flex items-center justify-between text-[11px] text-[#666055]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#226144]" />
              <span>Active Today</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#5B9C78]" />
              <span>Shift Logged</span>
            </div>
            <button
              onClick={() => setSelectedDate('')}
              className="text-[#226144] font-semibold hover:underline"
            >
              View All Days
            </button>
          </div>
        </div>

        {/* Right Column: Detailed Attendance & Check-In Log (7 cols) */}
        <div className="lg:col-span-7 bg-[#FCFAF6] dark:bg-[#161B18] p-3.5 sm:p-5 rounded-2xl border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[#E6DFD3] dark:border-[#2B332E] pb-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-2">
                  <span>Session Log: {selectedDate || 'All Recorded Dates'}</span>
                </h3>
                <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                  Detailed check-in, check-out, duration, and device location log.
                </p>
              </div>

              <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-[#EFE9DF] dark:bg-[#222B25] text-[#2D2A26] dark:text-[#EAE6DF] font-mono">
                {filteredRecords.length} entries
              </span>
            </div>

            {/* Session List */}
            {filteredRecords.length === 0 ? (
              <div className="text-center py-12 text-xs text-[#8C8375]">
                No login sessions recorded for the selected filter or date.
              </div>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {filteredRecords.map(record => {
                  const employee = users.find(u => u.id === record.userId);

                  return (
                    <div
                      key={record.id}
                      className="p-3.5 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E9] dark:bg-[#1E2521] hover:bg-white dark:hover:bg-[#222B25] transition-colors space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={employee?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                            alt={employee?.name}
                            className="w-8 h-8 rounded-full object-cover ring-1 ring-[#DCD5C6] dark:ring-[#2E3732] shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] truncate block">
                              {employee?.name || 'Employee'}
                            </span>
                            <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] truncate block">
                              {employee?.title} • {employee?.department}
                            </span>
                          </div>
                        </div>

                        {getStatusBadge(record.status)}
                      </div>

                      {/* Check-in Times & Hours Logged */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#FCFAF6] dark:bg-[#161B18] p-2 rounded-lg border border-[#E6DFD3] dark:border-[#2B332E] text-[11px]">
                        <div>
                          <span className="text-[#8C8375] block text-[10px]">Login / Check-in:</span>
                          <span className="font-semibold text-[#2D2A26] dark:text-[#EAE6DF] font-mono">
                            {record.loginTime}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8C8375] block text-[10px]">Logout / Check-out:</span>
                          <span className="font-semibold text-[#2D2A26] dark:text-[#EAE6DF] font-mono">
                            {record.logoutTime || 'In Session'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8C8375] block text-[10px]">Total Hours:</span>
                          <span className="font-bold text-[#226144] dark:text-emerald-400 font-mono">
                            {record.hoursLogged.toFixed(1)} hrs
                          </span>
                        </div>
                      </div>

                      {/* Device & Location info */}
                      <div className="flex items-center justify-between text-[10px] text-[#8C8375] pt-0.5">
                        <div className="flex items-center gap-1 truncate">
                          <Laptop className="w-3 h-3 text-[#736B5E] shrink-0" />
                          <span className="truncate">{record.device}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <MapPin className="w-3 h-3 text-[#736B5E]" />
                          <span>{record.location}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E6DFD3] mt-3 text-right">
            <span className="text-[10px] text-[#8C8375]">
              Internal Automated Workstation Log • Verified by Org Security
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};
