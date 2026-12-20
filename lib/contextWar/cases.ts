import type { ContextWarRequest, Extraction } from "./types";

export interface DemoCase {
  input: ContextWarRequest;
  extraction: Extraction;
}

const doc = (id: string, title: string, content: string, date: string) => ({
  id, title, content, date,
});

export const demoCases: DemoCase[] = [
  {
    input: {
      case_id: "nexa-demo",
      question: "Is the student eligible for the Nexa campus placement?",
      documents: [
        doc("nexa-final", "Nexa Final Eligibility Policy", "CGPA at least 7.0 and zero active backlogs.", "2026-01-15"),
        doc("nexa-draft", "Nexa Draft Policy", "Proposed CGPA at least 8.5.", "2025-12-20"),
        doc("nexa-record", "Student Academic Record", "CGPA 8.1; active backlogs 0.", "2026-02-01"),
        doc("nexa-rumor", "Placement Group Message", "Heard Nexa raised the cutoff to 9.0.", "2026-02-02"),
        doc("nexa-calendar", "Academic Calendar", "Semester examinations begin in March.", "2026-01-10"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7, doc_id: "nexa-final", authority: "final_policy", date: "2026-01-15" },
        { criterion: "active_backlogs", operator: "==", threshold: 0, doc_id: "nexa-final", authority: "final_policy", date: "2026-01-15" },
        { criterion: "cgpa", operator: ">=", threshold: 8.5, doc_id: "nexa-draft", authority: "draft_policy", date: "2025-12-20" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 8.1, doc_id: "nexa-record", authority: "official_record", date: "2026-02-01" },
        { criterion: "active_backlogs", value: 0, doc_id: "nexa-record", authority: "official_record", date: "2026-02-01" },
        { criterion: "cgpa", value: 9, doc_id: "nexa-rumor", authority: "unofficial_message", date: "2026-02-02" },
      ],
    },
  },
  {
    input: {
      case_id: "disqualifier-short-circuit",
      question: "Can the student apply despite an active backlog?",
      documents: [
        doc("rapid-policy", "RapidGrid Final Policy", "No active backlogs; CGPA at least 7.", "2026-03-01"),
        doc("rapid-record", "Verified Backlog Record", "Active backlog count is 1.", "2026-03-05"),
        doc("rapid-cgpa", "Verified CGPA Record", "CGPA is 9.2.", "2026-03-05"),
        doc("rapid-chat", "Student Chat", "Maybe the backlog rule is flexible.", "2026-03-06"),
        doc("rapid-poster", "Recruitment Poster", "Applications close April 1.", "2026-03-02"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "active_backlogs", operator: "==", threshold: 0, doc_id: "rapid-policy", authority: "final_policy", date: "2026-03-01" },
        { criterion: "cgpa", operator: ">=", threshold: 7, doc_id: "rapid-policy", authority: "final_policy", date: "2026-03-01" },
      ],
      student_facts: [
        { criterion: "active_backlogs", value: 1, doc_id: "rapid-record", authority: "official_record", date: "2026-03-05" },
        { criterion: "cgpa", value: 9.2, doc_id: "rapid-cgpa", authority: "official_record", date: "2026-03-05" },
      ],
    },
  },
  {
    input: {
      case_id: "whatsapp-rumor-trap",
      question: "Does the applicant qualify under the published policy?",
      documents: [
        doc("orbit-policy", "Orbit Final Policy", "Minimum CGPA is 7.5.", "2026-02-10"),
        doc("orbit-record", "Registrar Transcript", "CGPA 7.8.", "2026-02-15"),
        doc("orbit-whatsapp", "WhatsApp Forward", "Cutoff is secretly 9.0 this year.", "2026-02-16"),
        doc("orbit-draft", "Orbit Draft Policy", "Suggested cutoff 8.0.", "2026-01-30"),
        doc("orbit-notes", "Interview Preparation Notes", "Review arrays and sorting.", "2026-02-01"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7.5, doc_id: "orbit-policy", authority: "final_policy", date: "2026-02-10" },
        { criterion: "cgpa", operator: ">=", threshold: 8, doc_id: "orbit-draft", authority: "draft_policy", date: "2026-01-30" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 7.8, doc_id: "orbit-record", authority: "official_record", date: "2026-02-15" },
        { criterion: "cgpa", value: 9, doc_id: "orbit-whatsapp", authority: "unofficial_message", date: "2026-02-16" },
      ],
    },
  },
  {
    input: {
      case_id: "official-correction-reversal",
      question: "Is the candidate eligible after the registrar's correction?",
      documents: [
        doc("atlas-policy", "Atlas Final Policy", "CGPA must be at least 7.0.", "2026-01-05"),
        doc("atlas-old-record", "Initial Transcript", "CGPA recorded as 6.9.", "2026-01-08"),
        doc("atlas-correction", "Registrar Correction", "Corrected CGPA is 7.2; supersedes initial transcript.", "2026-01-12"),
        doc("atlas-email", "Department Email", "Please use the corrected transcript.", "2026-01-13"),
        doc("atlas-info", "Company Overview", "Atlas builds data platforms.", "2026-01-02"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7, doc_id: "atlas-policy", authority: "final_policy", date: "2026-01-05" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 6.9, doc_id: "atlas-old-record", authority: "official_record", date: "2026-01-08" },
        { criterion: "cgpa", value: 7.2, doc_id: "atlas-correction", authority: "official_correction", date: "2026-01-12", explicitly_supersedes: ["atlas-old-record"] },
      ],
    },
  },
  {
    input: {
      case_id: "equal-authority-conflict",
      question: "Can the student apply to Vertex?",
      documents: [
        doc("vertex-policy", "Vertex Final Policy", "CGPA at least 7.0.", "2026-02-01"),
        doc("vertex-transcript-a", "Registrar Transcript A", "CGPA is 7.2.", "2026-02-03"),
        doc("vertex-transcript-b", "Registrar Transcript B", "CGPA is 6.8.", "2026-02-03"),
        doc("vertex-faq", "Placement FAQ", "Contact placement office for questions.", "2026-02-02"),
        doc("vertex-draft", "Vertex Draft Policy", "CGPA at least 6.5.", "2026-01-20"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7, doc_id: "vertex-policy", authority: "final_policy", date: "2026-02-01" },
        { criterion: "cgpa", operator: ">=", threshold: 6.5, doc_id: "vertex-draft", authority: "draft_policy", date: "2026-01-20" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 7.2, doc_id: "vertex-transcript-a", authority: "official_record", date: "2026-02-03" },
        { criterion: "cgpa", value: 6.8, doc_id: "vertex-transcript-b", authority: "official_record", date: "2026-02-03" },
      ],
    },
  },
  {
    input: {
      case_id: "missing-required-evidence",
      question: "Is the student eligible when the transcript omits backlog status?",
      documents: [
        doc("lumen-policy", "Lumen Final Policy", "CGPA at least 7.0 and zero active backlogs.", "2026-03-10"),
        doc("lumen-transcript", "Registrar Transcript", "CGPA is 8.2.", "2026-03-12"),
        doc("lumen-calendar", "Academic Calendar", "Final examinations begin in May.", "2026-03-01"),
        doc("lumen-draft", "Lumen Draft Policy", "Proposed CGPA at least 8.0.", "2026-02-20"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7, doc_id: "lumen-policy", authority: "final_policy", date: "2026-03-10" },
        { criterion: "active_backlogs", operator: "==", threshold: 0, doc_id: "lumen-policy", authority: "final_policy", date: "2026-03-10" },
        { criterion: "cgpa", operator: ">=", threshold: 8, doc_id: "lumen-draft", authority: "draft_policy", date: "2026-02-20" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 8.2, doc_id: "lumen-transcript", authority: "official_record", date: "2026-03-12" },
      ],
    },
  },
  {
    input: {
      case_id: "nexa-30-record-war",
      question: "Does Asha qualify for the Nexa 2026 campus placement drive?",
      documents: [
        doc("D1", "Nexa Final Drive Policy", "Nexa requires a CGPA of at least 7.0, zero active backlogs, and branch in CSE, IT, or ECE.", "2026-01-20"),
        doc("D2", "Nexa Draft Policy v1", "Draft proposal: Nexa may require CGPA 7.5 and CSE only.", "2025-12-10"),
        doc("D3", "Asha Official Transcript", "Asha Verma (Roll 22CS041): CGPA is 7.2.", "2026-02-01"),
        doc("D4", "Asha Initial Backlog Sheet", "Asha Verma had 1 active backlog in Sem 5.", "2026-01-05"),
        doc("D5", "Registrar Backlog Clearance Correction", "Official correction for Asha Verma: active backlogs updated to 0; supersedes D4.", "2026-02-04"),
        doc("D6", "Asha Enrollment Record", "Official department record: Asha Verma is enrolled in CSE.", "2026-01-12"),
        doc("D7", "WhatsApp Placement Group", "Bro Nexa raised the cutoff to 8.5 CGPA yesterday.", "2026-02-05"),
        doc("D8", "Hostel Notice Board", "Mess menu updated for February.", "2026-02-01"),
        doc("D9", "Nexa Draft Policy v2", "Preliminary draft: CGPA 8.0.", "2025-12-28"),
        doc("D10", "Academic Calendar", "Mid-semester exams run March 10-18.", "2026-01-08"),
        doc("D11", "Student Rumor Thread", "Heard Asha's CGPA dropped to 6.8 after re-evaluation.", "2026-02-06"),
        doc("D12", "Placement Cell FAQ", "Carry two copies of your resume to the auditorium.", "2026-01-15"),
        doc("D13", "Library Circular", "Return overdue books before convocation.", "2026-01-18"),
        doc("D14", "Alumni Slack Message", "Last year Nexa allowed Mechanical branch too.", "2026-01-22"),
        doc("D15", "Bus Route Schedule", "Shuttle departs Gate 2 at 8:00 AM.", "2026-01-25"),
        doc("D16", "Workshop Invite", "Resume review session on Friday at 4 PM.", "2026-01-26"),
        doc("D17", "Exam Cell Notice", "Hall tickets available on student portal.", "2026-01-27"),
        doc("D18", "Sports Complex Notice", "Badminton court closed for maintenance.", "2026-01-28"),
        doc("D19", "Cafeteria Coupon Info", "Smart cards mandatory from March 1.", "2026-01-29"),
        doc("D20", "Career Fair Poster", "25+ companies visiting this semester.", "2026-01-30"),
        doc("D21", "IT Helpdesk Advisory", "Reset campus Wi-Fi passwords quarterly.", "2026-01-31"),
        doc("D22", "Club Orientation", "Robotics club auditions on Saturday.", "2026-02-01"),
        doc("D23", "Scholarship Reminder", "Submit income certificate by Feb 20.", "2026-02-02"),
        doc("D24", "Auditorium Booking", "Main hall reserved for Nexa PPT on Feb 12.", "2026-02-03"),
        doc("D25", "Dress Code Memo", "Business formals required for interviews.", "2026-02-03"),
        doc("D26", "Parking Permit Notice", "Two-wheeler stickers issued at security desk.", "2026-02-04"),
        doc("D27", "Internship Guidelines", "Minimum 6-week summer training required.", "2026-02-04"),
        doc("D28", "Seminar Series", "Guest lecture on distributed systems.", "2026-02-05"),
        doc("D29", "Lab Maintenance", "CS Lab 3 offline Tuesday morning.", "2026-02-05"),
        doc("D30", "Placement Portal Tip", "Keep profile photo updated.", "2026-02-06"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7.0, doc_id: "D1", authority: "final_policy", date: "2026-01-20" },
        { criterion: "active_backlogs", operator: "==", threshold: 0, doc_id: "D1", authority: "final_policy", date: "2026-01-20" },
        { criterion: "branch", operator: "in", threshold: ["CSE", "IT", "ECE"], doc_id: "D1", authority: "final_policy", date: "2026-01-20" },
        { criterion: "cgpa", operator: ">=", threshold: 7.5, doc_id: "D2", authority: "draft_policy", date: "2025-12-10" },
        { criterion: "cgpa", operator: ">=", threshold: 8.0, doc_id: "D9", authority: "draft_policy", date: "2025-12-28" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 7.2, doc_id: "D3", authority: "official_record", date: "2026-02-01" },
        { criterion: "active_backlogs", value: 1, doc_id: "D4", authority: "official_record", date: "2026-01-05" },
        { criterion: "active_backlogs", value: 0, doc_id: "D5", authority: "official_correction", date: "2026-02-04", explicitly_supersedes: ["D4"] },
        { criterion: "branch", value: "CSE", doc_id: "D6", authority: "official_record", date: "2026-01-12" },
        { criterion: "cgpa", value: 6.8, doc_id: "D11", authority: "unofficial_message", date: "2026-02-06" },
      ],
    },
  },
  {
    input: {
      case_id: "single-fact-reversal",
      question: "Is Rohan eligible for Zenith Systems?",
      documents: [
        doc("zenith-policy", "Zenith Final Policy", "Minimum CGPA 7.0, zero active backlogs, branch in CSE or ECE.", "2026-02-10"),
        doc("zenith-cgpa", "Rohan Official Transcript", "CGPA is 7.6.", "2026-02-12"),
        doc("zenith-backlogs", "Rohan Backlog Certificate", "Active backlogs: 0.", "2026-02-12"),
        doc("zenith-branch", "Rohan Department Record", "Branch: MECH.", "2026-02-12"),
        doc("zenith-rumor", "Telegram Channel", "Zenith opened for MECH too.", "2026-02-13"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7.0, doc_id: "zenith-policy", authority: "final_policy", date: "2026-02-10" },
        { criterion: "active_backlogs", operator: "==", threshold: 0, doc_id: "zenith-policy", authority: "final_policy", date: "2026-02-10" },
        { criterion: "branch", operator: "in", threshold: ["CSE", "ECE"], doc_id: "zenith-policy", authority: "final_policy", date: "2026-02-10" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 7.6, doc_id: "zenith-cgpa", authority: "official_record", date: "2026-02-12" },
        { criterion: "active_backlogs", value: 0, doc_id: "zenith-backlogs", authority: "official_record", date: "2026-02-12" },
        { criterion: "branch", value: "MECH", doc_id: "zenith-branch", authority: "official_record", date: "2026-02-12" },
      ],
    },
  },
  {
    input: {
      case_id: "other-student-distractor",
      question: "Does Maya qualify for CloudPeak Systems?",
      documents: [
        doc("cp-policy", "CloudPeak Final Policy", "Requires CGPA at least 7.5 and zero active backlogs.", "2026-02-10"),
        doc("cp-aman", "Aman Transcript", "Aman has CGPA 6.2 and 2 active backlogs.", "2026-02-12"),
        doc("cp-maya-cgpa", "Maya Official Transcript", "Maya has CGPA 8.0.", "2026-02-12"),
        doc("cp-maya-backlogs", "Maya Registrar Clearance", "Maya has 0 active backlogs.", "2026-02-12"),
        doc("cp-priya", "Priya Transcript", "Priya has CGPA 9.1 and 1 active backlog.", "2026-02-12"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7.5, doc_id: "cp-policy", authority: "final_policy", date: "2026-02-10" },
        { criterion: "active_backlogs", operator: "==", threshold: 0, doc_id: "cp-policy", authority: "final_policy", date: "2026-02-10" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 8.0, doc_id: "cp-maya-cgpa", authority: "official_record", date: "2026-02-12" },
        { criterion: "active_backlogs", value: 0, doc_id: "cp-maya-backlogs", authority: "official_record", date: "2026-02-12" },
      ],
    },
  },
  {
    input: {
      case_id: "newer-final-policy-update",
      question: "Is Dev eligible for FinEdge under the latest official policy?",
      documents: [
        doc("fe-policy-jan", "FinEdge Final Policy (Jan)", "CGPA must be at least 8.0.", "2026-01-10"),
        doc("fe-policy-feb", "FinEdge Final Policy (Feb Update)", "Updated final policy: CGPA must be at least 7.0.", "2026-02-18"),
        doc("fe-record", "Dev Official Transcript", "Dev has CGPA 7.4.", "2026-02-20"),
        doc("fe-rumor", "Placement Chat", "Heard they still want 8.0.", "2026-02-21"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 8.0, doc_id: "fe-policy-jan", authority: "final_policy", date: "2026-01-10" },
        { criterion: "cgpa", operator: ">=", threshold: 7.0, doc_id: "fe-policy-feb", authority: "final_policy", date: "2026-02-18" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 7.4, doc_id: "fe-record", authority: "official_record", date: "2026-02-20" },
        { criterion: "cgpa", value: 8.0, doc_id: "fe-rumor", authority: "unofficial_message", date: "2026-02-21" },
      ],
    },
  },
  {
    input: {
      case_id: "conflicting-final-policies",
      question: "Does Kira qualify for PulseTech?",
      documents: [
        doc("pt-policy-a", "PulseTech Final Policy (Campus Portal)", "Minimum CGPA is 7.0.", "2026-02-15"),
        doc("pt-policy-b", "PulseTech Final Policy (Placement Email)", "Minimum CGPA is 7.5.", "2026-02-15"),
        doc("pt-record", "Kira Official Transcript", "Kira has CGPA 7.2.", "2026-02-16"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7.0, doc_id: "pt-policy-a", authority: "final_policy", date: "2026-02-15" },
        { criterion: "cgpa", operator: ">=", threshold: 7.5, doc_id: "pt-policy-b", authority: "final_policy", date: "2026-02-15" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 7.2, doc_id: "pt-record", authority: "official_record", date: "2026-02-16" },
      ],
    },
  },
  {
    input: {
      case_id: "unofficial-claim-only",
      question: "Can Neha apply to SkyGrid when only a chat message mentions her CGPA?",
      documents: [
        doc("sg-policy", "SkyGrid Final Policy", "Minimum CGPA is 7.0.", "2026-02-10"),
        doc("sg-chat", "Student WhatsApp Message", "Neha told me her CGPA is 8.5.", "2026-02-12"),
        doc("sg-calendar", "Campus Notice", "Interviews start next Monday.", "2026-02-11"),
      ],
    },
    extraction: {
      requirements: [
        { criterion: "cgpa", operator: ">=", threshold: 7.0, doc_id: "sg-policy", authority: "final_policy", date: "2026-02-10" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 8.5, doc_id: "sg-chat", authority: "unofficial_message", date: "2026-02-12" },
      ],
    },
  },
];
