"use client";
import { useState, useRef, useEffect } from "react";
import { Send, Bot, Building2, Signal, Loader2, Linkedin, Mail, Phone } from "lucide-react";

export default function Home() {
  const [company, setCompany] = useState("");
  // Default to "Hiring Trends"
  const [trigger, setTrigger] = useState("Hiring Trends"); 
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const startAnalysis = async () => {
    if (!company.trim()) return;
    
    setLoading(true);
    setResult("");

    try {
      // Send Company Name AND Trigger Signal to Backend
      const res = await fetch("https://uncadenced-bibi-unseismic.ngrok-free.dev/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: company, trigger: trigger }),
      });
      
      const data = await res.json();
      const taskId = data.task_id;

      const interval = setInterval(async () => {
        try {
          const statusRes = await fetch(`https://uncadenced-bibi-unseismic.ngrok-free.dev/status/${taskId}`);
          const statusData = await statusRes.json();

          if (statusData.status === "completed") {
            setResult(statusData.result);
            setLoading(false);
            clearInterval(interval);
          }
        } catch (e) { console.error(e); }
      }, 2000);
      
    } catch (error) {
      setResult("Error: Backend is offline. Check your terminal.");
      setLoading(false);
    }
  };

  useEffect(() => {
    if (result && resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [result]);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans p-8">
      <div className="max-w-4xl mx-auto mb-10 text-center">
        <h1 className="text-4xl font-extrabold text-white mb-2">
          AI Outreach <span className="text-blue-500">Signal Engine</span>
        </h1>
        <p className="text-slate-400">
          Capture Live Intent Signals and Automate Response.
        </p>
      </div>

      <div className="max-w-4xl mx-auto bg-slate-800 p-6 rounded-xl border border-slate-700 flex flex-col md:flex-row gap-4 mb-8 shadow-lg">
        
        {/* --- THE DROPDOWN (Requirement: Capture Signals) --- */}
        <div className="flex-1">
          <label className="text-xs font-bold text-slate-500 uppercase mb-2 flex items-center gap-2">
            <Signal className="w-4 h-4 text-blue-400" /> Detected Signal
          </label>
          <div className="relative">
            <select 
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-white cursor-pointer hover:border-blue-500 transition-colors"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
            >
              <option value="Hiring Trends">📈 Hiring Trends (Engineering Spree)</option>
              <option value="Website Visits">🖱️ Website Visits (Pricing Page)</option>
              <option value="Keyword Search Intent">🔍 Keyword Search ("Competitor Alternatives")</option>
              <option value="Social Mentions">💬 Social Mentions (LinkedIn Complaint)</option>
              <option value="Leadership Changes">👔 Leadership Change (New CTO)</option>
            </select>
          </div>
        </div>

        {/* --- THE COMPANY INPUT --- */}
        <div className="flex-[2]">
          <label className="text-xs font-bold text-slate-500 uppercase mb-2 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-400" /> Target Account
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && startAnalysis()}
              placeholder="e.g. Netflix, Spotify..."
              className="flex-1 bg-slate-900 border border-slate-600 rounded-lg p-3 text-white outline-none focus:border-blue-500"
            />
            <button
              onClick={startAnalysis}
              disabled={loading || !company}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-blue-900/20"
            >
              {loading ? <Loader2 className="animate-spin w-4 h-4"/> : <Send className="w-4 h-4"/>}
              Generate
            </button>
          </div>
        </div>
      </div>

      {/* --- THE RESULT DISPLAY --- */}
      {result && (
        <div ref={resultRef} className="max-w-4xl mx-auto bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-4">
          <div className="bg-slate-800/80 backdrop-blur px-6 py-3 border-b border-slate-700 flex flex-wrap gap-4 text-sm font-medium">
             <div className="flex items-center gap-2 text-blue-400 bg-blue-400/10 px-3 py-1 rounded-full"><Linkedin className="w-4 h-4"/> LinkedIn</div>
             <div className="flex items-center gap-2 text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-full"><Mail className="w-4 h-4"/> Email</div>
             <div className="flex items-center gap-2 text-purple-400 bg-purple-400/10 px-3 py-1 rounded-full"><Phone className="w-4 h-4"/> Call Script</div>
          </div>
          <div className="p-8">
            <pre className="whitespace-pre-wrap font-mono text-slate-300 leading-relaxed text-sm">
              {result}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}