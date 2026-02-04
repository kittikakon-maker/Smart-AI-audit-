
import React, { useState, useRef } from 'react';
import { analyzeDocument } from './services/gemini';
import { VerificationResult, UserReferenceData } from './types';

const App: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  // Reference Setup State (The "Teaching" part)
  const [refData, setRefData] = useState<UserReferenceData>({
    image: null,
    mandatoryText: "",
    guideNotes: ""
  });

  // Target Image State (The "Testing" part)
  const [testImage, setTestImage] = useState<string | null>(null);

  const fileRefInput = useRef<HTMLInputElement>(null);
  const fileTestInput = useRef<HTMLInputElement>(null);

  const handleRefImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setRefData(prev => ({ ...prev, image: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleTestImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setTestImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!testImage) {
      setError("กรุณาอัปโหลดรูปภาพที่ต้องการตรวจสอบ");
      return;
    }
    setIsProcessing(true);
    setError(null);
    try {
      const analysis = await analyzeDocument(testImage, refData);
      setResult(analysis);
      setCurrentStep(2);
    } catch (err: any) {
      setError(err.message || "เกิดข้อผิดพลาดในการตรวจสอบ");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setResult(null);
    setTestImage(null);
    setCurrentStep(1);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-['Sarabun'] text-slate-900">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 py-4 px-6 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-indigo-200 shadow-lg">
              <i className="fas fa-microchip text-lg"></i>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">AI Doc Auditor</h1>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Verification System</p>
            </div>
          </div>
          {currentStep === 2 && (
            <button onClick={reset} className="text-sm font-bold text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-lg transition-all">
              <i className="fas fa-plus mr-2"></i> ตรวจสอบใหม่
            </button>
          )}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-4 md:p-8">
        {currentStep === 1 ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* SECTION 1: REFERENCE / TEACHING */}
              <div className="space-y-6">
                <div className="bg-indigo-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                    <i className="fas fa-graduation-cap text-8xl"></i>
                  </div>
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-3">
                    <i className="fas fa-brain text-amber-400"></i> สอน AI (Database Reference)
                  </h2>
                  
                  <div className="space-y-4">
                    <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
                      <p className="text-xs font-bold mb-3 uppercase tracking-wider text-indigo-200">รูปภาพอ้างอิงที่ถูกต้อง</p>
                      <div 
                        onClick={() => fileRefInput.current?.click()}
                        className={`h-40 rounded-xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center cursor-pointer hover:bg-white/5 transition-all overflow-hidden ${refData.image ? 'border-none' : ''}`}
                      >
                        {refData.image ? (
                          <img src={refData.image} className="w-full h-full object-cover" alt="Reference" />
                        ) : (
                          <>
                            <i className="fas fa-image text-3xl mb-2 text-white/40"></i>
                            <span className="text-xs text-white/60">อัปโหลดภาพต้นแบบ</span>
                          </>
                        )}
                      </div>
                      <input type="file" ref={fileRefInput} onChange={handleRefImageChange} className="hidden" accept="image/*" />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">ข้อความบังคับที่ต้องมี (Mandatory Text)</p>
                      <textarea 
                        className="w-full bg-white/10 border border-white/10 rounded-xl p-3 text-sm focus:ring-2 focus:ring-amber-400 outline-none h-24 placeholder:text-white/30"
                        placeholder="เช่น: อาศัยอำนาจตาม พรบ. ..., วันหมดอายุต้องอยู่ด้านบน ..."
                        value={refData.mandatoryText}
                        onChange={(e) => setRefData(prev => ({ ...prev, mandatoryText: e.target.value }))}
                      ></textarea>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">คำแนะนำเพิ่มเติม (Guide Notes)</p>
                      <input 
                        className="w-full bg-white/10 border border-white/10 rounded-xl p-3 text-sm focus:ring-2 focus:ring-amber-400 outline-none placeholder:text-white/30"
                        placeholder="เช่น: ตราประทับต้องเป็นสีน้ำเงินเท่านั้น"
                        value={refData.guideNotes}
                        onChange={(e) => setRefData(prev => ({ ...prev, guideNotes: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: TEST UPLOAD */}
              <div className="space-y-6">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-3">
                    <i className="fas fa-file-invoice text-indigo-600"></i> เอกสารที่ต้องการตรวจสอบ
                  </h2>
                  
                  <div 
                    onClick={() => !isProcessing && fileTestInput.current?.click()}
                    className={`h-64 rounded-3xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center cursor-pointer group ${
                      testImage ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
                    }`}
                  >
                    {testImage ? (
                      <div className="relative w-full h-full p-4">
                        <img src={testImage} className="w-full h-full object-contain rounded-xl" alt="Test Subject" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl">
                          <span className="text-white font-bold">เปลี่ยนรูปภาพ</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 text-2xl group-hover:scale-110 transition-transform mb-3">
                          <i className="fas fa-camera"></i>
                        </div>
                        <p className="font-bold text-slate-600">อัปโหลดรูปภาพที่ต้องการตรวจสอบ</p>
                        <p className="text-xs text-slate-400 mt-1">AI จะประเมินผลเทียบกับภาพต้นแบบของคุณ</p>
                      </>
                    )}
                    <input type="file" ref={fileTestInput} onChange={handleTestImageChange} className="hidden" accept="image/*" />
                  </div>

                  {error && (
                    <div className="mt-4 p-3 bg-rose-50 border border-rose-100 text-rose-600 text-xs rounded-xl flex items-center gap-2">
                      <i className="fas fa-exclamation-triangle"></i> {error}
                    </div>
                  )}

                  <button
                    onClick={handleAnalyze}
                    disabled={isProcessing || !testImage}
                    className={`w-full mt-8 py-4 rounded-2xl font-bold text-lg shadow-lg flex items-center justify-center gap-3 transition-all ${
                      isProcessing 
                        ? 'bg-slate-100 text-slate-400' 
                        : testImage ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-1' : 'bg-slate-50 text-slate-300'
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        กำลังวิเคราะห์ข้อมูล...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-shield-check"></i>
                        เริ่มประเมินผล
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>
          </div>
        ) : (
          /* RESULT PAGE */
          <div className="animate-in slide-in-from-right duration-500 max-w-4xl mx-auto">
            <div className={`rounded-[2.5rem] shadow-2xl border-t-[12px] overflow-hidden bg-white ${result?.isValid ? 'border-emerald-500' : 'border-rose-500'}`}>
              <div className="p-8 md:p-12">
                
                {/* Score & Verdict */}
                <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-12">
                  <div className="text-center md:text-left">
                    <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${result?.isValid ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {result?.isValid ? 'เอกสารผ่านการตรวจสอบ' : 'เอกสารไม่ถูกต้อง'}
                    </span>
                    <h2 className="text-3xl md:text-4xl font-black mt-3 text-slate-800 tracking-tight">
                      {result?.isValid ? 'ถูกต้องตามอ้างอิง' : 'พบจุดที่ผิดสังเกต'}
                    </h2>
                    <p className="text-slate-400 mt-2 font-medium">{result?.documentType}</p>
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">ความสอดคล้อง</p>
                      <p className={`text-5xl font-black ${result?.score! > 80 ? 'text-emerald-500' : result?.score! > 50 ? 'text-amber-500' : 'text-rose-500'}`}>
                        {result?.score}%
                      </p>
                    </div>
                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center text-3xl shadow-lg ${result?.isValid ? 'bg-emerald-500 text-white shadow-emerald-200' : 'bg-rose-500 text-white shadow-rose-200'}`}>
                      <i className={`fas ${result?.isValid ? 'fa-check-double' : 'fa-xmark'}`}></i>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                   <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                     <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <i className="fas fa-search-nodes text-indigo-500"></i> การวิเคราะห์เชิงภาพ
                     </h4>
                     <p className="text-sm text-slate-700 leading-relaxed font-medium italic">
                       "{result?.comparisonWithReference}"
                     </p>
                   </div>
                   <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                     <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                       <i className="fas fa-gavel text-amber-500"></i> ตรวจสอบข้อความบังคับ
                     </h4>
                     <p className="text-sm text-slate-700 leading-relaxed font-medium">
                       {result?.legalComplianceDetails}
                     </p>
                   </div>
                </div>

                <div className="space-y-4 mb-10">
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-clipboard-list text-indigo-500"></i> สรุปเหตุผลการประเมิน
                  </h4>
                  <div className="p-6 bg-indigo-50/50 rounded-3xl border border-indigo-100/50">
                    <p className="text-indigo-900 font-bold text-lg leading-relaxed">
                      {result?.reasoning}
                    </p>
                  </div>
                </div>

                {result?.discrepancies && result.discrepancies.length > 0 && (
                  <div className="p-6 bg-rose-50 rounded-3xl border border-rose-100">
                    <h4 className="text-sm font-bold text-rose-700 mb-3 flex items-center gap-2">
                      <i className="fas fa-circle-exclamation"></i> จุดที่ไม่สอดคล้องกับมาตรฐานของคุณ:
                    </h4>
                    <ul className="space-y-2">
                      {result.discrepancies.map((d, i) => (
                        <li key={i} className="text-sm text-rose-800 flex items-start gap-3">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-2 flex-shrink-0"></span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="py-12 text-center text-slate-400 text-xs">
        <p className="font-bold text-slate-300 mb-2">AI LEARN & AUDIT SYSTEM</p>
        <p>© 2024 Legal Document Verification AI.</p>
      </footer>
    </div>
  );
};

export default App;
