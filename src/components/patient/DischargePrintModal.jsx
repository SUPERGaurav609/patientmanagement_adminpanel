import React, { useRef, useState } from "react";
import {
  Printer,
  Download,
  X,
  FileText,
  Loader2,
} from "lucide-react";
import api from "../../services/api";
import reportService from "../../services/reportService";

export const DischargePrintModal = ({ patient, visits = [], isOpen, onClose }) => {
  const printAreaRef = useRef(null);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen || !patient) return null;

  const latestVisit = (visits && visits.length > 0) ? visits[0] : {};

  const personal = patient.personalDetails || {};
  const contact = patient.contactDetails || {};
  const hospital = patient.hospitalDetails || {};
  const doctor = patient.doctorDetails || {};
  const ward = patient.wardDetails || {};
  const admission = patient.admissionDetails || {};
  const diagnosis = patient.diagnosis || {};
  const treatment = patient.treatment || {};
  const followUp = patient.followUp || {};
  const medications = (patient.medications && patient.medications.length > 0)
    ? patient.medications
    : (latestVisit.medications || []);

  const crNumber = patient.crNo || "—";
  const ipNumber = patient.ipNo || hospital.ipNumber || hospital.hospitalNumber || "—";
  const isDischarged = (patient.status === "Discharged" || patient.statusOnDischarge === "Discharged");

  // Construct real residential address from database fields only
  const addressParts = [
    contact.address,
    contact.city,
    contact.state ? (contact.pincode ? `${contact.state} - ${contact.pincode}` : contact.state) : contact.pincode
  ].filter(Boolean);
  const fullAddress = addressParts.length > 0 ? addressParts.join(", ") : "—";

  const doaText = admission.admissionDate || (patient.createdAt ? new Date(patient.createdAt).toISOString().split("T")[0] : "—");
  const dodText = admission.dischargeDate || (isDischarged ? (patient.updatedAt ? new Date(patient.updatedAt).toISOString().split("T")[0] : "Discharged") : "Active Inpatient");

  const doctorInchargeText = doctor.doctorName
    ? (doctor.doctorName.startsWith("Dr.") ? doctor.doctorName : `Dr. ${doctor.doctorName}`)
    : "—";
  const deptNameText = doctor.departmentName || "Neurosurgery";
  const assistingDocText = doctor.assistingDoctor
    ? (doctor.assistingDoctor.startsWith("Dr.") ? doctor.assistingDoctor : `Dr. ${doctor.assistingDoctor}`)
    : "—";
  const wardBedText = ward.ward
    ? `${ward.ward}${ward.bedNumber ? ` / Bed: ${ward.bedNumber}` : ""}`
    : (ward.bedNumber ? `Bed: ${ward.bedNumber}` : "—");

  // STRICTLY DATABASE DATA ONLY - NO FAKE SYNTHETIC PLACEHOLDERS
  const finalDiagnosisText = diagnosis.diagnosisDetails || latestVisit.diagnosis || "—";
  const complaintsText = diagnosis.presentingComplaints || latestVisit.presentingComplaints || "—";
  const physicalFindingsText = diagnosis.physicalFindings || latestVisit.physicalFindings || "—";
  const investigationsText = patient.investigationDetails || latestVisit.investigations || latestVisit.investigation || "—";
  const treatmentText = treatment.treatmentDetails || latestVisit.treatmentDetails || "—";
  const opProcedureText = treatment.operationProcedureDetails || latestVisit.operationProcedureDetails || "—";
  const opFindingText = patient.opdFindings || latestVisit.opdFindings || "—";
  const courseText = patient.courseInHospital || latestVisit.courseInHospital || "—";

  const statusText = patient.statusOnDischarge || patient.status || latestVisit.statusOnDischarge || latestVisit.status || "Admitted";
  const commentsText = patient.doctorComments || latestVisit.doctorComments || "—";
  const dischargeRemarks = patient.dischargeRemarks || latestVisit.dischargeRemarks || latestVisit.advice || "";

  // Filter only real medicines with an actual non-empty name
  const validMedications = (medications || []).filter(
    (m) => m && m.medicine && m.medicine.trim() !== ""
  );

  const followUpDateText = followUp.date || latestVisit.followUpDate || latestVisit.followUp?.date || "";
  const followUpInstText = followUp.instructions || latestVisit.followUpInstructions || latestVisit.followUp?.instructions || "";
  const histoText = patient.histopathologyDetails || latestVisit.histopathologyDetails || "AWAITED";

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    try {
      setIsDownloading(true);
      const res = await api.get(`/reports/patients/${patient._id}/pdf?download=true`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Discharge_Summary_${(patient.crNo || "patient").replace(/[\/\\]/g, "_")}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 2000);
    } catch (err) {
      console.error("Download PDF error, falling back to direct URL:", err);
      window.open(reportService.getPatientPdfUrl(patient._id), "_blank");
    } finally {
      setIsDownloading(false);
    }
  };

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "http://localhost:5173";
  const dynamicPatientUrl = `${baseUrl}/patients/${patient._id}?cr=${encodeURIComponent(crNumber !== "—" ? crNumber : "")}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white">
      {/* Container holding Modal Controls & Printable A4 Sheet */}
      <div className="flex flex-col items-center w-full max-w-4xl max-h-[96vh] my-auto">
        
        {/* Top Control Bar (Screen only, hidden on print) */}
        <div className="w-full bg-slate-900 text-white rounded-t-2xl px-5 py-3.5 flex items-center justify-between shadow-xl print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                Discharge Dossier Preview (Single Page A4)
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/30 text-sky-300 border border-sky-400/40">
                  CR: {crNumber}
                </span>
                {ipNumber !== "—" && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/30 text-purple-300 border border-purple-400/40">
                    IP: {ipNumber}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-400">
                Pehle preview check karein, fir Print ya Download PDF karein
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
              title="Print directly to A4 Printer or Save as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Slip</span>
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
              title="Download Server-generated Single-Page PDF"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isDownloading ? "Downloading..." : "Download PDF"}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-1 cursor-pointer"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Preview Area on Screen */}
        <div className="w-full bg-slate-200/90 p-3 sm:p-6 rounded-b-2xl overflow-y-auto max-h-[82vh] flex justify-center print:p-0 print:m-0 print:bg-white print:max-h-none print:overflow-visible">
          
          {/* =========================================================================
              THE EXACT SINGLE-PAGE A4 DISCHARGE SUMMARY DOCUMENT
              Strictly engineered to fit on 1 Page A4 with @media print rules
          ========================================================================= */}
          <div
            id="discharge-summary-print-container"
            ref={printAreaRef}
            className="bg-white text-slate-900 shadow-2xl rounded-sm p-6 sm:p-7 w-full max-w-[210mm] min-h-[297mm] flex flex-col justify-between box-border border border-slate-300 print:border-none print:shadow-none print:p-0 print:w-full print:min-h-0 print:h-full text-[10px] leading-[1.3]"
          >
            {/* Inline Print Styles ensuring exact single-page containment */}
            <style>{`
              @media print {
                @page {
                  size: A4 portrait;
                  margin: 6mm 8mm;
                }
                html, body {
                  height: 100% !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  background: white !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                body * {
                  visibility: hidden !important;
                }
                #discharge-summary-print-container,
                #discharge-summary-print-container * {
                  visibility: visible !important;
                }
                #discharge-summary-print-container {
                  position: absolute !important;
                  top: 0 !important;
                  left: 0 !important;
                  right: 0 !important;
                  width: 100% !important;
                  height: auto !important;
                  max-height: 100vh !important;
                  padding: 4mm 6mm !important;
                  box-sizing: border-box !important;
                  background: white !important;
                  border: none !important;
                  box-shadow: none !important;
                }
              }
            `}</style>

            <div>
              {/* 1. DOCUMENT HEADER (CLEAN & DYNAMIC) */}
              <div className="text-center text-slate-900 border-b border-black pb-2 mb-2">
                <h1 className="text-base font-extrabold tracking-tight uppercase">Discharge Summary</h1>
                <h2 className="text-xs font-bold uppercase tracking-tight mt-0.5">
                  DEPARTMENT OF {deptNameText.toUpperCase()}
                </h2>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-800">
                  PATIENT RECORD MANAGEMENT SYSTEM
                </h3>
                <p className="text-[9px] font-bold uppercase tracking-wider mt-0.5 text-slate-700">
                  NOT FOR MEDICOLEGAL PURPOSE
                </p>
              </div>

              {/* 2. PATIENT DEMOGRAPHICS & ADMISSION GRID (ONLY REAL SCHEMA FIELDS) */}
              <div className="text-[9px] leading-tight text-slate-900 mb-2 border-b border-black pb-2">
                <div className="grid grid-cols-12 gap-x-3 gap-y-1">
                  {/* Row 1 */}
                  <div className="col-span-4 flex items-baseline gap-1">
                    <span className="font-bold">Patient Name:</span>
                    <span className="font-bold uppercase truncate">{personal.name || "—"}</span>
                  </div>
                  <div className="col-span-3 flex items-baseline gap-1">
                    <span className="font-bold">Age / Gender:</span>
                    <span>{personal.age ?? "—"} Yrs / {personal.gender || "—"}</span>
                  </div>
                  <div className="col-span-3 flex items-baseline gap-1">
                    <span className="font-bold">CR No.:</span>
                    <span className="font-mono font-bold">{crNumber}</span>
                  </div>
                  <div className="col-span-2 flex items-baseline gap-1">
                    <span className="font-bold">IP No.:</span>
                    <span className="font-mono">{ipNumber}</span>
                  </div>

                  {/* Row 2 */}
                  <div className="col-span-4 flex items-baseline gap-1">
                    <span className="font-bold">Father/Guardian:</span>
                    <span className="uppercase truncate">{personal.fatherGuardianName || "—"}</span>
                  </div>
                  <div className="col-span-3 flex items-baseline gap-1">
                    <span className="font-bold">Mobile No.:</span>
                    <span className="font-mono">{contact.mobile || "—"}</span>
                  </div>
                  <div className="col-span-5 flex items-baseline gap-1">
                    <span className="font-bold">Attending Doctor:</span>
                    <span className="uppercase truncate">{doctorInchargeText}</span>
                  </div>

                  {/* Row 3 */}
                  <div className="col-span-4 flex items-baseline gap-1">
                    <span className="font-bold">Ward / Bed:</span>
                    <span>{wardBedText}</span>
                  </div>
                  <div className="col-span-3 flex items-baseline gap-1">
                    <span className="font-bold">DOA:</span>
                    <span>{doaText}</span>
                  </div>
                  <div className="col-span-3 flex items-baseline gap-1">
                    <span className="font-bold">DOD:</span>
                    <span>{dodText}</span>
                  </div>
                  <div className="col-span-2 flex items-baseline gap-1">
                    <span className="font-bold">Status:</span>
                    <span className="uppercase font-semibold">{statusText}</span>
                  </div>

                  {/* Row 4: Full Address */}
                  <div className="col-span-12 flex items-baseline gap-1 pt-0.5">
                    <span className="font-bold shrink-0">Residential Address:</span>
                    <span className="truncate">{fullAddress}</span>
                  </div>
                </div>
              </div>

              {/* 3. TWO-COLUMN CLINICAL SECTION (REAL CLINICAL DATA ONLY) */}
              <div className="grid grid-cols-2 gap-x-4 border-b border-black pb-2 mb-2 text-[8.8px] leading-snug text-slate-900">
                {/* LEFT COLUMN: Diagnosis, Complaints, Physical Exam, Investigations */}
                <div className="space-y-2 border-r border-slate-300 pr-3">
                  {/* Final Diagnosis */}
                  <div>
                    <h4 className="font-bold underline uppercase text-[9px]">Final Diagnosis:</h4>
                    <p className="mt-0.5 whitespace-pre-line font-medium text-slate-950">
                      {finalDiagnosisText}
                    </p>
                  </div>

                  {/* Presenting Complaints */}
                  <div>
                    <h4 className="font-bold uppercase text-[9px]">Presenting Complaints:</h4>
                    <p className="mt-0.5 whitespace-pre-line text-slate-900">
                      {complaintsText}
                    </p>
                  </div>

                  {/* Physical Findings */}
                  <div>
                    <h4 className="font-bold uppercase text-[9px]">Physical Findings / Clinical Examination:</h4>
                    <p className="mt-0.5 whitespace-pre-line text-slate-900">
                      {physicalFindingsText}
                    </p>
                  </div>

                  {/* Investigations */}
                  <div>
                    <h4 className="font-bold uppercase text-[9px]">Investigations & Diagnostic Reports:</h4>
                    <p className="mt-0.5 whitespace-pre-line text-slate-900">
                      {investigationsText}
                    </p>
                  </div>
                </div>

                {/* RIGHT COLUMN: Treatment, Procedures, Findings, Course, Status, Comments */}
                <div className="space-y-2 pl-1">
                  {/* Treatment */}
                  <div>
                    <h4 className="font-bold uppercase text-[9px]">Treatment & Medical Management:</h4>
                    <p className="mt-0.5 whitespace-pre-line text-slate-900">
                      {treatmentText}
                    </p>
                  </div>

                  {/* Operation / Procedure Details */}
                  {opProcedureText !== "—" && (
                    <div>
                      <h4 className="font-bold uppercase text-[9px]">Operation / Procedure Details:</h4>
                      <p className="mt-0.5 whitespace-pre-line text-slate-900">
                        {opProcedureText}
                      </p>
                    </div>
                  )}

                  {/* OP Finding */}
                  <div>
                    <h4 className="font-bold uppercase text-[9px]">OPD / Operative Findings:</h4>
                    <p className="mt-0.5 whitespace-pre-line text-slate-900">
                      {opFindingText}
                    </p>
                  </div>

                  {/* Course in Hospital */}
                  <div>
                    <h4 className="font-bold uppercase text-[9px]">Course in Hospital:</h4>
                    <p className="mt-0.5 whitespace-pre-line text-slate-900">
                      {courseText}
                    </p>
                  </div>

                  {/* Condition / Status on Discharge */}
                  <div>
                    <h4 className="font-bold uppercase text-[9px]">Condition on Discharge:</h4>
                    <p className="mt-0.5 whitespace-pre-line text-slate-900">
                      {statusText}
                    </p>
                  </div>

                  {/* Doctor Comments */}
                  {commentsText !== "—" && (
                    <div>
                      <h4 className="font-bold uppercase text-[9px]">Doctor Comments:</h4>
                      <p className="mt-0.5 whitespace-pre-line text-slate-900">
                        {commentsText}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. PRESCRIBED MEDICATIONS & DISCHARGE ADVICE */}
              <div className="border-b border-black pb-2 mb-2 text-[8.8px] leading-tight text-slate-900">
                <h4 className="font-bold uppercase text-[9px] mb-1">Prescribed Discharge Medications & Advice:</h4>
                {validMedications && validMedications.length > 0 ? (
                  <div className="grid grid-cols-1 gap-0.5">
                    {validMedications.map((m, idx) => (
                      <div key={idx} className="flex items-baseline gap-1 text-[8.5px]">
                        <span className="font-bold">{idx + 1}.</span>
                        <span className="font-bold uppercase">{m.medicine}</span>
                        {m.dosage && <span className="text-slate-800 font-medium">({m.dosage})</span>}
                        {m.frequency && <span className="text-slate-700">— {m.frequency}</span>}
                        {m.duration && <span className="text-slate-700">— For {m.duration}</span>}
                        {m.instructions && <span className="text-slate-600 italic">[{m.instructions}]</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[8.5px] text-slate-700">
                    Take adequate rest. Follow routine dietary precautions and supportive therapy as advised.
                  </p>
                )}
                {dischargeRemarks && (
                  <div className="mt-1 text-[8.5px] text-slate-900">
                    <span className="font-bold">Discharge Remarks / Special Instructions: </span>
                    <span>{dischargeRemarks}</span>
                  </div>
                )}
              </div>

              {/* 5. FOLLOW-UP & HISTOPATHOLOGY */}
              <div className="grid grid-cols-2 gap-x-4 border-b border-black pb-2 mb-2 text-[8.8px] leading-tight text-slate-900">
                <div>
                  <h4 className="font-bold underline uppercase text-[9px]">Follow-Up & OPD Review:</h4>
                  <p className="mt-0.5">
                    <span className="font-semibold">Review Date: </span>
                    <span className="font-bold">{followUpDateText ? followUpDateText.toUpperCase() : "AS ADVISED BY CONSULTANT"}</span>
                  </p>
                  <p className="mt-0.5">
                    <span className="font-semibold">OPD Schedule: </span>
                    <span>{deptNameText.toUpperCase()} OPD (Between 09:00 AM to 12:00 PM)</span>
                  </p>
                  {followUpInstText && (
                    <p className="mt-0.5 text-slate-700">
                      <span className="font-semibold">Instructions: </span>
                      <span>{followUpInstText}</span>
                    </p>
                  )}
                </div>

                <div>
                  <h4 className="font-bold underline uppercase text-[9px]">Histopathology / Biopsy:</h4>
                  <p className="mt-0.5">
                    <span className="font-bold uppercase">{histoText}</span>
                  </p>
                </div>
              </div>

              {/* 6. SIGNATURES BLOCK */}
              <div className="grid grid-cols-2 gap-4 text-center text-[8.8px] pt-3 mb-2">
                <div>
                  <div className="border-t border-black pt-1 font-bold uppercase">
                    Signature of Treating Consultant / Incharge
                  </div>
                  <p className="text-[8px] text-slate-700 mt-0.5">{doctorInchargeText}</p>
                  <p className="text-[7.5px] text-slate-500">Department of {deptNameText}</p>
                </div>
                <div>
                  <div className="border-t border-black pt-1 font-bold uppercase">
                    Signature of Resident / Medical Officer
                  </div>
                  <p className="text-[8px] text-slate-700 mt-0.5">
                    {assistingDocText !== "—" ? assistingDocText : `Medical Officer, Dept. of ${deptNameText}`}
                  </p>
                  <p className="text-[7.5px] text-slate-500">Department of {deptNameText}</p>
                </div>
              </div>

              {/* 7. DISCLAIMER BOX */}
              <div className="border border-black p-1 text-center text-[7.5px] font-bold text-slate-900 uppercase tracking-tight mb-2">
                REIMBURSEMENT CLAIMS IF ANY SHOULD BE SUBMITTED FOR VERIFICATION WITH REQUIRED DOCUMENTS WITHIN 30 DAYS OF DISCHARGE OR THEY WILL NOT BE ENTERTAINED.
              </div>

              {/* 8. FOOTER WITH DYNAMIC BASE URL & DATE */}
              <div className="flex items-center justify-between text-[7.5px] text-slate-600 font-mono">
                <span className="truncate max-w-[75%]">
                  {dynamicPatientUrl}
                </span>
                <span>{new Date().toLocaleDateString("en-GB")}</span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default DischargePrintModal;
