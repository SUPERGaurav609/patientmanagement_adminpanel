import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Printer,
  Edit3,
  History,
  ArrowLeft,
  User,
  Phone,
  Building2,
  Stethoscope,
  Activity,
  Pill,
  Calendar,
  Microscope,
  FileText,
  FileImage,
  CheckCircle2,
  Loader2,
  Trash2,
  Upload,
  File,
  Plus,
  Search,
  Clock,
  ChevronRight,
  X,
  Eye,
  Filter,
  Save,
  BedDouble,
  ShieldCheck,
  HeartPulse,
  MapPin,
  Sparkles,
  AlertCircle
} from "lucide-react";
import { patientService } from "../services/patientService";
import { historyService } from "../services/historyService";
import { uploadService } from "../services/uploadService";
import reportService from "../services/reportService";
import { useToast } from "../hooks/useToast";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import Button, { actionBtnStyles } from "../components/ui/Button";
import { Breadcrumb } from "../components/ui/Breadcrumb";
import { getPatientStatus } from "../utils/helpers";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { Textarea } from "../components/ui/Textarea";
import { DatePicker } from "../components/ui/DatePicker";
import { FileUpload } from "../components/ui/FileUpload";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import {
  DISEASES_SUGGESTIONS,
  COMPLAINTS_SUGGESTIONS,
  PROCEDURES_SUGGESTIONS,
  DISCHARGE_REMARKS_SUGGESTIONS,
} from "../data/clinicalMasterData";
import DischargePrintModal from "../components/patient/DischargePrintModal";
import FilePreviewModal from "../components/patient/FilePreviewModal";

export const PatientProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const urlTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    urlTab && ["dossier", "timeline", "medications", "documents"].includes(urlTab) ? urlTab : "dossier"
  );

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["dossier", "timeline", "medications", "documents"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", newTab);
      return next;
    }, { replace: true });
  };
  const [loading, setLoading] = useState(true);
  const [patient, setPatient] = useState(null);
  const [showDischargeSlip, setShowDischargeSlip] = useState(false);
  const [visits, setVisits] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    patientService.getFilterOptions().then((res) => {
      if (res?.success && res?.data?.departments) {
        setDepartments(res.data.departments);
      }
    }).catch((err) => {
      console.error("Failed to load departments in PatientProfile:", err);
    });
  }, []);

  // Search & Filter within visits
  const [visitSearch, setVisitSearch] = useState("");
  const [visitTypeFilter, setVisitTypeFilter] = useState("All");

  // Document Category Filter & Delete & Preview
  const [docCategoryFilter, setDocCategoryFilter] = useState("All");
  const [deleteDocCandidate, setDeleteDocCandidate] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

  // Patient & Visit Delete states
  const [showDeletePatientModal, setShowDeletePatientModal] = useState(false);
  const [isDeletingPatient, setIsDeletingPatient] = useState(false);
  const [deleteVisitCandidate, setDeleteVisitCandidate] = useState(null);
  const [isDeletingVisit, setIsDeletingVisit] = useState(false);

  // Active Visit for Printable / Detail Modal
  const [selectedVisit, setSelectedVisit] = useState(null);

  // Add Visit Modal State & Initializer Helper
  const getInitialVisitForm = (pat) => ({
    visitDate: new Date().toISOString().split("T")[0],
    visitType: "OPD",
    doctorName: pat?.doctorDetails?.doctorName || "Dr. Vikramaditya Roy",
    departmentName: pat?.doctorDetails?.departmentName || "Neurosurgery",
    ward: pat?.wardDetails?.ward || "",
    bedNumber: pat?.wardDetails?.bedNumber || "",
    diagnosis: pat?.diagnosis?.diagnosisDetails || "",
    presentingComplaints: "",
    physicalFindings: "",
    investigations: "",
    treatmentDetails: "",
    operationProcedureDetails: "",
    opdFindings: "",
    courseInHospital: "",
    statusOnDischarge: pat?.statusOnDischarge || pat?.status || "Under Treatment",
    doctorComments: "",
    advice: "",
    medications: [
      { medicine: "", dosage: "", frequency: "Once Daily (OD)", duration: "", instructions: "" },
    ],
    followUpDate: "",
    followUpInstructions: "",
    histopathologyDetails: "",
  });

  const [showAddVisitModal, setShowAddVisitModal] = useState(false);
  const [isSubmittingVisit, setIsSubmittingVisit] = useState(false);
  const [visitForm, setVisitForm] = useState(getInitialVisitForm(null));

  const handleOpenAddVisitModal = () => {
    setVisitForm(getInitialVisitForm(patient));
    setShowAddVisitModal(true);
  };

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Fetch Patient Record
      const patRes = await patientService.getPatientById(id);
      if (patRes.success && patRes.data) {
        setPatient(patRes.data);
        const patId = patRes.data._id;

        // 2. Fetch History & Visits
        const histRes = await historyService.getPatientHistory(patId);
        if (histRes.success && histRes.data) {
          setVisits(histRes.data.visits || []);
        }

        // 3. Fetch Documents
        const docRes = await uploadService.getPatientDocuments(patId);
        if (docRes.success && docRes.data) {
          setDocuments(docRes.data);
        }
      }
    } catch (err) {
      console.error("Error loading patient profile data:", err);
      showToast("Failed to load patient record", "error");
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Open Single-Page A4 Discharge Dossier Preview Modal first
  const handlePrintDossier = () => {
    setSelectedVisit(null);
    setShowDischargeSlip(true);
  };

  const handlePrintFullReport = () => {
    handlePrintDossier();
  };

  const handlePrintVisitReport = (visit) => {
    setSelectedVisit(visit);
    setTimeout(() => window.print(), 100);
  };

  // Add Visit Handlers
  const handleAddMedicationRow = () => {
    setVisitForm((prev) => ({
      ...prev,
      medications: [
        ...prev.medications,
        { medicine: "", dosage: "", frequency: "", duration: "", instructions: "" },
      ],
    }));
  };

  const handleRemoveMedicationRow = (idx) => {
    setVisitForm((prev) => ({
      ...prev,
      medications: prev.medications.filter((_, i) => i !== idx),
    }));
  };

  const handleMedicationChange = (idx, field, value) => {
    setVisitForm((prev) => {
      const updated = [...prev.medications];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, medications: updated };
    });
  };

  const handleAddVisitSubmit = async (e) => {
    e.preventDefault();
    if (!visitForm.diagnosis && !visitForm.presentingComplaints) {
      showToast("Please enter a Diagnosis or Complaints", "error");
      return;
    }

    setIsSubmittingVisit(true);
    try {
      const cleanMedications = (visitForm.medications || []).filter(
        (m) => m && m.medicine && typeof m.medicine === "string" && m.medicine.trim() !== ""
      );

      const payload = {
        ...visitForm,
        visitDate: visitForm.visitDate || new Date().toISOString().split("T")[0],
        visitType: visitForm.visitType || "OPD",
        medications: cleanMedications,
        followUp: {
          date: visitForm.followUpDate,
          instructions: visitForm.followUpInstructions,
        },
        histopathology: {
          reportDetails: visitForm.histopathologyDetails,
        },
      };

      const res = await historyService.addVisit(patient._id, payload);
      if (res.success) {
        showToast(`Visit #${res.data?.visitNumber || ""} recorded successfully`, "success");
        setShowAddVisitModal(false);
        setVisitForm(getInitialVisitForm(patient));
        loadAllData();
      }
    } catch (err) {
      console.error("Add visit error:", err);
      const errMsg = err.response?.data?.message || err.message || "Failed to record new visit";
      showToast(errMsg, "error");
    } finally {
      setIsSubmittingVisit(false);
    }
  };

  // Document Handlers
  const handleCategoryFileUpload = async (files, category) => {
    if (!files || files.length === 0) return;
    try {
      for (const item of files) {
        const raw = item.rawFile || (item instanceof File ? item : null);
        if (raw) {
          await uploadService.uploadCategoryDocument(patient._id, raw, category);
        }
      }
      showToast("Clinical document uploaded successfully", "success");
      loadAllData();
    } catch (err) {
      console.error("Doc upload error:", err);
      showToast("Failed to upload document", "error");
    }
  };

  const handleConfirmDocDelete = async () => {
    if (!deleteDocCandidate) return;
    try {
      const res = await uploadService.deleteDocument(patient._id, deleteDocCandidate._id || deleteDocCandidate.filename);
      if (res.success) {
        showToast("Document deleted successfully", "success");
        setDeleteDocCandidate(null);
        loadAllData();
      }
    } catch (err) {
      console.error("Doc delete error:", err);
      showToast("Failed to delete document", "error");
    }
  };

  const handleDeletePatient = async () => {
    if (!patient) return;
    setIsDeletingPatient(true);
    try {
      const res = await patientService.deletePatient(patient._id);
      if (res.success) {
        showToast(`Patient ${patient.crNo} deleted successfully`, "success");
        setShowDeletePatientModal(false);
        navigate("/patients");
      }
    } catch (err) {
      console.error("Delete patient error:", err);
      showToast("Failed to delete patient record", "error");
    } finally {
      setIsDeletingPatient(false);
    }
  };

  const handleDeleteVisit = async () => {
    if (!deleteVisitCandidate || !patient) return;
    setIsDeletingVisit(true);
    try {
      const res = await historyService.deleteVisit(patient._id, deleteVisitCandidate._id);
      if (res.success) {
        showToast("Visit record deleted successfully", "success");
        setDeleteVisitCandidate(null);
        loadAllData();
      }
    } catch (err) {
      console.error("Delete visit error:", err);
      const errMsg = err.response?.data?.message || err.message || "Failed to delete visit record";
      showToast(errMsg, "error");
    } finally {
      setIsDeletingVisit(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-slate-500 gap-3">
        <Loader2 className="w-10 h-10 text-[#0a6cf0] animate-spin" />
        <p className="text-sm font-semibold">Loading Patient Medical Dossier...</p>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">Patient Record Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">The requested patient record could not be located in the database.</p>
        <Button onClick={() => navigate("/patients")} className="mt-4">
          Back to Directory
        </Button>
      </div>
    );
  }

  // Bind all 25 fields with safe fallbacks
  const personal = patient.personalDetails || {};
  const contact = patient.contactDetails || {};
  const hospital = patient.hospitalDetails || {};
  const wardDetails = patient.wardDetails || {};
  const doctorDetails = patient.doctorDetails || {};
  const admission = patient.admissionDetails || {};
  const diagnosis = patient.diagnosis || {};
  const treatment = patient.treatment || {};
  const followUp = patient.followUp || {};
  const statusVal = getPatientStatus(patient);
  const medicationsList = patient.medications && patient.medications.length > 0
    ? patient.medications
    : (visits[0]?.medications || []);

  const latestVisit = visits[0] || {};
  const isDischarged = (patient.status === "Discharged" || patient.statusOnDischarge === "Discharged");
  const rawAddress = contact.address || "";
  const addressParts = [
    contact.address,
    contact.city,
    contact.state ? (contact.pincode ? `${contact.state} - ${contact.pincode}` : contact.state) : contact.pincode
  ].filter(Boolean);
  const fullAddress = addressParts.length > 0 ? addressParts.join(", ") : "—";
  const addressText = fullAddress;

  const doaText = admission.admissionDate || (patient.createdAt ? new Date(patient.createdAt).toISOString().split("T")[0] : "—");
  const dodText = admission.dischargeDate || (isDischarged ? (patient.updatedAt ? new Date(patient.updatedAt).toISOString().split("T")[0] : "Discharged") : (patient.status || "Active Inpatient"));

  const doctorInchargeText = doctorDetails.doctorName ? `Dr. ${doctorDetails.doctorName}` : "Attending Consultant";
  const deptNameText = doctorDetails.departmentName || "Neurosurgery";
  const assistingDocText = doctorDetails.assistingDoctor ? `Dr. ${doctorDetails.assistingDoctor}` : (doctorDetails.doctorName ? `Dr. ${doctorDetails.doctorName}` : "Resident Incharge");

  let doo1Text = treatment.operationDate || latestVisit.operationDate || "";
  if (!doo1Text && treatment.operationProcedureDetails) {
    const match = treatment.operationProcedureDetails.match(/\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}\b/);
    if (match) doo1Text = match[0];
  }
  if (!doo1Text) doo1Text = "—";

  const finalDiagnosisText = diagnosis.diagnosisDetails || latestVisit.diagnosis || "Under clinical evaluation";
  const complaintsText = diagnosis.presentingComplaints || latestVisit.presentingComplaints || "Admitted for clinical evaluation and observation.";
  const physicalFindingsText = diagnosis.physicalFindings || latestVisit.physicalFindings || "Vitals within normal limits, neurological parameters stable.";
  const investigationsText = patient.investigationDetails || latestVisit.investigations || latestVisit.investigation || patient.histopathologyDetails || "Routine baseline investigations conducted.";
  const treatmentText = treatment.operationProcedureDetails || treatment.treatmentDetails || latestVisit.operationProcedureDetails || latestVisit.treatmentDetails || "Conservative inpatient medical management.";
  const opFindingText = patient.opdFindings || latestVisit.opdFindings || "Non-operative / Clinical observations stable.";
  const courseText = patient.courseInHospital || latestVisit.courseInHospital || "Managed conservatively with clinical monitoring; vital signs remained stable throughout hospital stay.";

  const rawStatus = patient.statusOnDischarge || patient.status || latestVisit.statusOnDischarge || latestVisit.status || "Admitted";
  let printStatusText = rawStatus;
  if (rawStatus === "Admitted") {
    printStatusText = "Active Inpatient - Under clinical observation";
  } else if (rawStatus === "Discharged") {
    printStatusText = "Discharged - Stable condition, orally accepting, self voiding";
  } else if (rawStatus === "Under Treatment") {
    printStatusText = "Under Treatment - Stable progression";
  }

  const commentsText = patient.doctorComments || latestVisit.doctorComments || "To attend outpatient OPD consultation as scheduled.";
  const followUpDateText = followUp.date || latestVisit.followUpDate || latestVisit.followUp?.date || "";
  const followUpInstText = followUp.instructions || latestVisit.followUpInstructions || latestVisit.followUp?.instructions || "Report to OPD for review with all investigation reports.";
  const histoText = patient.histopathologyDetails || latestVisit.histopathologyDetails || "Awaited";

  // Filtered Visits
  const filteredVisits = visits.filter((v) => {
    const matchesType = visitTypeFilter === "All" || v.visitType === visitTypeFilter;
    const term = visitSearch.toLowerCase();
    const matchesSearch =
      !visitSearch ||
      (v.diagnosis && v.diagnosis.toLowerCase().includes(term)) ||
      (v.doctorName && v.doctorName.toLowerCase().includes(term)) ||
      (v.treatmentDetails && v.treatmentDetails.toLowerCase().includes(term));
    return matchesType && matchesSearch;
  });

  // Filtered Documents
  const filteredDocs = documents.filter(
    (d) => docCategoryFilter === "All" || d.category === docCategoryFilter
  );

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      <div className="print:hidden">
        <Breadcrumb items={[{ label: "Patients", path: "/patients" }, { label: personal.name || "Patient Profile" }]} />
      </div>

      {/* =========================================================================
          PRINT-ONLY OFFICIAL DISCHARGE SUMMARY (STRICTLY 1-PAGE A4 MATCHING IMAGE 2)
      ========================================================================= */}
      <div className="hidden print:block text-slate-900 bg-white p-0 m-0 w-full text-[9px] leading-[1.25]">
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
          }
        `}</style>

        {/* 1. DOCUMENT HEADER */}
        <div className="text-center border-b border-black pb-1.5 mb-1.5">
          <h1 className="text-sm font-extrabold uppercase tracking-tight">Discharge Summary</h1>
          <h2 className="text-xs font-bold uppercase tracking-tight mt-0.5">
            DEPARTMENT OF {deptNameText.toUpperCase()}
          </h2>
          <h3 className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-800">
            PATIENT RECORD MANAGEMENT SYSTEM
          </h3>
          <p className="text-[8.5px] font-bold uppercase tracking-wider mt-0.5 text-slate-700">
            NOT FOR MEDICOLEGAL PURPOSE
          </p>
        </div>

        {/* 2. PATIENT DEMOGRAPHICS & ADMISSION GRID (ONLY REAL DATABASE FIELDS) */}
        <div className="text-[8.5px] leading-tight mb-1.5 border-b border-black pb-1.5">
          <div className="grid grid-cols-12 gap-x-2 gap-y-0.5">
            {/* Row 1 */}
            <div className="col-span-4 flex items-baseline gap-1">
              <span className="font-bold">Patient Name:</span>
              <span className="font-bold uppercase truncate">{personal.name ? personal.name.toUpperCase() : "—"}</span>
            </div>
            <div className="col-span-3 flex items-baseline gap-1">
              <span className="font-bold">Age / Gender:</span>
              <span>{personal.age ?? "—"} Yrs / {personal.gender || "—"}</span>
            </div>
            <div className="col-span-3 flex items-baseline gap-1">
              <span className="font-bold">CR No.:</span>
              <span className="font-mono font-bold">{patient.crNo || "—"}</span>
            </div>
            <div className="col-span-2 flex items-baseline gap-1">
              <span className="font-bold">IP No.:</span>
              <span className="font-mono">{patient.ipNo || hospital.ipNumber || hospital.hospitalNumber || "—"}</span>
            </div>

            {/* Row 2 */}
            <div className="col-span-4 flex items-baseline gap-1">
              <span className="font-bold">Father/Guardian:</span>
              <span className="uppercase truncate">{personal.fatherGuardianName ? personal.fatherGuardianName.toUpperCase() : "—"}</span>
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
              <span>{wardDetails.ward || "—"}{wardDetails.bedNumber ? ` / Bed: ${wardDetails.bedNumber}` : ""}</span>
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
              <span className="uppercase font-semibold">{printStatusText}</span>
            </div>

            {/* Row 4: Full Address */}
            <div className="col-span-12 flex items-baseline gap-1 pt-0.5">
              <span className="font-bold shrink-0">Residential Address:</span>
              <span className="truncate">{fullAddress}</span>
            </div>
          </div>
        </div>

        {/* 3. TWO-COLUMN CLINICAL SECTION */}
        <div className="grid grid-cols-2 gap-x-3 border-b border-black pb-1.5 mb-1.5 text-[8.2px] leading-tight">
          {/* LEFT COLUMN: Diagnosis, Complaints, Physical Exam, Investigations */}
          <div className="space-y-1.5 border-r border-slate-300 pr-2">
            <div>
              <h4 className="font-bold underline uppercase text-[8.5px]">Final Diagnosis:</h4>
              <p className="mt-0.5 whitespace-pre-line font-medium">
                {finalDiagnosisText}
              </p>
            </div>

            <div>
              <h4 className="font-bold uppercase text-[8.5px]">Presenting Complaints:</h4>
              <p className="mt-0.5 whitespace-pre-line">
                {complaintsText}
              </p>
            </div>

            <div>
              <h4 className="font-bold uppercase text-[8.5px]">Physical Findings / Clinical Examination:</h4>
              <p className="mt-0.5 whitespace-pre-line">
                {physicalFindingsText}
              </p>
            </div>

            <div>
              <h4 className="font-bold uppercase text-[8.5px]">Investigations & Diagnostic Reports:</h4>
              <p className="mt-0.5 whitespace-pre-line">
                {investigationsText}
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Treatment, Procedures, Findings, Course, Status, Comments */}
          <div className="space-y-1.5 pl-1">
            <div>
              <h4 className="font-bold uppercase text-[8.5px]">Treatment & Medical Management:</h4>
              <p className="mt-0.5 whitespace-pre-line">
                {treatmentText}
              </p>
            </div>

            {treatment.operationProcedureDetails && (
              <div>
                <h4 className="font-bold uppercase text-[8.5px]">Operation / Procedure Details:</h4>
                <p className="mt-0.5 whitespace-pre-line">
                  {treatment.operationProcedureDetails}
                </p>
              </div>
            )}

            <div>
              <h4 className="font-bold uppercase text-[8.5px]">OPD / Operative Findings:</h4>
              <p className="mt-0.5 whitespace-pre-line">
                {opFindingText}
              </p>
            </div>

            <div>
              <h4 className="font-bold uppercase text-[8.5px]">Course in Hospital:</h4>
              <p className="mt-0.5 whitespace-pre-line">
                {courseText}
              </p>
            </div>

            <div>
              <h4 className="font-bold uppercase text-[8.5px]">Condition on Discharge:</h4>
              <p className="mt-0.5 whitespace-pre-line">
                {printStatusText}
              </p>
            </div>

            {commentsText !== "—" && (
              <div>
                <h4 className="font-bold uppercase text-[8.5px]">Doctor Comments:</h4>
                <p className="mt-0.5 whitespace-pre-line">
                  {commentsText}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 4. PRESCRIBED DISCHARGE MEDICATIONS & ADVICE */}
        <div className="border-b border-black pb-1.5 mb-1.5 text-[8.2px] leading-tight">
          <h4 className="font-bold uppercase text-[8.5px] mb-0.5">Prescribed Discharge Medications & Advice:</h4>
          {medicationsList && medicationsList.length > 0 && medicationsList.some(m => m && m.medicine) ? (
            <div className="grid grid-cols-1 gap-0.5">
              {medicationsList.filter(m => m && m.medicine).map((m, idx) => (
                <div key={idx} className="flex items-baseline gap-1 text-[8px]">
                  <span className="font-bold">{idx + 1}.</span>
                  <span className="font-bold uppercase">{m.medicine}</span>
                  {m.dosage && <span>({m.dosage})</span>}
                  {m.frequency && <span>— {m.frequency}</span>}
                  {m.duration && <span>— For {m.duration}</span>}
                  {m.instructions && <span className="italic">[{m.instructions}]</span>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[8px] text-slate-700">
              Take adequate rest. Follow routine dietary precautions and supportive therapy as advised.
            </p>
          )}
          {patient.dischargeRemarks && (
            <div className="mt-0.5 text-[8px]">
              <span className="font-bold">Discharge Remarks / Special Instructions: </span>
              <span>{patient.dischargeRemarks}</span>
            </div>
          )}
        </div>

        {/* 5. FOLLOW-UP & HISTOPATHOLOGY */}
        <div className="grid grid-cols-2 gap-x-3 text-[8px] leading-tight mb-1.5 border-b border-black pb-1.5">
          <div>
            <h4 className="font-bold underline uppercase text-[8.5px]">Follow-Up & OPD Review:</h4>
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
            <h4 className="font-bold underline uppercase text-[8.5px]">Histopathology / Biopsy:</h4>
            <p className="mt-0.5">
              <span className="font-bold uppercase">{histoText}</span>
            </p>
          </div>
        </div>

        {/* 6. SIGNATURES */}
        <div className="grid grid-cols-2 gap-4 text-center text-[8.5px] pt-2 mb-1.5">
          <div>
            <div className="border-t border-black pt-1 font-bold uppercase">
              Signature of Treating Consultant / Incharge
            </div>
            <p className="text-[7.5px] text-slate-600 mt-0.5">{doctorInchargeText}</p>
            <p className="text-[7px] text-slate-500">Department of {deptNameText}</p>
          </div>
          <div>
            <div className="border-t border-black pt-1 font-bold uppercase">
              Signature of Resident / Medical Officer
            </div>
            <p className="text-[7.5px] text-slate-600 mt-0.5">{assistingDocText}, {deptNameText}</p>
            <p className="text-[7px] text-slate-500">Department of {deptNameText}</p>
          </div>
        </div>

        {/* 7. DISCLAIMER BOX */}
        <div className="border border-black p-1 text-center text-[7px] font-bold uppercase tracking-tight mb-1.5">
          REIMBURSEMENT CLAIMS IF ANY SHOULD BE SUBMITTED FOR VERIFICATION WITH REQUIRED DOCUMENTS WITHIN 30 DAYS OF DISCHARGE OR THEY WILL NOT BE ENTERTAINED.
        </div>

        {/* 8. FOOTER WITH DYNAMIC BASE URL & DATE */}
        <div className="flex items-center justify-between text-[7px] text-slate-600 font-mono">
          <span className="truncate max-w-[75%]">
            {typeof window !== "undefined"
              ? `${window.location.origin}/patients/${patient._id}?cr=${encodeURIComponent(patient.crNo || "")}`
              : `http://localhost:5173/patients/${patient._id}?cr=${encodeURIComponent(patient.crNo || "")}`}
          </span>
          <span>{new Date().toLocaleDateString("en-GB")}</span>
        </div>
      </div>

      {/* =========================================================================
          PATIENT HERO HEADER CARD (SCREEN ONLY)
      ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-[0_2px_14px_rgba(10,80,180,0.04)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 print:hidden">
        <div className="flex items-center gap-4 sm:gap-5 flex-1 overflow-hidden">
          {/* Avatar with Status Ring */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#0a6cf0] to-[#0095ff] text-white flex items-center justify-center font-black text-xl sm:text-2xl shrink-0 shadow-md shadow-blue-500/20 border-2 border-white">
            {personal.name ? personal.name.charAt(0).toUpperCase() : "P"}
          </div>

          <div className="flex flex-col gap-1 truncate">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                {personal.name}
              </h1>
              <Badge
                variant={
                  statusVal === "Admitted"
                    ? "danger"
                    : statusVal === "Discharged"
                      ? "success"
                      : statusVal === "Under Treatment"
                        ? "primary"
                        : "warning"
                }
                dot
              >
                {statusVal}
              </Badge>
            </div>

            <p className="text-xs sm:text-sm text-slate-500 font-medium truncate">
              <span>{personal.age} Yrs • {personal.gender}</span>
              {personal.fatherGuardianName && <span> • S/O: {personal.fatherGuardianName}</span>}
              <span> • Mobile: <strong className="font-mono text-slate-700">{contact.mobile}</strong></span>
            </p>

            {/* Micro badges row */}
            <div className="flex items-center gap-3 mt-1 text-xs text-slate-600 font-mono flex-wrap">
              <span className="px-2.5 py-0.5 rounded-lg bg-[#e8f2fe] text-[#0a6cf0] font-bold border border-blue-200/60">
                CR: {patient.crNo}
              </span>
              {(patient.ipNo || hospital.ipNumber) && (
                <span className="px-2.5 py-0.5 rounded-lg bg-purple-50 text-purple-700 font-bold border border-purple-200/60">
                  IP: {patient.ipNo || hospital.ipNumber}
                </span>
              )}
              <span>Ward: <strong>{wardDetails.ward || "General Ward"}</strong> ({wardDetails.bedNumber || "Unassigned"})</span>
              <span>•</span>
              <span>Doctor: <strong className="text-slate-800">{doctorDetails.doctorName || "Dr. Assigned"}</strong></span>
            </div>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end print:hidden">
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate("/patients")}
            className="cursor-pointer"
          >
            Back
          </Button>

          <button
            onClick={() => setShowDischargeSlip(true)}
            className="h-8 px-3 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
            title="Single Page A4 Discharge Summary & Print"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Discharge Slip</span>
          </button>

          <Button
            variant="view"
            size="sm"
            icon={Plus}
            onClick={handleOpenAddVisitModal}
            className="cursor-pointer"
          >
            Record Visit
          </Button>

          <Link to={`/patients/${patient._id}/edit`}>
            <Button
              variant="edit"
              size="sm"
              icon={Edit3}
              className="cursor-pointer"
            >
              Edit Record
            </Button>
          </Link>

          <Button
            variant="print"
            size="sm"
            icon={Printer}
            onClick={() => setShowDischargeSlip(true)}
            className="cursor-pointer"
            title="Preview & Print Single-Page Discharge Dossier"
          >
            Print Dossier
          </Button>

          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            onClick={() => setShowDeletePatientModal(true)}
            className="cursor-pointer bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
          >
            Delete Record
          </Button>
        </div>
      </div>

      {/* =========================================================================
          INTERACTIVE NAVIGATION TAB BAR
      ========================================================================= */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto print:hidden">
        {[
          { id: "dossier", label: "Clinical Dossier", icon: Activity },
          { id: "timeline", label: `Visit Timeline (${visits.length})`, icon: History },
          { id: "medications", label: `Medication Regimen (${medicationsList.length})`, icon: Pill },
          { id: "documents", label: `Scans & Files (${documents.length})`, icon: FileImage },
        ].map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${isActive
                  ? "bg-gradient-to-r from-[#0a6cf0] to-[#0095ff] text-white shadow-md shadow-blue-500/20"
                  : "bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50"
                }`}
            >
              <IconComp className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          TAB 1: COMPREHENSIVE CLINICAL DOSSIER (ALL 25 PROPOSAL FIELDS)
      ========================================================================= */}
      {(activeTab === "dossier" || typeof window === "undefined") && (
        <div className="flex flex-col gap-6 print:hidden">

          {/* ROW 1: PERSONAL & CONTACT + HOSPITAL ALLOCATION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 1: Patient Identity & Contact (Proposal Points 2, 3, 5, 6) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0a6cf0] flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Patient Personal Details & Contact</h2>
                  <p className="text-[11px] text-slate-500">Demographic parameters & residential address</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Full Name</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">{personal.name || "N/A"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Father / Guardian</span>
                  <span className="font-semibold text-slate-900 mt-0.5 block">{personal.fatherGuardianName || "N/A"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Age & Gender</span>
                  <span className="font-semibold text-slate-900 mt-0.5 block">{personal.age} Yrs / {personal.gender}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Date of Birth</span>
                  <span className="font-mono text-slate-700 mt-0.5 block">{personal.dob || "Not recorded"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Mobile Number</span>
                  <span className="font-mono font-bold text-[#0a6cf0] mt-0.5 block">{contact.mobile || "N/A"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</span>
                  <span className="text-slate-700 mt-0.5 block truncate">{contact.email || "N/A"}</span>
                </div>
                <div className="col-span-2 sm:col-span-3 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Residential Address</span>
                  <span className="text-slate-800 mt-0.5 block">
                    {contact.address || "Address not recorded"}, {contact.city || "Lucknow"}, {contact.state || "Uttar Pradesh"} - {contact.pincode || "226001"}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Hospital Tracking & Allocation (Proposal Points 4, 7, 8, 9, 10, 11) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Hospital Details & Ward Allocation</h2>
                  <p className="text-[11px] text-slate-500">Treating team, admission dates & status</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Central Reg (CR) No.</span>
                  <span className="font-mono font-bold text-[#0a6cf0] mt-0.5 block">{patient.crNo}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Inpatient (IP) No.</span>
                  <span className="font-mono font-bold text-purple-700 mt-0.5 block">{patient.ipNo || hospital.ipNumber || hospital.hospitalNumber || "N/A"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Patient File No.</span>
                  <span className="font-mono text-slate-800 mt-0.5 block">{hospital.patientNumber || hospital.hospitalNumber || "N/A"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Assigned Ward</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">{wardDetails.ward || "General Ward"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Bed Number</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">{wardDetails.bedNumber || "Not allocated"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Patient Status</span>
                  <Badge variant={statusVal === "Admitted" ? "danger" : statusVal === "Discharged" ? "success" : "primary"}>
                    {statusVal}
                  </Badge>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Attending Doctor</span>
                  <span className="font-bold text-[#0a6cf0] mt-0.5 block">{doctorDetails.doctorName || "Dr. Assigned"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Department</span>
                  <span className="font-semibold text-slate-900 mt-0.5 block">{doctorDetails.departmentName || "General"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Date of Admission</span>
                  <span className="font-mono text-emerald-700 font-bold mt-0.5 block">{admission.admissionDate || "N/A"}</span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Date of Discharge</span>
                  <span className="font-mono text-slate-700 mt-0.5 block">{admission.dischargeDate || "Active Inpatient"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 2: CLINICAL DIAGNOSIS, COMPLAINTS & PHYSICAL FINDINGS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Card 3: Diagnosis Details (Proposal Point 12) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <HeartPulse className="w-4 h-4 text-rose-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Diagnosis Details</h3>
              </div>
              <p className="text-xs font-bold text-slate-900 leading-relaxed bg-rose-50/50 p-3 rounded-xl border border-rose-100">
                {diagnosis.diagnosisDetails || "Clinical diagnosis under ongoing evaluation."}
              </p>
            </div>

            {/* Card 4: Presenting Complaints (Proposal Point 13) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Presenting Complaints</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-amber-50/40 p-3 rounded-xl border border-amber-100">
                {diagnosis.presentingComplaints || "No acute presenting complaints recorded."}
              </p>
            </div>

            {/* Card 5: Physical Findings & Vitals (Proposal Point 14) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Activity className="w-4 h-4 text-[#0a6cf0]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Physical Findings & Vitals</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-[#f0f6fe] p-3 rounded-xl border border-blue-100">
                {diagnosis.physicalFindings || "General examination and vital parameters stable."}
              </p>
            </div>
          </div>

          {/* ROW 3: OPD FINDINGS, INVESTIGATIONS & COURSE IN HOSPITAL */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Card 6: OPD Consultation Findings (Proposal Point 19) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Stethoscope className="w-4 h-4 text-teal-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">OPD Findings</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-teal-50/40 p-3 rounded-xl border border-teal-100">
                {patient.opdFindings || "Consultation chamber observations documented during outpatient review."}
              </p>
            </div>

            {/* Card 7: Diagnostic Investigation Details (Proposal Point 15) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <FileText className="w-4 h-4 text-cyan-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Investigation Details</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-cyan-50/40 p-3 rounded-xl border border-cyan-100">
                {patient.investigationDetails || "Routine pathology, radiology and ECG reports logged in patient record."}
              </p>
            </div>

            {/* Card 8: Course in Hospital (Proposal Point 20) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <BedDouble className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Course in Hospital</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-indigo-50/40 p-3 rounded-xl border border-indigo-100">
                {patient.courseInHospital || "Inpatient stay monitored without clinical adverse events."}
              </p>
            </div>
          </div>

          {/* ROW 4: TREATMENT DETAILS & OPERATION / SURGICAL PROCEDURES */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 9: Treatment Details (Proposal Point 16) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <HeartPulse className="w-4 h-4 text-[#0a6cf0]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Treatment Details</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                {treatment.treatmentDetails || "Medical conservative drug therapy and symptomatic protocols implemented."}
              </p>
            </div>

            {/* Card 10: Operation / Procedure Details (Proposal Point 17) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col gap-3">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Activity className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Operation / Procedure Details</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                {treatment.operationProcedureDetails || "No surgical or major interventional procedures recorded for this episode."}
              </p>
            </div>
          </div>

          {/* ROW 5: ADVICE & MEDICATION DETAILS (PROPOSAL POINT 23) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Advice & Medication Details</h2>
                  <p className="text-[11px] text-slate-500">Prescribed pharmaceuticals, dosage, frequency & instructions</p>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                {medicationsList.length} Medicine(s) Prescribed
              </span>
            </div>

            {medicationsList.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center italic">No medications prescribed for this record.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f0f6fe] border-b border-blue-100 text-slate-600 font-bold uppercase">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Medicine Name</th>
                      <th className="p-3">Dosage</th>
                      <th className="p-3">Frequency</th>
                      <th className="p-3">Duration</th>
                      <th className="p-3">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {medicationsList.map((med, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/40">
                        <td className="p-3 font-mono font-bold text-slate-400">{idx + 1}</td>
                        <td className="p-3 font-bold text-slate-900">{med.medicine || "--"}</td>
                        <td className="p-3 font-semibold text-[#0a6cf0]">{med.dosage || "--"}</td>
                        <td className="p-3">{med.frequency || "Once Daily"}</td>
                        <td className="p-3">{med.duration || "--"}</td>
                        <td className="p-3 text-slate-600">{med.instructions || "After food"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ROW 6: HISTOPATHOLOGY, DOCTOR COMMENTS & FOLLOW-UP */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Card 12: Doctor's Comments (Proposal Point 22) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Stethoscope className="w-4 h-4 text-purple-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Doctor's Comments</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-purple-50/40 p-3 rounded-xl border border-purple-100">
                {patient.doctorComments || "Patient clinically stable. Advised compliance with therapy and lifestyle modifications."}
              </p>
            </div>

            {/* Card 13: Histopathology Details (Proposal Point 25) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Microscope className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Histopathology Details</h3>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed bg-amber-50/40 p-3 rounded-xl border border-amber-100">
                {patient.histopathologyDetails || "No tissue biopsy specimen submitted or pending laboratory evaluation."}
              </p>
            </div>

            {/* Card 14: Follow-up Details (Proposal Point 24) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Clock className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Follow-up Details</h3>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/40 border border-emerald-100 flex flex-col gap-1.5 text-xs">
                <div>
                  <span className="font-bold text-slate-500 block">Next Review Date:</span>
                  <span className="font-mono font-bold text-emerald-800 text-sm">
                    {followUp.date || "Review as needed / SOS"}
                  </span>
                </div>
                {followUp.instructions && (
                  <p className="text-slate-700 mt-1">
                    <strong>Instructions:</strong> {followUp.instructions}
                  </p>
                )}
                {followUp.notes && (
                  <p className="text-slate-600">
                    <strong>Notes:</strong> {followUp.notes}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* ROW 7: UPLOAD IMAGES & SCANS PREVIEW (PROPOSAL POINT 18) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <FileImage className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Uploaded Medical Images & Scans</h2>
                  <p className="text-[11px] text-slate-500">Radiology X-Rays, Angiograms, Ultrasound Scans & PDFs</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                icon={Upload}
                onClick={() => handleTabChange("documents")}
                className="cursor-pointer text-xs"
              >
                Upload Scans
              </Button>
            </div>

            {documents.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200/80">
                <p className="text-xs text-slate-500">No medical scans or image files uploaded yet for this patient record.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {documents.slice(0, 6).map((doc) => {
                  const fileUrl = uploadService.getFileUrl(doc._id || doc.storedName);
                  const isPdf = doc.mimeType === "application/pdf" || doc.originalName?.endsWith(".pdf");

                  return (
                    <button
                      type="button"
                      key={doc._id}
                      onClick={() => setPreviewFile(doc)}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-sky-400 hover:shadow-xs transition-all flex flex-col items-center text-center gap-2 group cursor-pointer w-full text-left"
                      title={`Click to view ${doc.originalName}`}
                    >
                      {isPdf ? (
                        <div className="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                          <FileText className="w-5 h-5" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-sky-100 text-[#0a6cf0] flex items-center justify-center">
                          <FileImage className="w-5 h-5" />
                        </div>
                      )}
                      <span className="text-[11px] font-bold text-slate-800 truncate w-full group-hover:text-[#0a6cf0]">
                        {doc.originalName}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {(doc.size / 1024 / 1024).toFixed(1)} MB
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* SIGNATURE SECTION FOR PRINTABLE CASE SHEET */}
          <div className="hidden print:flex items-center justify-between pt-16 px-6 text-xs text-slate-800">
            <div className="text-center">
              <div className="w-48 border-b border-slate-400 mb-1" />
              <span className="font-bold">Attending Medical Officer</span>
            </div>
            <div className="text-center">
              <div className="w-48 border-b border-slate-400 mb-1" />
              <span className="font-bold">Senior Consultant / HOD</span>
            </div>
            <div className="text-center">
              <div className="w-48 border-b border-slate-400 mb-1" />
              <span className="font-bold">Hospital Medical Superintendent</span>
            </div>
          </div>

        </div>
      )}

      {/* =========================================================================
          TAB 2: VISITS TIMELINE & MEDICAL HISTORY (MODULE 7 INTEGRATION)
      ========================================================================= */}
      {activeTab === "timeline" && (
        <div className="flex flex-col gap-4 animate-fade-in print:hidden">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Input
                placeholder="Search visits (Diagnosis, Doctor, Treatment)..."
                value={visitSearch}
                onChange={(e) => setVisitSearch(e.target.value)}
                icon={Search}
                className="w-full sm:w-80"
              />
              <Select
                options={["All", "OPD", "IPD / Admission", "Follow-up", "Emergency", "Procedure"]}
                value={visitTypeFilter}
                onChange={(e) => setVisitTypeFilter(e.target.value)}
                className="w-40"
              />
            </div>
            <Button variant="primary" size="sm" icon={Plus} onClick={handleOpenAddVisitModal}>
              Record New Visit
            </Button>
          </div>

          {filteredVisits.length === 0 ? (
            <EmptyState
              icon={History}
              title="No Visits Recorded"
              description="No clinical visit records match your search query."
            />
          ) : (
            <div className="relative pl-6 sm:pl-8 border-l-2 border-blue-200 flex flex-col gap-6 my-2">
              {filteredVisits.map((v) => {
                const vDate = v.visitDate ? new Date(v.visitDate).toLocaleDateString("en-IN") : "N/A";
                return (
                  <div key={v._id} className="relative group">
                    <div className="absolute -left-[31px] sm:-left-[39px] top-2 w-6 h-6 rounded-full bg-white border-4 border-[#0a6cf0] flex items-center justify-center shadow-md">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#0a6cf0]" />
                    </div>

                    <Card className="hover:border-blue-300 transition-colors shadow-xs">
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#0a6cf0]">
                            <Calendar className="w-4 h-4 text-[#0a6cf0]" />
                            <span>{vDate}</span>
                            <span className="text-slate-400">•</span>
                            <span className="text-slate-900 font-sans font-bold">Visit #{v.visitNumber || 1} ({v.visitType})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={v.statusOnDischarge === "Discharged" ? "success" : "primary"}>
                              {v.statusOnDischarge || "Recorded"}
                            </Badge>
                            <Button
                              variant="print"
                              size="xs"
                              icon={Printer}
                              onClick={() => handlePrintVisitReport(v)}
                              title="Print Visit Report"
                            >
                              Print
                            </Button>
                            <Button
                              variant="delete"
                              size="xs"
                              icon={Trash2}
                              onClick={() => setDeleteVisitCandidate(v)}
                              title="Delete Visit Record"
                              className="cursor-pointer font-bold"
                            >
                              Delete
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <span className="text-slate-500 font-medium block">Doctor & Department</span>
                            <span className="font-bold text-slate-900">{v.doctorName || "Dr. Assigned"} ({v.departmentName || "General"})</span>
                          </div>
                          <div>
                            <span className="text-slate-500 font-medium block">Diagnosis</span>
                            <span className="font-bold text-sky-800">{v.diagnosis || "Under Evaluation"}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 font-medium block">Treatment / Procedure</span>
                            <span className="font-semibold text-slate-800">{v.treatmentDetails || v.operationProcedureDetails || "Conservative Management"}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 font-medium block">Clinical Advice / Notes</span>
                            <span className="text-slate-600">{v.advice || v.presentingComplaints || v.doctorComments || "Routine checkup."}</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 3: MEDICATIONS REGIMEN
      ========================================================================= */}
      {activeTab === "medications" && (
        <div className="print:hidden">
          <Card title="Active Medication Regimen (Rx Table)" subtitle="Consolidated pharmaceuticals and dosages prescribed to patient">
            {medicationsList.length === 0 ? (
              <EmptyState
                icon={Pill}
                title="No Medications on Record"
                description="No prescription drugs have been entered for this patient."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f0f6fe] border-b border-blue-100 text-slate-600 font-bold uppercase">
                    <tr>
                      <th className="p-3.5 whitespace-nowrap">#</th>
                      <th className="p-3.5 whitespace-nowrap">Medicine Name</th>
                      <th className="p-3.5 whitespace-nowrap">Dosage</th>
                      <th className="p-3.5 whitespace-nowrap">Frequency</th>
                      <th className="p-3.5 whitespace-nowrap">Duration</th>
                      <th className="p-3.5 whitespace-nowrap">Special Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {medicationsList.map((med, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/50">
                        <td className="p-3.5 font-mono font-bold text-slate-400 whitespace-nowrap">{idx + 1}</td>
                        <td className="p-3.5 font-bold text-slate-900 whitespace-nowrap">{med.medicine}</td>
                        <td className="p-3.5 font-semibold text-[#0a6cf0] whitespace-nowrap">{med.dosage}</td>
                        <td className="p-3.5 whitespace-nowrap">{med.frequency}</td>
                        <td className="p-3.5 whitespace-nowrap">{med.duration}</td>
                        <td className="p-3.5 text-slate-600 whitespace-nowrap">{med.instructions || "After meals"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* =========================================================================
          TAB 4: MEDICAL DOCUMENTS & SCANS
      ========================================================================= */}
      {activeTab === "documents" && (
        <div className="print:hidden">
          <Card title="Diagnostic Scans & Document Archive" subtitle="Radiology X-Rays, CT Scans, Pathology Reports & PDFs">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Filter Category:</span>
                {["All", "Patient Image", "Investigation", "Histopathology", "Other"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setDocCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${docCategoryFilter === cat
                        ? "bg-[#0a6cf0] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Document Upload Area */}
            <FileUpload
              label="Attach Clinical Files & Scans"
              onFilesChange={(files) => handleCategoryFileUpload(files, docCategoryFilter === "All" ? "Other" : docCategoryFilter)}
            />

            {/* Documents Grid */}
            {filteredDocs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No documents uploaded under this category.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDocs.map((doc) => {
                  const fileUrl = uploadService.getFileUrl(doc._id || doc.storedName);
                  const isPdf = doc.mimeType === "application/pdf" || doc.originalName?.endsWith(".pdf");

                  return (
                    <div
                      key={doc._id}
                      onClick={() => setPreviewFile(doc)}
                      className="p-3.5 bg-white border border-slate-200 rounded-2xl flex items-center justify-between shadow-xs hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer group"
                      title="Click to view file preview"
                    >
                      <div className="flex items-center gap-3 overflow-hidden min-w-0 pr-2">
                        {isPdf ? (
                          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-200 group-hover:scale-105 transition-transform">
                            <FileText className="w-5 h-5" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0a6cf0] flex items-center justify-center shrink-0 border border-sky-100 group-hover:scale-105 transition-transform">
                            <FileImage className="w-5 h-5" />
                          </div>
                        )}
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-900 truncate group-hover:text-[#0a6cf0] transition-colors">{doc.originalName}</p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-semibold text-[#0a6cf0]">{doc.category || "Other"}</span>
                            <span>•</span>
                            <span>{(doc.size / 1024 / 1024).toFixed(2)} MB</span>
                          </div>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1.5 p-1 bg-slate-50/90 rounded-xl border border-slate-200/70 shadow-2xs shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewFile(doc);
                          }}
                          className={actionBtnStyles.view}
                          title="View Document"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteDocCandidate(doc);
                          }}
                          className={actionBtnStyles.delete}
                          title="Delete File"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
        </div>
      )}

      {/* =========================================================================
          RECORD VISIT MODAL
      ========================================================================= */}
      {showAddVisitModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl flex flex-col gap-4 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0a6cf0] flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Record New Clinical Visit ({patient.crNo})</h3>
              </div>
              <button onClick={() => setShowAddVisitModal(false)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddVisitSubmit} className="flex flex-col gap-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DatePicker
                  label="Visit Date"
                  value={visitForm.visitDate}
                  onChange={(e) => setVisitForm({ ...visitForm, visitDate: e.target.value })}
                  required
                />
                <Select
                  label="Visit Type"
                  placeholder="Select Visit Type"
                  options={["OPD", "IPD / Admission", "Follow-up", "Emergency", "Procedure"]}
                  value={visitForm.visitType}
                  onChange={(e) => setVisitForm({ ...visitForm, visitType: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Treating Doctor"
                  placeholder="e.g. Dr. Vikramaditya Roy"
                  value={visitForm.doctorName}
                  onChange={(e) => setVisitForm({ ...visitForm, doctorName: e.target.value })}
                />
                <Select
                  label="Department"
                  placeholder="Select Department"
                  options={departments}
                  value={visitForm.departmentName}
                  onChange={(e) => setVisitForm({ ...visitForm, departmentName: e.target.value })}
                />
              </div>

              <Input
                label="Diagnosis Details"
                placeholder="e.g. Acute STEMI Myocardial Infarction"
                value={visitForm.diagnosis}
                onChange={(e) => setVisitForm({ ...visitForm, diagnosis: e.target.value })}
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Textarea
                  label="Presenting Complaints"
                  placeholder="e.g. Chest pain, breathlessness..."
                  value={visitForm.presentingComplaints}
                  onChange={(e) => setVisitForm({ ...visitForm, presentingComplaints: e.target.value })}
                />
                <Textarea
                  label="Physical Findings"
                  placeholder="e.g. Pulse 98 bpm, BP 140/90..."
                  value={visitForm.physicalFindings}
                  onChange={(e) => setVisitForm({ ...visitForm, physicalFindings: e.target.value })}
                />
              </div>

              <Textarea
                label="Treatment Details & Procedures"
                placeholder="e.g. Medications prescribed, angioplasty performed..."
                value={visitForm.treatmentDetails}
                onChange={(e) => setVisitForm({ ...visitForm, treatmentDetails: e.target.value })}
              />

              <Textarea
                label="Clinical Advice & Doctor Comments"
                placeholder="e.g. Low salt diet, daily walk..."
                value={visitForm.advice}
                onChange={(e) => setVisitForm({ ...visitForm, advice: e.target.value })}
              />

              {/* Dynamic Medications Rows */}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Prescribed Medications</span>
                  <Button type="button" variant="outline" size="sm" icon={Plus} onClick={handleAddMedicationRow}>
                    Add Medicine
                  </Button>
                </div>
                {visitForm.medications.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-4">
                      <Input
                        placeholder="Medicine"
                        value={row.medicine}
                        onChange={(e) => handleMedicationChange(idx, "medicine", e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        placeholder="Dosage"
                        value={row.dosage}
                        onChange={(e) => handleMedicationChange(idx, "dosage", e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        placeholder="Instructions"
                        value={row.instructions}
                        onChange={(e) => handleMedicationChange(idx, "instructions", e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveMedicationRow(idx)}
                        className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <Button type="button" variant="secondary" onClick={() => setShowAddVisitModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" icon={isSubmittingVisit ? Loader2 : Save} disabled={isSubmittingVisit}>
                  {isSubmittingVisit ? "Recording Visit..." : "Record Visit"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOCUMENT DELETE CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={!!deleteDocCandidate}
        onClose={() => setDeleteDocCandidate(null)}
        onConfirm={handleConfirmDocDelete}
        title="Remove Document"
        message={`Are you sure you want to remove this document (${deleteDocCandidate?.originalName})?`}
        confirmText="Delete Document"
        variant="danger"
      />

      {/* DELETE PATIENT CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={showDeletePatientModal}
        onClose={() => setShowDeletePatientModal(false)}
        onConfirm={handleDeletePatient}
        title="Delete Patient Record"
        message={`Are you sure you want to permanently delete patient ${patient?.crNo} (${personal?.name})? All visits, clinical observations, and attached documents will be permanently removed.`}
        confirmText={isDeletingPatient ? "Deleting..." : "Delete Record"}
        variant="danger"
        isLoading={isDeletingPatient}
      />

      {/* DELETE VISIT CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={!!deleteVisitCandidate}
        onClose={() => setDeleteVisitCandidate(null)}
        onConfirm={handleDeleteVisit}
        title="Delete Visit Episode"
        message={`Are you sure you want to delete Visit #${deleteVisitCandidate?.visitNumber} (${deleteVisitCandidate?.visitType}) recorded on ${new Date(deleteVisitCandidate?.visitDate || Date.now()).toLocaleDateString("en-IN")}?`}
        confirmText={isDeletingVisit ? "Deleting..." : "Delete Visit"}
        variant="danger"
        isLoading={isDeletingVisit}
      />

      {/* DEDICATED SINGLE-PAGE A4 DISCHARGE SLIP MODAL */}
      <DischargePrintModal
        isOpen={showDischargeSlip}
        onClose={() => setShowDischargeSlip(false)}
        patient={patient}
        visits={visits}
      />

      {/* FULL CLINICAL FILE PREVIEW MODAL */}
      <FilePreviewModal
        isOpen={!!previewFile}
        onClose={() => setPreviewFile(null)}
        file={previewFile}
      />
    </div>
  );
};

export default PatientProfile;
