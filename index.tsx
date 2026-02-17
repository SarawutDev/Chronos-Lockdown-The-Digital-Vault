
import React, { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

// --- CONSTANTS ---
const CORRECT_CODE = "4296";
const SUSPECTS = [
    { id: "4", name: "The Surgeon", photo: "🔪", rot: "-4deg", backClue: "Subject #4: Initial cut deep." },
    { id: "2", name: "The Twin", photo: "🎭", rot: "2deg", backClue: "Mirror image. 2 faces." },
    { id: "9", name: "The Widow", photo: "🕯️", rot: "-3deg", backClue: "Mourned for 9 long years." },
    { id: "6", name: "The Butcher", photo: "🥩", rot: "5deg", backClue: "Total pieces: 6." },
];

// --- GEMINI SERVICE ---
const getHint = async (attempts: number, lastGuess: string): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `FAILED: ${lastGuess}. ATTEMPT: ${attempts}. Give 1-3 word warning.`,
            config: {
                systemInstruction: `You are "THE LOG", a collection of blood-stained notes in an escape room. The user failed to enter the correct code. RULES: Respond with EXACTLY 1 to 3 words. No more. Tone: Cryptic, terrified, minimalist.`,
                temperature: 0.9,
            },
        });
        return response.text?.trim().toUpperCase() || "STILL LOCKED";
    } catch (error) {
        return "WRONG CODE";
    }
};

// --- COMPONENTS ---
interface DigitSlotProps {
    value: string | undefined;
    status: string;
}

const DigitSlot: React.FC<DigitSlotProps> = ({ value, status }) => {
    const getStyle = () => {
        if (status === 'success') return 'text-green-800 border-green-800 bg-green-100 shadow-[0_0_15px_rgba(0,255,0,0.2)]';
        if (status === 'error') return 'text-red-900 border-red-900 bg-red-900/20 scale-105';
        return 'text-slate-900 border-black/20 bg-white/40';
    };
    return (
        <div className={`w-12 h-16 sm:w-16 sm:h-20 flex flex-col items-center justify-center border-2 rounded-sm transition-all duration-300 relative shadow-sm ${getStyle()}`}>
            <div className="absolute inset-0 opacity-5 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')]"></div>
            <div className={`text-3xl sm:text-5xl font-typewriter font-bold transition-all duration-300 ${status === 'error' ? 'animate-pulse' : ''}`}>
                {value || '?'}
            </div>
        </div>
    );
};

interface NumpadProps {
    onDigitClick: (digit: string) => void;
    onClear: () => void;
    onDelete: () => void;
    disabled: boolean;
}

const Numpad: React.FC<NumpadProps> = ({ onDigitClick, onClear, onDelete, disabled }) => {
    const buttons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
    return (
        <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-[240px] mx-auto p-2 bg-black/10 rounded relative">
            {buttons.map((btn) => {
                let onClick = () => onDigitClick(btn);
                let style = "bg-stone-200 text-slate-900 shadow-sm hover:bg-stone-300 active:translate-y-0.5 border border-stone-400";
                if (btn === 'C') { onClick = onClear; style = "bg-red-900 text-stone-100 hover:bg-red-950 border-red-950"; }
                else if (btn === '⌫') { onClick = onDelete; style = "bg-stone-400 text-stone-900 hover:bg-stone-500 border-stone-500"; }
                return (
                    <button key={btn} disabled={disabled} onClick={onClick} className={`h-10 sm:h-12 w-full rounded-sm flex items-center justify-center font-bold text-lg transition-all disabled:opacity-10 ${style}`} style={{ fontFamily: "'Special Elite', cursive" }}>
                        {btn}
                    </button>
                );
            })}
        </div>
    );
};

interface SuspectCardProps {
    suspect: typeof SUSPECTS[0];
    isLocked: boolean;
}

const SuspectCard: React.FC<SuspectCardProps> = ({ suspect, isLocked }) => {
    const [isFlipped, setIsFlipped] = useState(false);

    return (
        <div 
            className="relative w-full aspect-[4/5] perspective-1000 cursor-pointer group"
            onClick={() => !isLocked && setIsFlipped(!isFlipped)}
            style={{ transform: `rotate(${suspect.rot})` }}
        >
            <div className={`relative w-full h-full transition-transform duration-700 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                {/* Front Side */}
                <div className="absolute inset-0 backface-hidden paper-stack p-2 shadow-xl border border-black/5 flex flex-col">
                    <div className="bg-stone-900 flex-1 flex items-center justify-center text-4xl border border-black/10 overflow-hidden relative">
                         <span className="group-hover:scale-110 transition-transform duration-500">{suspect.photo}</span>
                         <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
                    </div>
                    <div className="text-center mt-2 font-typewriter text-[10px] text-black font-bold uppercase tracking-tighter">
                        {suspect.name}
                    </div>
                    <div className="mt-1 flex justify-between px-1 opacity-20">
                         <div className="w-1 h-1 bg-black rounded-full"></div>
                         <div className="w-1 h-1 bg-black rounded-full"></div>
                    </div>
                </div>

                {/* Back Side */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-[#fdfaf1] p-3 shadow-2xl border border-stone-300 flex flex-col justify-center text-center overflow-hidden">
                    <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')] pointer-events-none"></div>
                    <p className="font-horror text-[8px] text-red-950 mb-1 opacity-40">CLASSIFIED EVIDENCE</p>
                    <p className="font-typewriter text-[11px] text-slate-900 leading-tight italic font-bold">
                        "{suspect.backClue}"
                    </p>
                    <div className="mt-4 border-t border-black/10 pt-2">
                        <span className="text-[7px] font-bold text-black/30">FILE_REF_{suspect.id}</span>
                    </div>
                    {/* Scribble effect */}
                    <div className="absolute bottom-2 right-2 w-8 h-8 bg-red-900/10 rounded-full blur-xl"></div>
                </div>
            </div>
        </div>
    );
};

// --- MAIN APP ---
const App = () => {
    const [code, setCode] = useState("");
    const [status, setStatus] = useState("IDLE");
    const [attempts, setAttempts] = useState(0);
    const [hint, setHint] = useState("FIND THE CODE. OPEN THE FILE.");
    const [isTypingHint, setIsTypingHint] = useState(false);
    const [showWinModal, setShowWinModal] = useState(false);
    const [showErrorFlash, setShowErrorFlash] = useState(false);
    const [isIlluminating, setIsIlluminating] = useState(false);

    const handleDigit = (digit: string) => {
        if (code.length < 4 && status !== "SUCCESS" && status !== "CHECKING" && !isIlluminating) {
            setCode(prev => prev + digit);
        }
    };

    const handleReset = () => {
        setCode("");
        setStatus("IDLE");
        setAttempts(0);
        setHint("FIND THE CODE. OPEN THE FILE.");
        setShowWinModal(false);
        setIsIlluminating(false);
        document.body.classList.remove('is-success');
    };

    const checkCode = useCallback(async () => {
        if (code.length === 4) {
            setStatus("CHECKING");
            await new Promise(resolve => setTimeout(resolve, 600));
            if (code === CORRECT_CODE) {
                setIsIlluminating(true);
                document.body.classList.add('is-success');
                setHint("SUCCESS.");
                await new Promise(resolve => setTimeout(resolve, 1500));
                setStatus("SUCCESS");
                setHint("THE DOOR IS OPEN.");
                setTimeout(() => setShowWinModal(true), 1500);
            } else {
                setStatus("ERROR");
                setShowErrorFlash(true);
                setAttempts(prev => prev + 1);
                setTimeout(() => setShowErrorFlash(false), 500);
                setIsTypingHint(true);
                const newHint = await getHint(attempts + 1, code);
                setHint(newHint);
                setIsTypingHint(false);
                setTimeout(() => { setCode(""); setStatus("IDLE"); }, 1200);
            }
        }
    }, [code, attempts]);

    useEffect(() => { if (code.length === 4) checkCode(); }, [code, checkCode]);

    return (
        <div className={`min-h-screen flex items-center justify-center p-4 transition-all duration-1000 ${isIlluminating ? 'bg-white/20' : ''}`}>
            {showErrorFlash && <div className="error-flash"></div>}
            {isIlluminating && <div className="success-light-burst"></div>}

            <div className={`manila-folder w-full max-w-5xl h-auto min-h-[600px] flex flex-col lg:flex-row relative z-10 p-1 border-4 border-black/10 rounded-sm 
                ${status === "ERROR" ? 'shake-active' : ''} 
                ${status === "SUCCESS" ? 'folder-open scale-110 blur-[0.2px]' : ''}
                ${isIlluminating && status !== "SUCCESS" ? 'scale-105 shadow-[0_0_80px_rgba(255,255,255,0.6)]' : ''}`}>
                
                {/* Visual Artifacts */}
                <div className="absolute top-8 right-8 w-24 h-24 bg-amber-900/10 rounded-full blur-2xl pointer-events-none"></div>
                <div className="absolute top-2 left-10 w-4 h-1 bg-black/40 rotate-12 pointer-events-none"></div>
                <div className="absolute top-3 left-10 w-4 h-1 bg-black/40 -rotate-12 pointer-events-none"></div>

                {/* Left Panel: Suspect Evidence */}
                <div className={`w-full lg:w-2/5 p-6 sm:p-10 space-y-8 relative overflow-hidden bg-black/5 border-r border-black/10 transition-opacity duration-1000 ${status === "SUCCESS" ? 'opacity-30' : 'opacity-100'}`}>
                   <div className="relative">
                        <h3 className="font-horror text-4xl text-red-950 mb-2 mt-4 text-center">EXHIBIT A</h3>
                        <span className="absolute -top-2 -right-2 text-[8px] opacity-20 font-typewriter rotate-12">CONFIDENTIAL</span>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-x-6 gap-y-10 relative">
                     {SUSPECTS.map((s, i) => (
                       <SuspectCard key={i} suspect={s} isLocked={status === "SUCCESS"} />
                     ))}
                   </div>

                   <div className="mt-12 relative p-4 border border-dashed border-black/10 rounded bg-stone-100/30">
                        <p className="font-typewriter text-[11px] text-slate-800 italic leading-tight">
                            "The files were organized by the order of capture. Flip them. Look for the numbers hidden in their past."
                        </p>
                        <div className="absolute -bottom-8 right-0 text-[9px] font-typewriter text-black/20 transform -rotate-3 font-bold">
                            SURGEON • TWIN • WIDOW • BUTCHER
                        </div>
                   </div>

                   {!isIlluminating && <div className="blood-splatter-ui top-4 left-10 w-24 h-24 opacity-20"></div>}
                </div>

                {/* Right Panel: Vault Controls */}
                <div className="flex-1 p-6 sm:p-10 space-y-8 flex flex-col justify-between relative">
                   {/* Sticky Note */}
                   <div className="absolute top-20 -right-4 w-24 h-24 bg-yellow-200/80 shadow-md transform rotate-12 p-2 hidden lg:block border-l-2 border-yellow-300 pointer-events-none">
                        <p className="text-[8px] font-typewriter text-blue-900 leading-tight">
                            REMINDER:<br/>
                            Check the back of the Polaroids.<br/>
                            Trust no one.
                        </p>
                   </div>

                   <div className={`flex justify-between items-start transition-opacity duration-1000 ${status === "SUCCESS" ? 'opacity-0' : 'opacity-100'}`}>
                     <div>
                        <h2 className="font-typewriter text-xl font-bold text-black/80">CASE #4296</h2>
                        <p className="text-[8px] opacity-40 font-bold tracking-widest">STATE PENITENTIARY • VAULT #7</p>
                     </div>
                     <div className={`text-[10px] p-1 border-2 border-red-900 text-red-900 rotate-12 font-bold ${status === "ERROR" ? 'animate-ping' : ''}`}>
                         {status === "ERROR" ? "DENIED" : "SECURE"}
                     </div>
                   </div>

                   <div className={`paper-stack p-6 sm:p-8 min-h-[120px] flex flex-col justify-center border-l-4 shadow-inner transition-all duration-1000 relative
                        ${status === "SUCCESS" ? 'border-green-600 scale-105 bg-white' : 'border-red-900/40'}
                        ${isIlluminating ? 'border-amber-400 bg-amber-50/30' : ''}`}>
                      <p className="font-typewriter text-xl sm:text-2xl text-slate-900 font-bold text-center z-10">
                        {isTypingHint ? <span className="opacity-40 animate-pulse font-horror">...</span> : 
                        <span className={status === "SUCCESS" ? 'text-green-800' : (status === "ERROR" ? 'text-red-700' : '')}>{hint}</span>}
                      </p>
                      <div className="absolute top-1 right-2 text-[7px] opacity-10 font-bold">CRYPT_LOG_REV_4296</div>
                   </div>

                   <div className={`space-y-6 transition-all duration-1000 ${status === "SUCCESS" ? 'opacity-0 scale-90 blur-sm pointer-events-none' : 'opacity-100'}`}>
                      <div className="flex gap-3 justify-center mb-6">
                        {[0, 1, 2, 3].map(i => <DigitSlot key={i} value={code[i]} status={status === "SUCCESS" ? 'success' : (status === "ERROR" ? 'error' : 'idle')} />)}
                      </div>
                      <div className={`bg-zinc-900/90 p-6 rounded-lg border-2 border-zinc-700 transition-all shadow-2xl relative ${status === "ERROR" ? 'border-red-600' : ''} ${isIlluminating ? 'opacity-20 scale-95 pointer-events-none' : ''}`}>
                         <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 bg-zinc-800 text-[8px] text-zinc-500 font-bold tracking-[0.2em]">INPUT PANEL</div>
                         <Numpad onDigitClick={handleDigit} onClear={() => setCode("")} onDelete={() => setCode(prev => prev.slice(0, -1))} disabled={status === "CHECKING" || status === "SUCCESS" || isIlluminating} />
                      </div>
                   </div>

                   {/* Footer Info */}
                   <div className="flex justify-between items-center opacity-30 text-[8px] font-bold uppercase text-black">
                      <div className="flex items-center gap-2">
                        <span>Attempts recorded: {attempts}</span>
                        <span className="text-red-900 font-horror lowercase text-[10px] animate-pulse">{attempts > 3 ? "he's watching you" : ""}</span>
                      </div>
                      <div className="flex items-center gap-1">
                           <div className={`w-1 h-1 rounded-full ${status === "IDLE" ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></div>
                           <span>{isIlluminating ? 'OVERRIDING' : status}</span>
                      </div>
                   </div>
                </div>
            </div>

            {showWinModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-white/20 backdrop-blur-3xl animate-in fade-in duration-1000">
                  <div className="max-w-md w-full paper-stack p-8 text-center border-4 border-black rotate-1 shadow-[0_0_100px_rgba(255,255,255,0.5)]">
                        <h2 className="text-6xl font-horror text-green-900 mb-4">ESCAPED</h2>
                        <p className="font-typewriter text-sm text-black mb-8 italic">"The darkness fades. The door is no longer there. You are free... or are you?"</p>
                        <button onClick={handleReset} className="w-full py-4 bg-green-950 text-white font-bold text-lg hover:bg-black transition-all font-typewriter uppercase tracking-widest shadow-xl">
                          Step Into the Light
                        </button>
                  </div>
                </div>
            )}
        </div>
    );
};

const rootElement = document.getElementById('root');
if (rootElement) {
    const root = createRoot(rootElement);
    root.render(<App />);
}
