/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, ClipboardPaste, Coffee, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';

interface CalculationResult {
  arrival: string;
  weeklyHours: number;
  weeklyMinutes: number;
  neededMinutes: number;
  leaveTime: string;
  lunchConsidered: boolean;
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [lunchIncluded, setLunchIncluded] = useState(true);
  const [targetHours, setTargetHours] = useState(40);
  const [manualWeeklyMinutes, setManualWeeklyMinutes] = useState<number | null>(null);

  const result = useMemo((): CalculationResult | null => {
    if (!inputText) return null;

    const arrivalMatch = inputText.match(/출근(\d{2}:\d{2})/);
    if (!arrivalMatch) return null;

    const arrivalStr = arrivalMatch[1];
    const [arrH, arrM] = arrivalStr.split(':').map(Number);
    const arrivalTotalMinutes = arrH * 60 + arrM;

    // Parsing Weekly Data
    const weeklyMatch = inputText.match(/주간 근무시간\s*(\d+)시간\s*(\d+)분/);
    const remainingMatch = inputText.match(/잔여 근무가능\s*(\d+)시간\s*(\d+)분/);

    let extractedWeeklyMinutes = 0;
    if (weeklyMatch) {
      extractedWeeklyMinutes = Number(weeklyMatch[1]) * 60 + Number(weeklyMatch[2]);
    } else if (remainingMatch) {
      // Typically 52 hours limit - remaining = current weekly
      extractedWeeklyMinutes = (52 * 60) - (Number(remainingMatch[1]) * 60 + Number(remainingMatch[2]));
    }

    // Use manual override if provided, otherwise use extracted
    const currentWeeklyMinutes = manualWeeklyMinutes !== null ? manualWeeklyMinutes : extractedWeeklyMinutes;

    const targetMinutes = targetHours * 60;
    const neededMinutes = Math.max(0, targetMinutes - currentWeeklyMinutes);

    let leaveTotalMinutes = arrivalTotalMinutes + neededMinutes;
    if (lunchIncluded) {
      leaveTotalMinutes += 60;
    }

    const leaveH = Math.floor(leaveTotalMinutes / 60) % 24;
    const leaveM = leaveTotalMinutes % 60;
    const leaveTimeStr = `${String(leaveH).padStart(2, '0')}:${String(leaveM).padStart(2, '0')}`;

    return {
      arrival: arrivalStr,
      weeklyHours: Math.floor(currentWeeklyMinutes / 60),
      weeklyMinutes: currentWeeklyMinutes % 60,
      neededMinutes,
      leaveTime: leaveTimeStr,
      lunchConsidered: lunchIncluded
    };
  }, [inputText, lunchIncluded, targetHours, manualWeeklyMinutes]);

  // Sync manual weekly minutes when pasting new data
  useEffect(() => {
    const weeklyMatch = inputText.match(/주간 근무시간\s*(\d+)시간\s*(\d+)분/);
    const remainingMatch = inputText.match(/잔여 근무가능\s*(\d+)시간\s*(\d+)분/);
    
    if (weeklyMatch) {
      setManualWeeklyMinutes(Number(weeklyMatch[1]) * 60 + Number(weeklyMatch[2]));
    } else if (remainingMatch) {
      setManualWeeklyMinutes((52 * 60) - (Number(remainingMatch[1]) * 60 + Number(remainingMatch[2])));
    } else if (!inputText) {
      setManualWeeklyMinutes(null);
    }
  }, [inputText]);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setInputText(text);
    } catch (err) {
      console.error('Failed to read clipboard', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] text-[#1E293B] font-sans flex items-center justify-center p-4">
      <div className="w-full max-w-[900px] lg:h-[640px] bg-white rounded-[24px] shadow-xl shadow-slate-200/50 grid lg:grid-cols-[400px_1fr] overflow-hidden border border-[#E2E8F0]">
        
        {/* Left Panel: Input Section */}
        <section className="bg-[#F8FAFC] p-10 border-r border-[#E2E8F0] flex flex-col">
          <header className="mb-10">
            <div className="text-[28px] font-black text-[#1E293B] mb-3 tracking-[calc(-0.02em)] leading-tight">
              {new Date().toLocaleDateString('ko-KR', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric', 
                weekday: 'long' 
              })}
            </div>
            <div className="text-[11px] font-bold text-[#2563EB] uppercase tracking-[0.1em] flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
              Work Analytics System
            </div>
          </header>

          <div className="flex-grow flex flex-col gap-4">
            <div className="flex justify-between items-center text-[13px] font-bold text-[#64748B]">
              <span>정규 포맷 데이터</span>
              <button 
                onClick={handlePaste}
                className="text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <ClipboardPaste size={14} />
                붙여넣기
              </button>
            </div>
            
            <textarea
              id="pasted-data"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`근무 시스템의 텍스트를 이곳에 붙여넣으세요...
예시:
출근09:26
퇴근-
주간 근무시간
34시간30분 / 40시간`}
              className="flex-grow w-full bg-white border-2 border-dashed border-[#E2E8F0] rounded-xl p-5 text-sm font-mono text-[#64748B] focus:border-[#2563EB] outline-none transition-colors resize-none"
            />

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3 flex flex-col gap-1">
                <span className="text-[10px] uppercase font-bold text-[#64748B]">점심 휴게</span>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold">1시간 포함</span>
                  <input 
                    type="checkbox" 
                    checked={lunchIncluded}
                    onChange={(e) => setLunchIncluded(e.target.checked)}
                    className="w-4 h-4 rounded text-[#2563EB] focus:ring-[#2563EB]"
                  />
                </label>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3 flex flex-col gap-1">
                <span className="text-[10px] uppercase font-bold text-[#64748B]">목표 주간</span>
                <div className="flex items-center gap-1">
                  <input 
                    type="number"
                    value={targetHours}
                    onChange={(e) => setTargetHours(Math.max(1, Number(e.target.value)))}
                    step="0.5"
                    className="w-10 bg-transparent text-xs font-bold outline-none border-b border-transparent focus:border-[#2563EB] [appearance:textfield]"
                  />
                  <span className="text-xs font-bold text-[#1E293B]">h</span>
                </div>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3 flex flex-col gap-1 col-span-2 md:col-span-1">
                <span className="text-[10px] uppercase font-bold text-[#64748B]">누적 근무 (h:m)</span>
                <div className="flex items-center gap-1">
                  <input 
                    type="number"
                    value={manualWeeklyMinutes !== null ? Math.floor(manualWeeklyMinutes / 60) : ''}
                    onChange={(e) => {
                      const h = Number(e.target.value);
                      const m = manualWeeklyMinutes !== null ? manualWeeklyMinutes % 60 : 0;
                      setManualWeeklyMinutes(h * 60 + m);
                    }}
                    placeholder="0"
                    className="w-8 bg-transparent text-xs font-bold outline-none border-b border-transparent focus:border-[#2563EB]"
                  />
                  <span className="text-xs font-bold text-gray-300">:</span>
                  <input 
                    type="number"
                    value={manualWeeklyMinutes !== null ? manualWeeklyMinutes % 60 : ''}
                    onChange={(e) => {
                      const m = Math.min(59, Math.max(0, Number(e.target.value)));
                      const h = manualWeeklyMinutes !== null ? Math.floor(manualWeeklyMinutes / 60) : 0;
                      setManualWeeklyMinutes(h * 60 + m);
                    }}
                    placeholder="00"
                    className="w-8 bg-transparent text-xs font-bold outline-none border-b border-transparent focus:border-[#2563EB]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Panel: Result Section */}
        <section className="p-10 flex flex-col relative overflow-hidden bg-white">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col"
              >
                <div className="inline-flex items-center bg-[#DBEAFE] text-[#2563EB] px-3 py-1 rounded-full text-[13px] font-bold w-fit mb-10">
                  주간 {targetHours}시간 목표 설정됨
                </div>

                <div className="mb-12">
                  <div className="text-sm font-medium text-[#64748B] mb-2 flex items-center gap-1.5">
                    권장 퇴근 시간 <span className="text-[#F59E0B] font-black">•</span>
                  </div>
                  <div className="text-[72px] font-black text-[#1E293B] leading-none tracking-[-0.04em] flex items-baseline">
                    {result.leaveTime}
                    <span className="text-[32px] font-medium text-[#64748B] ml-2">PM</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {[
                    { label: "오늘 출근 시간", value: `${result.arrival} AM`, icon: "bg-[#2563EB]" },
                    { label: "남은 근무 필요", value: `${String(Math.floor(result.neededMinutes / 60)).padStart(2, '0')}시간 ${String(result.neededMinutes % 60).padStart(2, '0')}분`, icon: "bg-[#2563EB]" },
                    { label: "현재 주간 누적", value: `${String(result.weeklyHours).padStart(2, '0')}시간 ${String(result.weeklyMinutes).padStart(2, '0')}분`, icon: "bg-[#2563EB]" },
                    { label: "점심 시간 휴게", value: "01시간 00분", icon: "bg-[#F59E0B]" },
                  ].map((stat, i) => (
                    <div key={i} className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-2xl">
                      <div className="text-[13px] font-medium text-[#64748B] mb-2 flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${stat.icon}`} />
                        {stat.label}
                      </div>
                      <div className="text-[20px] font-bold text-[#1E293B] tabular-nums underline decoration-[#E2E8F0] decoration-2 underline-offset-4">
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>

                <footer className="mt-auto pt-8 border-t border-[#E2E8F0] flex justify-between text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
                  <span>총 주간 근무 목표: {targetHours}시간</span>
                  <span>ByeWork System v1.0</span>
                </footer>
              </motion.div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center">
                {inputText ? (
                  <div className="p-8 bg-red-50 text-red-500 rounded-3xl flex flex-col items-center gap-4">
                    <AlertCircle size={48} />
                    <p className="font-bold">데이터 형식이 올바르지 않습니다.<br/>정확히 붙여넣어 주세요.</p>
                  </div>
                ) : (
                  <div className="text-slate-300 flex flex-col items-center gap-4">
                    <Clock size={64} strokeWidth={1} />
                    <p className="font-medium">기다리고 있어요...<br/>데이터를 왼쪽 창에 붙여넣어 주세요.</p>
                  </div>
                )}
              </div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
